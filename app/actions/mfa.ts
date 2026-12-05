"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import {
  clearMfaChallenge,
  createMfaChallenge,
  deleteMfaChallenge,
  getMfaChallenge,
  MFA_MAX_ATTEMPTS,
} from "@/lib/auth/mfa";
import { verifyPassword } from "@/lib/auth/password";
import { rateLimit } from "@/lib/auth/rate-limit";
import { completeLogin, hashToken, requireUser } from "@/lib/auth/session";
import {
  decryptSecret,
  encryptSecret,
  generateRecoveryCodes,
  generateTotpSecret,
  normalizeRecoveryCode,
  verifyTotp,
} from "@/lib/auth/totp";
import { MFA_REQUIRED_ACCOUNT_TYPES } from "@/lib/constants/domain";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/request";
import { mfaCodeSchema } from "@/lib/validation/auth";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

const RECOVERY_DESTINATIONS = new Set(["/inicio", "/configuracoes"]);

function recoveryDestination(raw: string | null | undefined): string {
  return raw && RECOVERY_DESTINATIONS.has(raw) ? raw : "/inicio";
}

/**
 * Consumes a recovery code for an enrolled account. Returns true only when an
 * unused code matched; the row is marked used so it cannot be replayed.
 */
async function consumeRecoveryCode(userMfaId: string, rawCode: string): Promise<boolean> {
  const normalized = normalizeRecoveryCode(rawCode);
  if (normalized.length !== 8) return false;

  const code = await prisma.mfaRecoveryCode.findUnique({
    where: { codeHash: hashToken(`mfa-recovery:${normalized}`) },
    select: { id: true, userMfaId: true, usedAt: true },
  });
  if (!code || code.userMfaId !== userMfaId || code.usedAt) return false;

  const updated = await prisma.mfaRecoveryCode.updateMany({
    where: { id: code.id, usedAt: null },
    data: { usedAt: new Date() },
  });
  return updated.count === 1;
}

/** Enrollment: persist the confirmed secret, codes and first accepted step. */
async function saveEnrollment(input: {
  userId: string;
  secret: string;
  lastStep: number;
}): Promise<string[]> {
  const codes = generateRecoveryCodes();
  await prisma.userMfa.deleteMany({ where: { userId: input.userId } });
  await prisma.userMfa.create({
    data: {
      userId: input.userId,
      secretEncrypted: encryptSecret(input.secret),
      lastStep: input.lastStep,
      lastUsedAt: new Date(),
      recoveryCodes: {
        create: codes.map((code) => ({
          codeHash: hashToken(`mfa-recovery:${normalizeRecoveryCode(code)}`),
        })),
      },
    },
  });
  return codes;
}

async function registerFailedAttempt(
  challengeId: string,
  attempts: number,
  userId: string,
): Promise<void> {
  const next = attempts + 1;
  await prisma.mfaChallenge.update({ where: { id: challengeId }, data: { attempts: next } });

  await recordAudit({
    actorId: userId,
    action: "auth.mfa.failed",
    targetType: "User",
    targetId: userId,
    metadata: { attempts: next },
  });

  if (next >= MFA_MAX_ATTEMPTS) {
    await deleteMfaChallenge(challengeId);
  }
}

/**
 * Second step of sign-in. Verifies a TOTP code (or a recovery code) for an
 * enrolled account, or completes enrollment when the account is required to
 * use MFA and has not enrolled yet. Only here is a session created.
 */
export async function verifyLoginMfaAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const ip = await getClientIp();
  const limit = rateLimit(`mfa:verify:${ip}`, 15, 5 * 60 * 1000);
  if (!limit.allowed) {
    return {
      ok: false,
      message: `Muitas tentativas. Aguarde ${limit.retryAfterSeconds}s e tente novamente.`,
    };
  }

  const challenge = await getMfaChallenge();
  if (!challenge) {
    return {
      ok: false,
      message: "Sua verificação expirou. Entre novamente com e-mail e senha.",
    };
  }

  const parsed = mfaCodeSchema.safeParse({ code: text(formData, "code") });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Informe o código de 6 dígitos ou um código de recuperação.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }
  const code = parsed.data.code;

  if (challenge.purpose === "ENROLL") {
    if (!challenge.pendingSecretEncrypted) {
      await deleteMfaChallenge(challenge.id);
      return { ok: false, message: "Não foi possível concluir a ativação. Entre novamente." };
    }

    const secret = decryptSecret(challenge.pendingSecretEncrypted);
    const verified = verifyTotp(secret, code);
    if (!verified.ok || !verified.step) {
      await registerFailedAttempt(challenge.id, challenge.attempts, challenge.userId);
      return { ok: false, fieldErrors: { code: "Código incorreto. Confira o app e tente de novo." } };
    }

    const existing = await prisma.userMfa.findUnique({
      where: { userId: challenge.userId },
      select: { id: true },
    });
    if (existing) {
      await deleteMfaChallenge(challenge.id);
      return { ok: false, message: "Esta conta já tem verificação em duas etapas. Entre novamente." };
    }

    const codes = await saveEnrollment({
      userId: challenge.userId,
      secret,
      lastStep: verified.step,
    });

    await prisma.mfaChallenge.update({
      where: { id: challenge.id },
      data: {
        verifiedAt: new Date(),
        recoveryCodes: JSON.stringify(codes),
        pendingSecretEncrypted: null,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });

    await completeLogin(challenge.userId);
    await recordAudit({
      actorId: challenge.userId,
      action: "auth.mfa.enrolled",
      targetType: "User",
      targetId: challenge.userId,
      metadata: { context: "login" },
    });

    redirect("/seguranca/codigos?destino=%2Finicio");
  }

  const userMfa = await prisma.userMfa.findUnique({
    where: { userId: challenge.userId },
    select: { id: true, secretEncrypted: true, lastStep: true },
  });
  if (!userMfa) {
    await deleteMfaChallenge(challenge.id);
    return { ok: false, message: "Verificação indisponível para esta conta. Entre novamente." };
  }

  const secret = decryptSecret(userMfa.secretEncrypted);
  const verified = verifyTotp(secret, code, { minStep: userMfa.lastStep });
  let accepted = verified.ok;

  if (accepted && verified.step) {
    await prisma.userMfa.update({
      where: { id: userMfa.id },
      data: { lastStep: verified.step, lastUsedAt: new Date() },
    });
  } else {
    accepted = await consumeRecoveryCode(userMfa.id, code);
    if (accepted) {
      await prisma.userMfa.update({
        where: { id: userMfa.id },
        data: { lastUsedAt: new Date() },
      });
      await recordAudit({
        actorId: challenge.userId,
        action: "auth.mfa.recovery_code_used",
        targetType: "User",
        targetId: challenge.userId,
      });
    }
  }

  if (!accepted) {
    await registerFailedAttempt(challenge.id, challenge.attempts, challenge.userId);
    return {
      ok: false,
      fieldErrors: { code: "Código incorreto ou já utilizado. Tente novamente." },
    };
  }

  await deleteMfaChallenge(challenge.id);
  await clearMfaChallenge();
  await completeLogin(challenge.userId);

  redirect("/inicio");
}

