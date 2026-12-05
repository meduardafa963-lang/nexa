"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { skillEvidenceSchema, userSkillSchema } from "@/lib/validation/skills";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function addUserSkillAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = userSkillSchema.safeParse({
    skillKey: text(formData, "skillKey"),
    level: text(formData, "level"),
    description: text(formData, "description"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Escolha uma competência e um nível válidos.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const existing = await prisma.userSkill.findUnique({
    where: {
      userId_skillKey: { userId: user.id, skillKey: parsed.data.skillKey },
    },
    select: { id: true, level: true },
  });

  if (existing) {
    // Registering the same skill again edits its level/description instead of
    // creating a duplicate — the unique key is the source of truth. Changing
    // the level invalidates prior teacher decisions and open invites, so they
    // are reset instead of silently applying to a different claim.
    const levelChanged = existing.level !== parsed.data.level;
    await prisma.$transaction([
      prisma.userSkill.update({
        where: { id: existing.id },
        data: {
          level: parsed.data.level,
          description: parsed.data.description,
          ...(levelChanged
            ? { status: "SELF_DECLARED", validatedById: null, validatedAt: null }
            : {}),
        },
      }),
      ...(levelChanged
        ? [prisma.skillValidation.deleteMany({ where: { userSkillId: existing.id } })]
        : []),
    ]);
    revalidatePath("/desenvolvimento");
    revalidatePath("/perfil");
    revalidatePath("/validacoes");
    return {
      ok: true,
      message: levelChanged
        ? "Competência atualizada. O nível mudou, então as validações anteriores foram reiniciadas."
        : "Competência atualizada.",
    };
  }

  await prisma.userSkill.create({
    data: {
      userId: user.id,
      skillKey: parsed.data.skillKey,
      level: parsed.data.level,
      description: parsed.data.description,
    },
  });

  revalidatePath("/desenvolvimento");
  revalidatePath("/perfil");
  return { ok: true, message: "Competência adicionada." };
}

export async function removeUserSkillAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const skillId = text(formData, "skillId");
  if (!skillId) return;

  await prisma.userSkill.deleteMany({ where: { id: skillId, userId: user.id } });
  revalidatePath("/desenvolvimento");
  revalidatePath("/perfil");
  revalidatePath(`/pessoas/${user.id}`);
}

/** Attach a verifiable link to one of the session user's skills. */
export async function addSkillEvidenceAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = skillEvidenceSchema.safeParse({
    skillId: text(formData, "skillId"),
    title: text(formData, "title"),
    url: text(formData, "url"),
    kind: text(formData, "kind"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Confira o título, o tipo e o link da comprovação.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const skill = await prisma.userSkill.findFirst({
    where: { id: parsed.data.skillId, userId: user.id },
    select: { id: true },
  });

  if (!skill) return { ok: false, message: "Competência não encontrada no seu passaporte." };

  const count = await prisma.skillEvidence.count({ where: { userSkillId: skill.id } });
  if (count >= 10) {
    return { ok: false, message: "Limite de 10 comprovações por competência." };
  }

  await prisma.skillEvidence.create({
    data: {
      userSkillId: skill.id,
      title: parsed.data.title,
      url: parsed.data.url,
      kind: parsed.data.kind,
    },
  });

  revalidatePath("/desenvolvimento");
  revalidatePath(`/pessoas/${user.id}`);
  return { ok: true, message: "Comprovação anexada." };
}

export async function removeSkillEvidenceAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const evidenceId = text(formData, "evidenceId");
  if (!evidenceId) return;

  await prisma.skillEvidence.deleteMany({
    where: { id: evidenceId, userSkill: { userId: user.id } },
  });
  revalidatePath("/desenvolvimento");
  revalidatePath(`/pessoas/${user.id}`);
}
