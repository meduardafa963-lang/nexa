"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import { createMfaChallenge, isMfaRequired } from "@/lib/auth/mfa";
import { hashPassword, simulatePasswordCheck, verifyPassword } from "@/lib/auth/password";
import { rateLimit } from "@/lib/auth/rate-limit";
import {
  completeLogin,
  createSession,
  destroySession,
  getCurrentUser,
  hashToken,
  requireUser,
  revokeAllSessions,
} from "@/lib/auth/session";
import { encryptSecret, generateTotpSecret } from "@/lib/auth/totp";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/request";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  yearsBetween,
} from "@/lib/validation/auth";
import { ADULT_AGE } from "@/lib/constants/domain";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export async function registerAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = await getClientIp();
  const limit = rateLimit(`register:${ip}`, 8, 60 * 60 * 1000);
  if (!limit.allowed) {
    return {
      ok: false,
      message: `Muitas tentativas de cadastro. Tente novamente em ${limit.retryAfterSeconds}s.`,
    };
  }

  const parsed = registerSchema.safeParse({
    displayName: text(formData, "displayName"),
    email: text(formData, "email"),
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
    accountType: text(formData, "accountType"),
    birthDate: text(formData, "birthDate"),
    acceptTerms: text(formData, "acceptTerms"),
    guardianAck: text(formData, "guardianAck"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados para continuar.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const data = parsed.data;
  const existing = await prisma.user.findUnique({
    where: { email: data.email },
    select: { id: true },
  });

  if (existing) {
    return {
      ok: false,
      message: "Não foi possível criar a conta com estes dados.",
      fieldErrors: { email: "Já existe uma conta com este e-mail. Tente entrar." },
    };
  }

  const minor = yearsBetween(data.birthDate) < ADULT_AGE;
  const passwordHash = await hashPassword(data.password);

  let userId: string;
  try {
    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        displayName: data.displayName,
        accountType: data.accountType,
        birthDate: new Date(`${data.birthDate}T12:00:00.000Z`),
        termsAcceptedAt: new Date(),
        guardianAcknowledgedAt: minor ? new Date() : null,
        profile: { create: {} },
      },
      select: { id: true },
    });
    userId = user.id;
  } catch (error) {
    console.error("[auth] register failed", error);
    return { ok: false, message: "Não foi possível criar a conta agora. Tente novamente." };
  }

  await createSession(userId);
  await recordAudit({
    actorId: userId,
    action: "auth.register",
    targetType: "User",
    targetId: userId,
    metadata: { accountType: data.accountType, minor },
  });

  redirect("/boas-vindas");
}

