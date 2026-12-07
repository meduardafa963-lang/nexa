import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { recordAudit } from "@/lib/auth/audit";
import { prisma } from "@/lib/db";

export const SESSION_COOKIE = "nexa_session";

function ttlDays(): number {
  const raw = Number(process.env.SESSION_TTL_DAYS ?? "7");
  return Number.isFinite(raw) && raw > 0 && raw <= 90 ? raw : 7;
}

export function hashToken(token: string): string {
  const secret = process.env.AUTH_SECRET ?? "";
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required in production");
  }
  return createHash("sha256").update(`${secret}:${token}`).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}

async function requestContext() {
  const headerList = await headers();
  const forwarded = headerList.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || headerList.get("x-real-ip") || null;
  return { ip, userAgent: headerList.get("user-agent")?.slice(0, 255) ?? null };
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + ttlDays() * 24 * 60 * 60 * 1000);
  const { ip, userAgent } = await requestContext();

  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt, ip, userAgent },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  accountType: string;
  status: string;
  isPlatformAdmin: boolean;
  plan: string;
  premiumGrantedAt: Date | null;
  birthDate: Date;
  onboardingCompletedAt: Date | null;
  createdAt: Date;
};

/**
 * Resolve the signed-in user from the session cookie. Cached per request so a
 * page and its layout share one database lookup.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });

  if (!session) return null;
  if (session.revokedAt) return null;
  if (session.expiresAt.getTime() <= Date.now()) return null;
  if (session.user.status === "SUSPENDED") return null;

  return {
    id: session.user.id,
    email: session.user.email,
    displayName: session.user.displayName,
    accountType: session.user.accountType,
    status: session.user.status,
    isPlatformAdmin: session.user.isPlatformAdmin,
    plan: session.user.plan,
    premiumGrantedAt: session.user.premiumGrantedAt,
    birthDate: session.user.birthDate,
    onboardingCompletedAt: session.user.onboardingCompletedAt,
    createdAt: session.user.createdAt,
  };
});

/**
 * Complete a successful authentication: open the session, record the login and
 * audit it. Used by both the password-only path and the MFA-verified path, so
 * no session exists before the second factor is confirmed.
 */
export async function completeLogin(userId: string): Promise<void> {
  await prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
  await createSession(userId);
  await pruneExpiredSessions().catch(() => undefined);
  await recordAudit({
    actorId: userId,
    action: "auth.login",
    targetType: "User",
    targetId: userId,
  });
}

/** Server-side gate for any protected page or action. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");
  return user;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.session.updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/** Housekeeping: drop expired sessions. Called opportunistically on login. */
export async function pruneExpiredSessions(): Promise<void> {
  await prisma.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}
