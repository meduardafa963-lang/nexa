/**
 * Opportunities vocabulary. Values are stored as strings and every write is
 * validated with Zod against these lists.
 */

export const ORGANIZATION_STATUSES = ["PENDING", "APPROVED", "REJECTED"] as const;
export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number];

export const ORGANIZATION_STATUS_LABELS: Record<OrganizationStatus, string> = {
  PENDING: "Em análise",
  APPROVED: "Verificada",
  REJECTED: "Não aprovada",
};

export const OPPORTUNITY_CATEGORIES = [
  "INTERNSHIP",
  "SCHOLARSHIP",
  "OLYMPIAD",
  "COURSE",
  "EVENT",
  "PROGRAM",
] as const;
export type OpportunityCategory = (typeof OPPORTUNITY_CATEGORIES)[number];

export const OPPORTUNITY_CATEGORY_LABELS: Record<OpportunityCategory, string> = {
  INTERNSHIP: "Estágio",
  SCHOLARSHIP: "Bolsa de estudos",
  OLYMPIAD: "Olimpíada",
  COURSE: "Curso",
  EVENT: "Evento",
  PROGRAM: "Programa acadêmico",
};

export const OPPORTUNITY_CATEGORY_HINTS: Record<OpportunityCategory, string> = {
  INTERNSHIP: "Experiência prática com supervisão.",
  SCHOLARSHIP: "Apoio financeiro para estudar ou pesquisar.",
  OLYMPIAD: "Competição de conhecimento.",
  COURSE: "Formação com inscrição aberta.",
  EVENT: "Encontro, feira ou palestra.",
  PROGRAM: "Mentoria, intercâmbio ou programa de longo prazo.",
};

export const OPPORTUNITY_MODALITIES = ["REMOTE", "HYBRID", "ONSITE"] as const;
export type OpportunityModality = (typeof OPPORTUNITY_MODALITIES)[number];

export const OPPORTUNITY_MODALITY_LABELS: Record<OpportunityModality, string> = {
  REMOTE: "Remota",
  HYBRID: "Híbrida",
  ONSITE: "Presencial",
};

export const OPPORTUNITY_STATUSES = ["PUBLISHED", "CLOSED"] as const;
export type OpportunityStatus = (typeof OPPORTUNITY_STATUSES)[number];

export const OPPORTUNITY_STATUS_LABELS: Record<OpportunityStatus, string> = {
  PUBLISHED: "Publicada",
  CLOSED: "Encerrada",
};

export const APPLICATION_STATUSES = ["APPLIED", "WITHDRAWN"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  APPLIED: "Candidatura registrada",
  WITHDRAWN: "Candidatura retirada",
};
