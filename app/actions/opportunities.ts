"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import { rateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import {
  deadlineCalendarStart,
  evaluateOpportunityEligibility,
} from "@/lib/opportunities";
import { can } from "@/lib/rbac";
import {
  opportunityApplicationSchema,
  opportunitySchema,
  organizationReviewSchema,
  organizationSchema,
} from "@/lib/validation/opportunities";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function textList(formData: FormData, key: string): string[] {
  return formData
    .getAll(key)
    .filter((value): value is string => typeof value === "string");
}

function revalidateOpportunitySurfaces(opportunityId?: string) {
  revalidatePath("/oportunidades");
  revalidatePath("/oportunidades/acompanhar");
  if (opportunityId) revalidatePath(`/oportunidades/${opportunityId}`);
}

export async function submitOrganizationAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "opportunity.publish")) {
    return { ok: false, message: "Somente contas de empresa ou universidade podem se verificar." };
  }

  const limit = rateLimit(`organization.submit:${user.id}`, 5, 3_600_000);
  if (!limit.allowed) {
    return { ok: false, message: "Muitas tentativas em pouco tempo. Tente novamente mais tarde." };
  }

  const parsed = organizationSchema.safeParse({
    legalName: text(formData, "legalName"),
    description: text(formData, "description"),
    website: text(formData, "website"),
    city: text(formData, "city"),
    state: text(formData, "state"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const existing = await prisma.organization.findUnique({
    where: { ownerId: user.id },
    select: { id: true, status: true },
  });

  if (existing?.status === "APPROVED") {
    return { ok: false, message: "Sua organização já está verificada." };
  }

  const data = { ...parsed.data, status: "PENDING", reviewNote: null, reviewedById: null, reviewedAt: null };

  const organization = existing
    ? await prisma.organization.update({ where: { id: existing.id }, data })
    : await prisma.organization.create({ data: { ownerId: user.id, ...data } });

  await recordAudit({
    actorId: user.id,
    action: "organization.submitted",
    targetType: "Organization",
    targetId: organization.id,
  });

  revalidatePath("/oportunidades/gerenciar");
  revalidatePath("/admin/organizacoes");
  revalidatePath("/oportunidades");

  return {
    ok: true,
    message: "Dados enviados para análise. A publicação fica liberada após a aprovação.",
  };
}

export async function createOpportunityAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "opportunity.publish")) {
    return { ok: false, message: "Seu tipo de conta não publica oportunidades." };
  }

  const organization = await prisma.organization.findUnique({
    where: { ownerId: user.id },
    select: { id: true, status: true },
  });
  if (!organization || organization.status !== "APPROVED") {
    return {
      ok: false,
      message: "A organização precisa ser verificada pela equipe NEXA antes de publicar.",
    };
  }

  const parsed = opportunitySchema.safeParse({
    title: text(formData, "title"),
    description: text(formData, "description"),
    category: text(formData, "category"),
    modality: text(formData, "modality"),
    location: text(formData, "location"),
    requirements: text(formData, "requirements"),
    educationLevels: textList(formData, "educationLevels"),
    minAge: text(formData, "minAge"),
    maxAge: text(formData, "maxAge"),
    deadline: text(formData, "deadline"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const deadline = new Date(`${parsed.data.deadline}T00:00:00.000Z`);
  const today = new Date();
  const startOfToday = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  if (deadline.getTime() < startOfToday) {
    return {
      ok: false,
      message: "O prazo precisa ser hoje ou uma data futura.",
      fieldErrors: { deadline: "Informe uma data a partir de hoje." },
    };
  }

  const opportunity = await prisma.opportunity.create({
    data: {
      organizationId: organization.id,
      createdById: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      modality: parsed.data.modality,
      location: parsed.data.location,
      requirements: parsed.data.requirements,
      educationLevels: JSON.stringify(parsed.data.educationLevels),
      minAge: parsed.data.minAge,
      maxAge: parsed.data.maxAge,
      deadline,
    },
    select: { id: true },
  });

  await recordAudit({
    actorId: user.id,
    action: "opportunity.published",
    targetType: "Opportunity",
    targetId: opportunity.id,
  });

  revalidatePath("/oportunidades/gerenciar");
  revalidateOpportunitySurfaces(opportunity.id);

  return { ok: true, message: "Oportunidade publicada." };
}

export async function toggleOpportunityStatusAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!can(user, "opportunity.publish")) return;

  const opportunityId = text(formData, "opportunityId");
  if (!opportunityId) return;

  const organization = await prisma.organization.findUnique({
    where: { ownerId: user.id },
    select: { id: true },
  });
  if (!organization) return;

  const opportunity = await prisma.opportunity.findFirst({
    where: { id: opportunityId, organizationId: organization.id },
    select: { id: true, status: true },
  });
  if (!opportunity) return;

  const status = opportunity.status === "PUBLISHED" ? "CLOSED" : "PUBLISHED";
  await prisma.opportunity.update({ where: { id: opportunity.id }, data: { status } });

  await recordAudit({
    actorId: user.id,
    action: status === "PUBLISHED" ? "opportunity.reopened" : "opportunity.closed",
    targetType: "Opportunity",
    targetId: opportunity.id,
  });

  revalidatePath("/oportunidades/gerenciar");
  revalidateOpportunitySurfaces(opportunity.id);
}

