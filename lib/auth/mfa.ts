import "server-only";

import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";

import { hashToken } from "@/lib/auth/session";
import { MFA_REQUIRED_ACCOUNT_TYPES } from "@/lib/constants/domain";
import { prisma } from "@/lib/db";

export const MFA_COOKIE = "nexa_mfa_challenge";
export const MFA_CHALLENGE_TTL_MS = 10 * 60 * 1000;
export const MFA_MAX_ATTEMPTS = 5;

export type MfaPurpose = "VERIFY" | "ENROLL";

/**
 * Platform admins and institutional accounts (company/university) must use a
 * second factor. Verifying that here, on the server, is what makes the rule
 * real: the challenge cannot be skipped by the client.
 */
export function isMfaRequired(user: {
  accountType: string;
  isPlatformAdmin: boolean;
}): boolean {
  if (user.isPlatformAdmin) return true;
  return (MFA_REQUIRED_ACCOUNT_TYPES as readonly string[]).includes(user.accountType);
}

export async function createMfaChallenge(input: {
  userId: string;
  purpose: MfaPurpose;
  pendingSecretEncrypted?: string | null;
}): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + MFA_CHALLENGE_TTL_MS);

  // Only one live challenge per account: a new attempt invalidates the old one.
  await prisma.mfaChallenge.deleteMany({ where: { userId: input.userId } });
  await prisma.mfaChallenge.create({
    data: {
      tokenHash: hashToken(token),
      userId: input.userId,
      purpose: input.purpose,
      pendingSecretEncrypted: input.pendingSecretEncrypted ?? null,
      expiresAt,
    },
  });

  const store = await cookies();
  store.set(MFA_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

export async function getMfaChallenge() {
  const store = await cookies();
  const token = store.get(MFA_COOKIE)?.value;
  if (!token) return null;

  const challenge = await prisma.mfaChallenge.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!challenge) return null;
  if (challenge.expiresAt.getTime() <= Date.now()) return null;
  if (challenge.attempts >= MFA_MAX_ATTEMPTS) return null;

  return challenge;
}

export async function clearMfaChallenge(): Promise<void> {
  const store = await cookies();
  store.delete(MFA_COOKIE);
}

export async function deleteMfaChallenge(challengeId: string): Promise<void> {
  await prisma.mfaChallenge.deleteMany({ where: { id: challengeId } });
}
