"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import { requireUser } from "@/lib/auth/session";
import { skillLabel } from "@/lib/constants/skills";
import { prisma } from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import { can } from "@/lib/rbac";
import {
  skillValidationDecisionSchema,
  skillValidationRequestSchema,
} from "@/lib/validation/skills";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

/**
 * Student asks a teacher to validate one of their skills. Authorization is
 * re-derived here: the skill must belong to the session user, the invitee must
 * be an active teacher, and a skill already validated cannot be re-invited.
 */
export async function requestSkillValidationAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = skillValidationRequestSchema.safeParse({
    skillId: text(formData, "skillId"),
    teacherId: text(formData, "teacherId"),
    message: text(formData, "message"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Escolha uma competência e um professor para convidar.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const [skill, teacher] = await Promise.all([
    prisma.userSkill.findFirst({
      where: { id: parsed.data.skillId, userId: user.id },
      select: { id: true, skillKey: true, status: true },
    }),
    prisma.user.findFirst({
      where: {
        id: parsed.data.teacherId,
        accountType: "TEACHER",
        status: "ACTIVE",
      },
      select: { id: true, displayName: true },
    }),
  ]);

  if (!skill) return { ok: false, message: "Competência não encontrada no seu passaporte." };
  if (skill.status === "VALIDATED") {
    return { ok: false, message: "Esta competência já foi validada." };
  }
  if (!teacher || teacher.id === user.id) {
    return { ok: false, message: "Escolha um professor ativo da NEXA." };
  }

  const existing = await prisma.skillValidation.findUnique({
    where: {
      userSkillId_teacherId: { userSkillId: skill.id, teacherId: teacher.id },
    },
    select: { id: true, status: true },
  });

  if (existing?.status === "PENDING") {
    return { ok: false, message: `${teacher.displayName} já tem um convite pendente para esta competência.` };
  }

  if (existing) {
    // A declined invite can be re-sent: reuse the row and reset the decision.
    await prisma.skillValidation.update({
      where: { id: existing.id },
      data: {
        status: "PENDING",
        message: parsed.data.message,
        note: null,
        respondedAt: null,
        requestedById: user.id,
        createdAt: new Date(),
      },
    });
  } else {
    await prisma.skillValidation.create({
      data: {
        userSkillId: skill.id,
        teacherId: teacher.id,
        requestedById: user.id,
        message: parsed.data.message,
      },
    });
  }

  await notifyUser({
    userId: teacher.id,
    actorId: user.id,
    type: "SKILL_VALIDATION_REQUEST",
    href: "/validacoes",
    preview: `${user.displayName} pediu validação de ${skillLabel(skill.skillKey)}.`,
  });

  await recordAudit({
    actorId: user.id,
    action: "skill.validation.requested",
    targetType: "UserSkill",
    targetId: skill.id,
    metadata: { teacherId: teacher.id },
  });

  revalidatePath("/desenvolvimento");
  revalidatePath("/validacoes");
  return { ok: true, message: `Convite enviado para ${teacher.displayName}.` };
}

/**
 * Teacher decision. Only the invited teacher can answer, only while the request
 * is pending, and approval is what flips the skill to VALIDATED — never the
 * client payload.
 */
export async function respondSkillValidationAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  if (!can(user, "competency.validate")) {
    return { ok: false, message: "Apenas professores podem validar competências." };
  }

  const parsed = skillValidationDecisionSchema.safeParse({
    validationId: text(formData, "validationId"),
    decision: text(formData, "decision"),
    note: text(formData, "note"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Decisão inválida.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const validation = await prisma.skillValidation.findFirst({
    where: { id: parsed.data.validationId, teacherId: user.id },
    select: {
      id: true,
      status: true,
      userSkill: {
        select: {
          id: true,
          skillKey: true,
          userId: true,
          user: { select: { displayName: true } },
        },
      },
    },
  });

  if (!validation) return { ok: false, message: "Convite não encontrado." };
  if (validation.status !== "PENDING") {
    return { ok: false, message: "Este convite já foi respondido." };
  }

  const now = new Date();
  const approved = parsed.data.decision === "APPROVED";

  const answered = await prisma.skillValidation.updateMany({
    where: { id: validation.id, teacherId: user.id, status: "PENDING" },
    data: { status: parsed.data.decision, note: parsed.data.note, respondedAt: now },
  });

  if (answered.count === 0) {
    return { ok: false, message: "Este convite já foi respondido." };
  }

  if (approved) {
    await prisma.$transaction([
      prisma.userSkill.update({
        where: { id: validation.userSkill.id },
        data: {
          status: "VALIDATED",
          validatedById: user.id,
          validatedAt: now,
        },
      }),
      // Other teachers still holding an invite for this skill no longer need
      // to answer; the skill already has a validator.
      prisma.skillValidation.updateMany({
        where: {
          userSkillId: validation.userSkill.id,
          status: "PENDING",
          teacherId: { not: user.id },
        },
        data: {
          status: "DECLINED",
          note: "Competência já validada por outro professor.",
          respondedAt: now,
        },
      }),
    ]);
  }

  await notifyUser({
    userId: validation.userSkill.userId,
    actorId: user.id,
    type: approved ? "SKILL_VALIDATED" : "SKILL_VALIDATION_DECLINED",
    href: "/desenvolvimento",
    preview: `${skillLabel(validation.userSkill.skillKey)}${
      parsed.data.note ? ` — ${parsed.data.note}` : ""
    }`,
  });

  await recordAudit({
    actorId: user.id,
    action: approved ? "skill.validation.approved" : "skill.validation.declined",
    targetType: "UserSkill",
    targetId: validation.userSkill.id,
    metadata: { validationId: validation.id },
  });

  revalidatePath("/validacoes");
  revalidatePath("/desenvolvimento");
  revalidatePath("/perfil");
  revalidatePath(`/pessoas/${validation.userSkill.userId}`);
  return {
    ok: true,
    message: approved
      ? `Competência validada. ${validation.userSkill.user.displayName} foi avisada.`
      : "Convite recusado. A competência continua autodeclarada.",
  };
}
