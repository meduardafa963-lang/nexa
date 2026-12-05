"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import { can } from "@/lib/rbac";
import { opportunityModerationSchema } from "@/lib/validation/opportunities";
import { moderationSchema } from "@/lib/validation/social";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function resolveReportAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  if (!can(user, "admin.review")) {
    return { ok: false, message: "Apenas a equipe de moderação pode decidir denúncias." };
  }

  const parsed = moderationSchema.safeParse({
    reportId: text(formData, "reportId"),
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

  const report = await prisma.report.findUnique({
    where: { id: parsed.data.reportId },
    select: { id: true, status: true },
  });

  if (!report) return { ok: false, message: "Denúncia não encontrada." };
  if (report.status !== "OPEN") {
    return { ok: false, message: "Esta denúncia já foi analisada." };
  }

  await prisma.report.update({
    where: { id: report.id },
    data: {
      status: parsed.data.decision,
      resolvedById: user.id,
      resolutionNote: parsed.data.note,
      resolvedAt: new Date(),
    },
  });

  await recordAudit({
    actorId: user.id,
    action: "report.reviewed",
    targetType: "Report",
    targetId: report.id,
    metadata: { decision: parsed.data.decision },
  });

  revalidatePath("/moderacao");
  return {
    ok: true,
    message: parsed.data.decision === "RESOLVED" ? "Denúncia marcada como resolvida." : "Denúncia arquivada.",
  };
}

async function loadOpportunityForModeration(formData: FormData) {
  const parsed = opportunityModerationSchema.safeParse({
    opportunityId: text(formData, "opportunityId"),
    note: text(formData, "note"),
  });

  if (!parsed.success) return { error: "Oportunidade inválida." as const };

  const opportunity = await prisma.opportunity.findUnique({
    where: { id: parsed.data.opportunityId },
    select: {
      id: true,
      title: true,
      hiddenAt: true,
      organization: { select: { ownerId: true, legalName: true } },
    },
  });

  if (!opportunity) return { error: "Oportunidade não encontrada." as const };
  return { data: parsed.data, opportunity };
}

/**
 * Removes an opportunity from the public list after a moderation decision.
 * The row and its applications stay intact; the owner sees the reason.
 */
export async function hideOpportunityAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "admin.review")) {
    return { ok: false, message: "Apenas a equipe de moderação pode ocultar anúncios." };
  }

  const result = await loadOpportunityForModeration(formData);
  if ("error" in result) return { ok: false, message: result.error };
  const { opportunity } = result;
  if (opportunity.hiddenAt) return { ok: false, message: "Este anúncio já está oculto." };

  await prisma.opportunity.update({
    where: { id: opportunity.id },
    data: { hiddenAt: new Date(), hiddenReason: result.data.note, hiddenById: user.id },
  });

  await recordAudit({
    actorId: user.id,
    action: "opportunity.hidden",
    targetType: "Opportunity",
    targetId: opportunity.id,
    metadata: { reason: result.data.note },
  });

  await notifyUser({
    userId: opportunity.organization.ownerId,
    actorId: user.id,
    type: "OPPORTUNITY_MODERATED",
    href: "/oportunidades/gerenciar",
    preview: `${opportunity.title}: ocultada pela moderação`,
  });

  revalidatePath("/moderacao");
  revalidatePath("/oportunidades");
  revalidatePath("/oportunidades/gerenciar");
  revalidatePath(`/oportunidades/${opportunity.id}`);

  return { ok: true, message: "Anúncio ocultado. A organização foi notificada com o motivo." };
}

export async function restoreOpportunityAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "admin.review")) {
    return { ok: false, message: "Apenas a equipe de moderação pode restaurar anúncios." };
  }

  const result = await loadOpportunityForModeration(formData);
  if ("error" in result) return { ok: false, message: result.error };
  const { opportunity } = result;
  if (!opportunity.hiddenAt) return { ok: false, message: "Este anúncio não está oculto." };

  await prisma.opportunity.update({
    where: { id: opportunity.id },
    data: { hiddenAt: null, hiddenReason: null, hiddenById: null },
  });

  await recordAudit({
    actorId: user.id,
    action: "opportunity.restored",
    targetType: "Opportunity",
    targetId: opportunity.id,
    metadata: { reason: result.data.note },
  });

  await notifyUser({
    userId: opportunity.organization.ownerId,
    actorId: user.id,
    type: "OPPORTUNITY_MODERATED",
    href: "/oportunidades/gerenciar",
    preview: `${opportunity.title}: restaurada pela moderação`,
  });

  revalidatePath("/moderacao");
  revalidatePath("/oportunidades");
  revalidatePath("/oportunidades/gerenciar");
  revalidatePath(`/oportunidades/${opportunity.id}`);

  return { ok: true, message: "Anúncio restaurado e visível novamente." };
}
