/**
 * Domain constants and labels. Values are stored as strings; every write path
 * validates against these with Zod, so the database never receives an unknown
 * value. Converting them to native PostgreSQL enums is optional and can be
 * done incrementally.
 */

export const ACCOUNT_TYPES = ["STUDENT", "TEACHER", "COMPANY", "UNIVERSITY"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  STUDENT: "Estudante",
  TEACHER: "Professor",
  COMPANY: "Empresa",
  UNIVERSITY: "Universidade ou instituição",
};

/**
 * Account types that represent an organization and therefore must use
 * two-factor authentication. Platform admins are required regardless of type.
 */
export const MFA_REQUIRED_ACCOUNT_TYPES = ["COMPANY", "UNIVERSITY"] as const;

export const ACCOUNT_TYPE_DESCRIPTIONS: Record<AccountType, string> = {
  STUDENT: "Desenvolva competências, projetos, portfólio e encontre oportunidades.",
  TEACHER: "Oriente estudantes, compartilhe materiais e valide competências.",
  COMPANY: "Publique oportunidades verificadas e conheça portfólios públicos.",
  UNIVERSITY: "Divulgue cursos, bolsas, eventos e programas acadêmicos.",
};

export const EDUCATION_LEVELS = [
  "FUNDAMENTAL_FINAL",
  "ENSINO_MEDIO",
  "GRADUACAO",
  "POS_GRADUACAO",
  "OUTRO",
] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export const EDUCATION_LEVEL_LABELS: Record<EducationLevel, string> = {
  FUNDAMENTAL_FINAL: "Ensino fundamental (6º ao 9º ano)",
  ENSINO_MEDIO: "Ensino médio",
  GRADUACAO: "Graduação",
  POS_GRADUACAO: "Pós-graduação",
  OUTRO: "Outro",
};

export const VISIBILITY_LEVELS = ["PUBLIC", "MEMBERS", "PRIVATE"] as const;
export type Visibility = (typeof VISIBILITY_LEVELS)[number];

export const VISIBILITY_LABELS: Record<Visibility, string> = {
  PUBLIC: "Público",
  MEMBERS: "Somente membros da NEXA",
  PRIVATE: "Somente eu",
};

export const VISIBILITY_DESCRIPTIONS: Record<Visibility, string> = {
  PUBLIC: "Visível para todas as pessoas que acessam a NEXA.",
  MEMBERS: "Visível para pessoas autenticadas na NEXA.",
  PRIVATE: "Visível apenas para você.",
};

/** Interest and knowledge-area catalog used by onboarding and discovery. */
export const KNOWLEDGE_AREAS = [
  "Tecnologia",
  "Engenharia",
  "Matemática",
  "Ciências da natureza",
  "Saúde",
  "Humanidades",
  "Linguagens",
  "Artes e design",
  "Gestão e negócios",
  "Direito",
  "Educação",
  "Meio ambiente",
] as const;
export type KnowledgeArea = (typeof KNOWLEDGE_AREAS)[number];

export const GOALS = [
  "Escolher uma carreira",
  "Entrar na universidade",
  "Conseguir um estágio",
  "Conseguir o primeiro emprego",
  "Desenvolver competências",
  "Participar de projetos",
  "Ganhar experiência prática",
  "Aprender com outras pessoas",
] as const;

/** Minimum age to hold an account (LGPD art. 14 best-effort control). */
export const MIN_ACCOUNT_AGE = 10;
export const ADULT_AGE = 18;
