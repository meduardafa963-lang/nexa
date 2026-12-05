import type { KnowledgeArea } from "@/lib/constants/domain";

/**
 * Curated skill catalog. Keys are stored in the database; labels are UI-only.
 * Teachers will be able to validate a self-declared skill in a later slice.
 */
export const SKILL_CATALOG = [
  { key: "PYTHON", label: "Python", area: "Tecnologia" },
  { key: "JAVASCRIPT", label: "JavaScript", area: "Tecnologia" },
  { key: "SQL", label: "SQL e bancos de dados", area: "Tecnologia" },
  { key: "GIT", label: "Git e versionamento", area: "Tecnologia" },
  { key: "ALGEBRA", label: "Álgebra", area: "Matemática" },
  { key: "CALCULO", label: "Cálculo", area: "Matemática" },
  { key: "ESTATISTICA", label: "Estatística", area: "Matemática" },
  { key: "FISICA", label: "Física", area: "Ciências da natureza" },
  { key: "QUIMICA", label: "Química", area: "Ciências da natureza" },
  { key: "BIOLOGIA", label: "Biologia", area: "Ciências da natureza" },
  { key: "DESENHO_TECNICO", label: "Desenho técnico", area: "Engenharia" },
  { key: "ROBOTICA", label: "Robótica", area: "Engenharia" },
  { key: "PROTOTIPAGEM", label: "Prototipagem", area: "Engenharia" },
  { key: "PRIMEIROS_SOCORROS", label: "Primeiros socorros", area: "Saúde" },
  { key: "SAUDE_PUBLICA", label: "Saúde pública", area: "Saúde" },
  { key: "ANATOMIA", label: "Anatomia", area: "Saúde" },
  { key: "HISTORIA", label: "História", area: "Humanidades" },
  { key: "FILOSOFIA", label: "Filosofia", area: "Humanidades" },
  { key: "SOCIOLOGIA", label: "Sociologia", area: "Humanidades" },
  { key: "REDACAO", label: "Redação", area: "Linguagens" },
  { key: "INGLES", label: "Inglês", area: "Linguagens" },
  { key: "ESPANHOL", label: "Espanhol", area: "Linguagens" },
  { key: "DESIGN_GRAFICO", label: "Design gráfico", area: "Artes e design" },
  { key: "FOTOGRAFIA", label: "Fotografia", area: "Artes e design" },
  { key: "MUSICA", label: "Música", area: "Artes e design" },
  { key: "GESTAO_PROJETOS", label: "Gestão de projetos", area: "Gestão e negócios" },
  { key: "FINANCAS", label: "Finanças", area: "Gestão e negócios" },
  { key: "MARKETING", label: "Marketing", area: "Gestão e negócios" },
  { key: "DIREITO_CONSTITUCIONAL", label: "Direito constitucional", area: "Direito" },
  { key: "LGPD", label: "LGPD e privacidade", area: "Direito" },
  { key: "REDACAO_JURIDICA", label: "Redação jurídica", area: "Direito" },
  { key: "DIDATICA", label: "Didática", area: "Educação" },
  { key: "PESQUISA", label: "Metodologia de pesquisa", area: "Educação" },
  { key: "TUTORIA", label: "Tutoria e mentoria", area: "Educação" },
  { key: "SUSTENTABILIDADE", label: "Sustentabilidade", area: "Meio ambiente" },
  { key: "RECICLAGEM", label: "Gestão de resíduos", area: "Meio ambiente" },
  { key: "CLIMA", label: "Mudanças climáticas", area: "Meio ambiente" },
] as const satisfies readonly { key: string; label: string; area: KnowledgeArea }[];

export type SkillKey = (typeof SKILL_CATALOG)[number]["key"];

export const SKILL_KEYS = SKILL_CATALOG.map((skill) => skill.key) as [
  SkillKey,
  ...SkillKey[],
];

export const SKILL_LEVELS = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const SKILL_LEVEL_LABELS: Record<SkillLevel, string> = {
  BEGINNER: "Iniciante",
  INTERMEDIATE: "Intermediário",
  ADVANCED: "Avançado",
};

export const SKILL_STATUSES = ["SELF_DECLARED", "VALIDATED"] as const;
export type SkillStatus = (typeof SKILL_STATUSES)[number];

export const SKILL_STATUS_LABELS: Record<SkillStatus, string> = {
  SELF_DECLARED: "Autodeclarada",
  VALIDATED: "Validada",
};

export const SKILL_EVIDENCE_KINDS = [
  "CERTIFICATE",
  "COURSE",
  "PROJECT",
  "PUBLICATION",
  "OTHER",
] as const;
export type SkillEvidenceKind = (typeof SKILL_EVIDENCE_KINDS)[number];

export const SKILL_EVIDENCE_KIND_LABELS: Record<SkillEvidenceKind, string> = {
  CERTIFICATE: "Certificado",
  COURSE: "Curso",
  PROJECT: "Projeto",
  PUBLICATION: "Publicação",
  OTHER: "Outra comprovação",
};

export const SKILL_VALIDATION_STATUSES = ["PENDING", "APPROVED", "DECLINED"] as const;
export type SkillValidationStatus = (typeof SKILL_VALIDATION_STATUSES)[number];

export const SKILL_VALIDATION_STATUS_LABELS: Record<SkillValidationStatus, string> = {
  PENDING: "Aguardando professor",
  APPROVED: "Validada",
  DECLINED: "Não validada",
};

export function skillLabel(key: string): string {
  return SKILL_CATALOG.find((skill) => skill.key === key)?.label ?? key;
}

export function skillArea(key: string): string {
  return SKILL_CATALOG.find((skill) => skill.key === key)?.area ?? "Outra área";
}
