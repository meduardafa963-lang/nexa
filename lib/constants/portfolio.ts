/** Portfolio vocabulary. Stored as strings, validated by Zod on write. */
export const PORTFOLIO_KINDS = ["COURSE", "CERTIFICATE", "ACHIEVEMENT"] as const;
export type PortfolioKind = (typeof PORTFOLIO_KINDS)[number];

export const PORTFOLIO_KIND_LABELS: Record<PortfolioKind, string> = {
  COURSE: "Curso",
  CERTIFICATE: "Certificado",
  ACHIEVEMENT: "Conquista",
};

export const PORTFOLIO_KIND_HINTS: Record<PortfolioKind, string> = {
  COURSE: "Formação concluída ou em andamento, com instituição e data.",
  CERTIFICATE: "Certificações, exames de proficiência e credenciais.",
  ACHIEVEMENT: "Prêmios, menções, olimpíadas e reconhecimentos.",
};

export const PORTFOLIO_KIND_ORDER: Record<PortfolioKind, number> = {
  COURSE: 0,
  CERTIFICATE: 1,
  ACHIEVEMENT: 2,
};
