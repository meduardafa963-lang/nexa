"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  PRIVACY_FIELDS,
  accountSchema,
  privacySchema,
  profileSchema,
} from "@/lib/validation/profile";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function strings(formData: FormData, key: string): string[] {
  return formData.getAll(key).filter((value): value is string => typeof value === "string");
}

function profilePayload(formData: FormData) {
  return {
    displayName: text(formData, "displayName"),
    headline: text(formData, "headline"),
    bio: text(formData, "bio"),
    educationLevel: text(formData, "educationLevel"),
    institution: text(formData, "institution"),
    course: text(formData, "course"),
    graduationYear: text(formData, "graduationYear"),
    city: text(formData, "city"),
    state: text(formData, "state"),
    interests: strings(formData, "interests"),
    goals: strings(formData, "goals"),
  };
}

export async function completeOnboardingAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(profilePayload(formData));

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const data = parsed.data;
  const educationLevel = data.educationLevel || null;

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { displayName: data.displayName, onboardingCompletedAt: new Date() },
    }),
    prisma.profile.update({
      where: { userId: user.id },
      data: {
        headline: data.headline,
        bio: data.bio,
        educationLevel,
        institution: data.institution,
        course: data.course,
        graduationYear: data.graduationYear,
        city: data.city,
        state: data.state,
        interests: JSON.stringify(data.interests),
        goals: JSON.stringify(data.goals),
        privacy: JSON.stringify({
          profile: "MEMBERS",
          bio: "MEMBERS",
          institution: "MEMBERS",
          city: "PRIVATE",
          interests: "MEMBERS",
        }),
      },
    }),
  ]);

  await recordAudit({
    actorId: user.id,
    action: "onboarding.completed",
    targetType: "User",
    targetId: user.id,
  });

  revalidatePath("/inicio");
  revalidatePath("/perfil");
  return { ok: true, message: "Tudo pronto. Seu painel está atualizado." };
}

export async function updateProfileAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(profilePayload(formData));

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const data = parsed.data;
  const educationLevel = data.educationLevel || null;

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { displayName: data.displayName } }),
    prisma.profile.update({
      where: { userId: user.id },
      data: {
        headline: data.headline,
        bio: data.bio,
        educationLevel,
        institution: data.institution,
        course: data.course,
        graduationYear: data.graduationYear,
        city: data.city,
        state: data.state,
        interests: JSON.stringify(data.interests),
        goals: JSON.stringify(data.goals),
      },
    }),
  ]);

  await recordAudit({
    actorId: user.id,
    action: "profile.updated",
    targetType: "Profile",
    targetId: user.id,
  });

  revalidatePath("/perfil");
  revalidatePath("/inicio");
  return { ok: true, message: "Perfil atualizado." };
}

export async function updatePrivacyAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const candidate: Record<string, string> = {};
  for (const field of PRIVACY_FIELDS) {
    candidate[field] = text(formData, `privacy.${field}`);
  }

  const parsed = privacySchema.safeParse({ privacy: candidate });
  if (!parsed.success) {
    return { ok: false, message: "Escolha uma opção de visibilidade válida para cada item." };
  }

  await prisma.profile.update({
    where: { userId: user.id },
    data: { privacy: JSON.stringify(parsed.data.privacy) },
  });

  revalidatePath("/configuracoes");
  revalidatePath("/perfil");
  revalidatePath(`/pessoas/${user.id}`);
  return { ok: true, message: "Preferências de privacidade salvas." };
}

export async function updateAccountAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = accountSchema.safeParse({ displayName: text(formData, "displayName") });

  if (!parsed.success) {
    return {
      ok: false,
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { displayName: parsed.data.displayName },
  });

  revalidatePath("/configuracoes");
  revalidatePath("/perfil");
  return { ok: true, message: "Nome de exibição atualizado." };
}