export async function loginAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = await getClientIp();
  const ipLimit = rateLimit(`login:ip:${ip}`, 15, 5 * 60 * 1000);
  if (!ipLimit.allowed) {
    return {
      ok: false,
      message: `Muitas tentativas. Aguarde ${ipLimit.retryAfterSeconds}s e tente novamente.`,
    };
  }

  const parsed = loginSchema.safeParse({
    email: text(formData, "email"),
    password: text(formData, "password"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Informe e-mail e senha para entrar.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const { email, password } = parsed.data;
  const emailLimit = rateLimit(`login:email:${email}`, 6, 10 * 60 * 1000);
  if (!emailLimit.allowed) {
    return {
      ok: false,
      message: `Muitas tentativas para esta conta. Aguarde ${emailLimit.retryAfterSeconds}s.`,
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      passwordHash: true,
      status: true,
      accountType: true,
      isPlatformAdmin: true,
    },
  });

  if (!user) {
    await simulatePasswordCheck(password);
    await recordAudit({ action: "auth.login.failed", metadata: { reason: "unknown_account" } });
    return { ok: false, message: "E-mail ou senha incorretos." };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    await recordAudit({
      actorId: user.id,
      action: "auth.login.failed",
      targetType: "User",
      targetId: user.id,
      metadata: { reason: "wrong_password" },
    });
    return { ok: false, message: "E-mail ou senha incorretos." };
  }

  if (user.status === "SUSPENDED") {
    await recordAudit({
      actorId: user.id,
      action: "auth.login.blocked",
      targetType: "User",
      targetId: user.id,
      metadata: { reason: "suspended" },
    });
    return {
      ok: false,
      message: "Esta conta está suspensa. Fale com o suporte pelo e-mail contato@nexa.app.",
    };
  }

  // Second factor. An account that requires MFA but has not enrolled yet gets
  // an enrollment challenge, so it cannot reach the app without a TOTP app.
  const mfa = await prisma.userMfa.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  const required = isMfaRequired(user);

  if (mfa || required) {
    const purpose = mfa ? "VERIFY" : "ENROLL";
    const pendingSecret = mfa ? null : generateTotpSecret();
    await createMfaChallenge({
      userId: user.id,
      purpose,
      pendingSecretEncrypted: pendingSecret ? encryptSecret(pendingSecret) : null,
    });
    await recordAudit({
      actorId: user.id,
      action: "auth.mfa.challenge",
      targetType: "User",
      targetId: user.id,
      metadata: { purpose, required },
    });
    redirect("/entrar/verificacao");
  }

  await completeLogin(user.id);

  redirect("/inicio");
}

export async function logoutAction(): Promise<void> {
  const user = await getCurrentUser();
  await destroySession();
  if (user) {
    await recordAudit({
      actorId: user.id,
      action: "auth.logout",
      targetType: "User",
      targetId: user.id,
    });
  }
  redirect("/entrar");
}

export async function requestPasswordResetAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = await getClientIp();
  const limit = rateLimit(`reset:ip:${ip}`, 6, 60 * 60 * 1000);
  if (!limit.allowed) {
    return {
      ok: false,
      message: `Muitas solicitações. Tente novamente em ${limit.retryAfterSeconds}s.`,
    };
  }

  const parsed = forgotPasswordSchema.safeParse({ email: text(formData, "email") });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Informe um e-mail válido.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const genericMessage =
    "Se existir uma conta com este e-mail, um link de redefinição foi gerado.";

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true },
  });

  if (!user) {
    return { ok: true, message: genericMessage };
  }

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    }),
    prisma.passwordResetToken.create({
      data: { tokenHash: hashToken(token), userId: user.id, expiresAt },
    }),
  ]);

  const resetUrl = `${siteUrl()}/redefinir-senha?token=${token}`;
  const emailConfigured = Boolean(process.env.EMAIL_API_KEY);

  if (!emailConfigured) {
    // Transparent fallback: delivery is not configured, so the link is written
    // to the server log and, outside production, surfaced in the UI.
    console.info("[auth] password reset link (e-mail delivery not configured):", resetUrl);
  } else {
    // Phase 6 wires the e-mail provider here; until then this branch is not reached.
    console.warn("[auth] EMAIL_API_KEY is set but e-mail delivery is not implemented yet.");
  }

  await recordAudit({
    actorId: user.id,
    action: "auth.password_reset.requested",
    targetType: "User",
    targetId: user.id,
  });

  // The link is only surfaced when an operator explicitly opts in (demo and
  // staging without e-mail delivery). Default is off, including production.
  const exposeLinkInUi = process.env.EXPOSE_RESET_LINK === "true";

  return {
    ok: true,
    message: genericMessage,
    devHint: !emailConfigured && exposeLinkInUi ? resetUrl : undefined,
  };
}

export async function resetPasswordAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = await getClientIp();
  const limit = rateLimit(`reset:confirm:${ip}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return {
      ok: false,
      message: `Muitas tentativas. Aguarde ${limit.retryAfterSeconds}s.`,
    };
  }

  const parsed = resetPasswordSchema.safeParse({
    token: text(formData, "token"),
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(parsed.data.token) },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  });

  if (!record || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    return {
      ok: false,
      message: "Este link é inválido ou expirou. Solicite um novo link de redefinição.",
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  await revokeAllSessions(record.userId);
  await recordAudit({
    actorId: record.userId,
    action: "auth.password_reset.completed",
    targetType: "User",
    targetId: record.userId,
  });

  redirect("/entrar?redefinida=1");
}

export async function changePasswordAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = changePasswordSchema.safeParse({
    currentPassword: text(formData, "currentPassword"),
    password: text(formData, "password"),
    confirmPassword: text(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const current = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });

  const valid = await verifyPassword(parsed.data.currentPassword, current?.passwordHash ?? null);
  if (!valid) {
    return {
      ok: false,
      fieldErrors: { currentPassword: "Senha atual incorreta." },
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  // Sign out every other device, then re-establish this one.
  await revokeAllSessions(user.id);
  await createSession(user.id);
  await recordAudit({
    actorId: user.id,
    action: "auth.password_changed",
    targetType: "User",
    targetId: user.id,
  });

  return { ok: true, message: "Senha atualizada. Outros dispositivos foram desconectados." };
}