export async function toggleSaveOpportunityAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const opportunityId = text(formData, "opportunityId");
  if (!opportunityId) return;

  const opportunity = await prisma.opportunity.findFirst({
    where: { id: opportunityId, status: "PUBLISHED", hiddenAt: null },
    select: { id: true },
  });
  if (!opportunity) return;

  const key = { opportunityId_userId: { opportunityId: opportunity.id, userId: user.id } };
  const existing = await prisma.savedOpportunity.findUnique({ where: key, select: { id: true } });

  if (existing) {
    await prisma.savedOpportunity.delete({ where: key });
  } else {
    await prisma.savedOpportunity.create({
      data: { opportunityId: opportunity.id, userId: user.id },
    });
  }

  revalidateOpportunitySurfaces(opportunity.id);
}

export async function applyToOpportunityAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const limit = rateLimit(`opportunity.apply:${user.id}`, 10, 600_000);
  if (!limit.allowed) {
    return { ok: false, message: "Muitas candidaturas em pouco tempo. Tente novamente mais tarde." };
  }

  const opportunityId = text(formData, "opportunityId");
  if (!opportunityId) return { ok: false, message: "Oportunidade não encontrada." };

  const parsed = opportunityApplicationSchema.safeParse({
    message: text(formData, "message"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise a mensagem.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    include: {
      organization: { select: { ownerId: true, legalName: true } },
    },
  });
  if (!opportunity) return { ok: false, message: "Oportunidade não encontrada." };

  if (opportunity.hiddenAt) {
    return { ok: false, message: "Esta oportunidade está em análise pela moderação." };
  }

  if (opportunity.organization.ownerId === user.id) {
    return { ok: false, message: "Você não pode se candidatar a uma oportunidade da sua organização." };
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
    select: { educationLevel: true },
  });

  const eligibility = evaluateOpportunityEligibility(
    { birthDate: user.birthDate, educationLevel: profile?.educationLevel ?? null },
    opportunity,
  );
  if (!eligibility.eligible) {
    return {
      ok: false,
      message: `Esta oportunidade não está disponível para o seu perfil: ${eligibility.reasons.join(" ")}`,
    };
  }

  const existing = await prisma.opportunityApplication.findUnique({
    where: {
      opportunityId_userId: { opportunityId: opportunity.id, userId: user.id },
    },
    select: { id: true, status: true },
  });

  if (existing?.status === "APPLIED") {
    return { ok: false, message: "Você já registrou candidatura nesta oportunidade." };
  }

  const application = existing
    ? await prisma.opportunityApplication.update({
        where: { id: existing.id },
        data: { status: "APPLIED", message: parsed.data.message },
      })
    : await prisma.opportunityApplication.create({
        data: {
          opportunityId: opportunity.id,
          userId: user.id,
          message: parsed.data.message,
        },
      });

  const calendarStart = deadlineCalendarStart(opportunity.deadline);
  const calendarEntry = await prisma.calendarEvent.findFirst({
    where: { userId: user.id, sourceType: "OPPORTUNITY", sourceId: opportunity.id },
    select: { id: true },
  });
  if (calendarEntry) {
    await prisma.calendarEvent.update({
      where: { id: calendarEntry.id },
      data: { title: `Candidatura: ${opportunity.title}`, startsAt: calendarStart },
    });
  } else {
    await prisma.calendarEvent.create({
      data: {
        userId: user.id,
        title: `Candidatura: ${opportunity.title}`,
        notes: `Prazo da oportunidade publicada por ${opportunity.organization.legalName}.`,
        kind: "DEADLINE",
        startsAt: calendarStart,
        sourceType: "OPPORTUNITY",
        sourceId: opportunity.id,
      },
    });
  }

  await recordAudit({
    actorId: user.id,
    action: "opportunity.application.created",
    targetType: "OpportunityApplication",
    targetId: application.id,
    metadata: { opportunityId: opportunity.id },
  });

  await notifyUser({
    userId: opportunity.organization.ownerId,
    actorId: user.id,
    type: "OPPORTUNITY_APPLIED",
    href: "/oportunidades/gerenciar",
    preview: opportunity.title,
  });

  revalidatePath("/calendario");
  revalidateOpportunitySurfaces(opportunity.id);

  return {
    ok: true,
    message: "Candidatura registrada. O prazo foi adicionado ao seu calendário.",
  };
}

