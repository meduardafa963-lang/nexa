/**
 * Social domain vocabulary. Values are stored as strings and every write is
 * validated with Zod against these lists.
 */

export const POST_KINDS = [
  "POST",
  "PROJECT",
  "ACHIEVEMENT",
  "QUESTION",
  "MATERIAL",
  "NEWS",
] as const;
export type PostKind = (typeof POST_KINDS)[number];

export const POST_KIND_LABELS: Record<PostKind, string> = {
  POST: "Publicação",
  PROJECT: "Projeto",
  ACHIEVEMENT: "Conquista",
  QUESTION: "Pergunta",
  MATERIAL: "Material de estudo",
  NEWS: "Notícia",
};

export const POST_KIND_HINTS: Record<PostKind, string> = {
  POST: "Compartilhe uma ideia ou atualização.",
  PROJECT: "Mostre um projeto e convide pessoas a colaborar.",
  ACHIEVEMENT: "Conte uma conquista acadêmica ou profissional.",
  QUESTION: "Peça ajuda à comunidade com uma dúvida real.",
  MATERIAL: "Indique um material, curso ou leitura útil.",
  NEWS: "Compartilhe uma novidade de instituição ou organização.",
};

export const POST_VISIBILITIES = ["MEMBERS", "PUBLIC"] as const;
export type PostVisibility = (typeof POST_VISIBILITIES)[number];

export const POST_VISIBILITY_LABELS: Record<PostVisibility, string> = {
  MEMBERS: "Somente membros da NEXA",
  PUBLIC: "Qualquer pessoa com o link",
};

export const REPORT_TARGET_TYPES = [
  "POST",
  "COMMENT",
  "PROFILE",
  "COMMUNITY",
  "COMMUNITY_MESSAGE",
  "OPPORTUNITY",
] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_TARGET_LABELS: Record<ReportTargetType, string> = {
  POST: "Publicação",
  COMMENT: "Comentário",
  PROFILE: "Perfil",
  COMMUNITY: "Comunidade",
  COMMUNITY_MESSAGE: "Mensagem de comunidade",
  OPPORTUNITY: "Oportunidade",
};

export const REPORT_REASONS = [
  "SPAM",
  "HARASSMENT",
  "HATE",
  "ADULT",
  "MINOR_SAFETY",
  "MISINFORMATION",
  "OTHER",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  SPAM: "Spam ou conteúdo repetitivo",
  HARASSMENT: "Assédio, bullying ou ameaça",
  HATE: "Discurso de ódio ou discriminação",
  ADULT: "Conteúdo adulto ou impróprio",
  MINOR_SAFETY: "Risco à segurança de menores",
  MISINFORMATION: "Informação falsa ou enganosa",
  OTHER: "Outro motivo",
};

export const REPORT_STATUSES = ["OPEN", "RESOLVED", "DISMISSED"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const NOTIFICATION_TYPES = [
  "FOLLOW",
  "LIKE",
  "COMMENT",
  "COMMUNITY_JOIN",
  "POST_REMOVED",
  "MESSAGE_REMOVED",
  "SKILL_VALIDATION_REQUEST",
  "SKILL_VALIDATED",
  "SKILL_VALIDATION_DECLINED",
  "PROJECT_JOIN",
  "PROJECT_COMPLETED",
  "OPPORTUNITY_APPLIED",
  "ORGANIZATION_REVIEWED",
  "OPPORTUNITY_MODERATED",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const COMMUNITY_ROLES = ["OWNER", "MODERATOR", "MEMBER"] as const;
export type CommunityRole = (typeof COMMUNITY_ROLES)[number];
