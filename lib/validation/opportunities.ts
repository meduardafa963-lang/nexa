import { z } from "zod";

import { EDUCATION_LEVELS } from "@/lib/constants/domain";
import {
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_MODALITIES,
  ORGANIZATION_STATUSES,
} from "@/lib/constants/opportunities";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

const optionalUrl = z
  .string()
  .trim()
  .max(500, "Use no máximo 500 caracteres no link.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null))
  .refine(
    (value) => value === null || /^https?:\/\/\S+$/i.test(value),
    "Use um endereço http:// ou https://.",
  );

/** Date-only fields arrive as YYYY-MM-DD and are stored at UTC midnight. */
const requiredDate = z
  .string()
  .trim()
  .min(1, "Informe uma data.")
  .refine(
    (value) =>
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`)),
    "Informe uma data válida.",
  );

const optionalAge = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? Number(value) : null))
  .refine(
    (value) => value === null || (Number.isInteger(value) && value >= 10 && value <= 100),
    "Informe uma idade entre 10 e 100.",
  );

export const organizationSchema = z.object({
  legalName: z
    .string()
    .trim()
    .min(3, "Informe o nome oficial da organização.")
    .max(140, "Use no máximo 140 caracteres."),
  description: z
    .string()
    .trim()
    .min(30, "Descreva a organização com pelo menos 30 caracteres.")
    .max(1000, "Use no máximo 1000 caracteres."),
  website: optionalUrl,
  city: optionalText(80, "Use no máximo 80 caracteres."),
  state: optionalText(60, "Use no máximo 60 caracteres."),
});

export const opportunitySchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, "Use pelo menos 5 caracteres no título.")
      .max(140, "Use no máximo 140 caracteres no título."),
    description: z
      .string()
      .trim()
      .min(30, "Descreva a oportunidade com pelo menos 30 caracteres.")
      .max(3000, "Use no máximo 3000 caracteres."),
    category: z.enum(OPPORTUNITY_CATEGORIES),
    modality: z.enum(OPPORTUNITY_MODALITIES),
    location: optionalText(120, "Use no máximo 120 caracteres."),
    requirements: optionalText(1000, "Use no máximo 1000 caracteres."),
    educationLevels: z.array(z.enum(EDUCATION_LEVELS)).max(EDUCATION_LEVELS.length),
    minAge: optionalAge,
    maxAge: optionalAge,
    deadline: requiredDate,
  })
  .refine(
    (value) =>
      value.minAge === null || value.maxAge === null || value.minAge <= value.maxAge,
    { message: "A idade mínima não pode ser maior que a máxima.", path: ["maxAge"] },
  );

export const opportunityApplicationSchema = z.object({
  message: optionalText(600, "Use no máximo 600 caracteres."),
});

export const organizationReviewSchema = z.object({
  organizationId: z.string().trim().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  note: optionalText(500, "Use no máximo 500 caracteres."),
});

export const organizationStatusSchema = z.enum(ORGANIZATION_STATUSES);

export const organizationDocumentReviewSchema = z.object({
  documentId: z.string().trim().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
  note: optionalText(300, "Use no máximo 300 caracteres."),
});

export const opportunityModerationSchema = z.object({
  opportunityId: z.string().trim().min(1),
  note: optionalText(300, "Use no máximo 300 caracteres."),
});