export async function withdrawApplicationAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const opportunityId = text(formData, "opportunityId");
  if (!opportunityId) return;

  await prisma.opportunityApplication.updateMany({
    where: { opportunityId, userId: user.id, status: "APPLIED" },
    data: { status: "WITHDRAWN" },
  });

  await prisma.calendarEvent.deleteMany({
    where: { userId: user.id, sourceType: "OPPORTUNITY", sourceId: opportunityId },
  });

  await recordAudit({
    actorId: user.id,
    action: "opportunity.application.withdrawn",
    targetType: "Opportunity",
    targetId: opportunityId,
  });

  revalidatePath("/calendario");
  revalidateOpportunitySurfaces(opportunityId);
}

export async function reviewOrganizationAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "admin.review")) {
    return { ok: false, message: "Apenas a equipe NEXA pode revisar organizações." };
  }

  const parsed = organizationReviewSchema.safeParse({
    organizationId: text(formData, "organizationId"),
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

  const organization = await prisma.organization.findUnique({
    where: { id: parsed.data.organizationId },
    select: { id: true, ownerId: true, legalName: true, status: true },
  });

  if (!organization) return { ok: false, message: "Organização não encontrada." };
  if (organization.status !== "PENDING") {
    return { ok: false, message: "Esta organização já foi analisada." };
  }

  await prisma.organization.update({
    where: { id: organization.id },
    data: {
      status: parsed.data.decision,
      reviewNote: parsed.data.note,
      reviewedById: user.id,
      reviewedAt: new Date(),
    },
  });

  await recordAudit({
    actorId: user.id,
    action: "organization.reviewed",
    targetType: "Organization",
    targetId: organization.id,
    metadata: { decision: parsed.data.decision },
  });

  await notifyUser({
    userId: organization.ownerId,
    actorId: user.id,
    type: "ORGANIZATION_REVIEWED",
    href: "/oportunidades/gerenciar",
    preview: `${organization.legalName}: ${
      parsed.data.decision === "APPROVED" ? "verificada" : "não aprovada"
    }`,
  });

  revalidatePath("/admin/organizacoes");
  revalidatePath("/oportunidades/gerenciar");
  revalidatePath("/oportunidades");

  return {
    ok: true,
    message:
      parsed.data.decision === "APPROVED"
        ? "Organização verificada. Ela já pode publicar oportunidades."
        : "Organização não aprovada. A pessoa responsável pode corrigir e reenviar.",
  };
}
