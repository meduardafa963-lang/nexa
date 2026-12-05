"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import { rateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { can } from "@/lib/rbac";
import {
  ORGANIZATION_DOCUMENT_MAX_PER_ORGANIZATION,
  OrganizationDocumentError,
  removeOrganizationDocument,
  saveOrganizationDocument,
} from "@/lib/storage/organization-documents";
import { organizationDocumentReviewSchema } from "@/lib/validation/opportunities";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function revalidateOrganizationSurfaces() {
  revalidatePath("/oportunidades/gerenciar");
  revalidatePath("/admin/organizacoes");
}

export async function uploadOrganizationDocumentAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "opportunity.publish")) {
    return { ok: false, message: "Somente contas de empresa ou universidade enviam documentos." };
  }

  const limit = rateLimit(`organization.document:${user.id}`, 10, 3_600_000);
  if (!limit.allowed) {
    return { ok: false, message: "Muitas tentativas em pouco tempo. Tente novamente mais tarde." };
  }

  const organization = await prisma.organization.findUnique({
    where: { ownerId: user.id },
    select: { id: true, _count: { select: { documents: true } } },
  });
  if (!organization) {
    return {
      ok: false,
      message: "Envie primeiro os dados da organização para análise.",
    };
  }

  if (organization._count.documents >= ORGANIZATION_DOCUMENT_MAX_PER_ORGANIZATION) {
    return {
      ok: false,
      message: `Você já enviou ${ORGANIZATION_DOCUMENT_MAX_PER_ORGANIZATION} documentos. Remova um para enviar outro.`,
    };
  }

  const file = formData.get("document");
  if (!(file instanceof File)) {
    return { ok: false, message: "Selecione um documento para enviar." };
  }

  let stored;
  try {
    stored = await saveOrganizationDocument(file);
  } catch (error) {
    if (error instanceof OrganizationDocumentError) {
      return { ok: false, message: error.message };
    }
    console.error("[organization-documents] upload failed", error);
    return { ok: false, message: "Não foi possível armazenar o documento. Tente novamente." };
  }

  const document = await prisma.organizationDocument.create({
    data: {
      organizationId: organization.id,
      uploaderId: user.id,
      name: stored.name,
      storedName: stored.storedName,
      mimeType: stored.mimeType,
      size: stored.size,
    },
    select: { id: true },
  });

  await recordAudit({
    actorId: user.id,
    action: "organization.document.uploaded",
    targetType: "OrganizationDocument",
    targetId: document.id,
    metadata: { organizationId: organization.id },
  });

  revalidateOrganizationSurfaces();

  return {
    ok: true,
    message: "Documento enviado. Ele fica privado: só você e a equipe NEXA acessam.",
  };
}

export async function deleteOrganizationDocumentAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const documentId = text(formData, "documentId");
  if (!documentId) return;

  const document = await prisma.organizationDocument.findFirst({
    where: {
      id: documentId,
      organization: { ownerId: user.id },
      status: "PENDING",
    },
    select: { id: true, storedName: true, organizationId: true },
  });
  if (!document) return;

  await prisma.organizationDocument.delete({ where: { id: document.id } });
  await removeOrganizationDocument(document.storedName);

  await recordAudit({
    actorId: user.id,
    action: "organization.document.removed",
    targetType: "OrganizationDocument",
    targetId: document.id,
    metadata: { organizationId: document.organizationId },
  });

  revalidateOrganizationSurfaces();
}

export async function reviewOrganizationDocumentAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "admin.review")) {
    return { ok: false, message: "Apenas a equipe NEXA confere documentos." };
  }

  const parsed = organizationDocumentReviewSchema.safeParse({
    documentId: text(formData, "documentId"),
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

  const document = await prisma.organizationDocument.findUnique({
    where: { id: parsed.data.documentId },
    select: { id: true, organizationId: true },
  });
  if (!document) return { ok: false, message: "Documento não encontrado." };

  await prisma.organizationDocument.update({
    where: { id: document.id },
    data: {
      status: parsed.data.decision,
      reviewNote: parsed.data.note,
      reviewedAt: new Date(),
    },
  });

  await recordAudit({
    actorId: user.id,
    action: "organization.document.reviewed",
    targetType: "OrganizationDocument",
    targetId: document.id,
    metadata: { decision: parsed.data.decision, organizationId: document.organizationId },
  });

  revalidateOrganizationSurfaces();

  return {
    ok: true,
    message:
      parsed.data.decision === "APPROVED"
        ? "Documento marcado como conferido."
        : "Documento marcado com problema. A organização vê a observação.",
  };
}