/** Starts enrollment from the settings page for an already signed-in account. */
export async function beginMfaEnrollmentAction(): Promise<void> {
  const user = await requireUser();

  const existing = await prisma.userMfa.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (existing) {
    redirect("/configuracoes");
  }

  const secret = generateTotpSecret();
  await createMfaChallenge({
    userId: user.id,
    purpose: "ENROLL",
    pendingSecretEncrypted: encryptSecret(secret),
  });

  redirect("/configuracoes/seguranca/ativar");
}

/** Confirms enrollment started from the settings page. */
export async function verifyEnrollmentAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const challenge = await getMfaChallenge();

  if (!challenge || challenge.userId !== user.id || challenge.purpose !== "ENROLL") {
    return { ok: false, message: "A ativação expirou. Comece de novo em Configurações." };
  }
  if (!challenge.pendingSecretEncrypted) {
    return { ok: false, message: "A ativação expirou. Comece de novo em Configurações." };
  }

  const parsed = mfaCodeSchema.safeParse({ code: text(formData, "code") });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Informe o código de 6 dígitos do app autenticador.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const secret = decryptSecret(challenge.pendingSecretEncrypted);
  const verified = verifyTotp(secret, parsed.data.code);
  if (!verified.ok || !verified.step) {
    await registerFailedAttempt(challenge.id, challenge.attempts, user.id);
    return { ok: false, fieldErrors: { code: "Código incorreto. Confira o app e tente de novo." } };
  }

  const codes = await saveEnrollment({ userId: user.id, secret, lastStep: verified.step });
  await prisma.mfaChallenge.update({
    where: { id: challenge.id },
    data: {
      verifiedAt: new Date(),
      recoveryCodes: JSON.stringify(codes),
      pendingSecretEncrypted: null,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  await recordAudit({
    actorId: user.id,
    action: "auth.mfa.enrolled",
    targetType: "User",
    targetId: user.id,
    metadata: { context: "settings" },
  });

  redirect("/seguranca/codigos?destino=%2Fconfiguracoes");
}

/**
 * Disables MFA. Requires the current password and is refused for accounts that
 * are required to use a second factor (platform admins and institutional
 * accounts), which would otherwise be able to opt out of the policy.
 */
export async function disableMfaAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  if (user.isPlatformAdmin || (MFA_REQUIRED_ACCOUNT_TYPES as readonly string[]).includes(user.accountType)) {
    return {
      ok: false,
      message:
        "Esta conta é obrigada a usar verificação em duas etapas por ser administrativa ou institucional.",
    };
  }

  const password = text(formData, "password");
  if (!password) {
    return { ok: false, fieldErrors: { password: "Informe sua senha atual." } };
  }

  const current = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  const valid = await verifyPassword(password, current?.passwordHash ?? null);
  if (!valid) {
    return { ok: false, fieldErrors: { password: "Senha atual incorreta." } };
  }

  await prisma.$transaction([
    prisma.userMfa.deleteMany({ where: { userId: user.id } }),
    prisma.mfaChallenge.deleteMany({ where: { userId: user.id } }),
  ]);
  await recordAudit({
    actorId: user.id,
    action: "auth.mfa.disabled",
    targetType: "User",
    targetId: user.id,
  });

  revalidatePath("/configuracoes");
  return { ok: true, message: "Verificação em duas etapas desativada." };
}

/** Acknowledges the one-time recovery codes screen and moves on. */
export async function dismissRecoveryCodesAction(formData: FormData): Promise<void> {
  const challenge = await getMfaChallenge();
  const destination = recoveryDestination(text(formData, "destino"));

  if (challenge) {
    await deleteMfaChallenge(challenge.id);
  }
  await clearMfaChallenge();
  redirect(destination);
}

/** Cancels a pending login/enrollment challenge without creating a session. */
export async function cancelMfaChallengeAction(): Promise<void> {
  const challenge = await getMfaChallenge();
  if (challenge) {
    await deleteMfaChallenge(challenge.id);
  }
  await clearMfaChallenge();
  redirect("/entrar");
}
