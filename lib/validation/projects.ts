import { z } from "zod";

import { KNOWLEDGE_AREAS } from "@/lib/constants/domain";

const optionalArea = z.enum(KNOWLEDGE_AREAS).optional().or(z.literal(""));

/** Date-only fields arrive as YYYY-MM-DD and are stored at UTC midnight. */
const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null))
  .refine(
    (value) =>
      value === null ||
      (/^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`))),
    "Informe uma data válida.",
  );

export const projectSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Use pelo menos 3 caracteres no título.")
    .max(100, "Use no máximo 100 caracteres no título."),
  description: z
    .string()
    .trim()
    .min(20, "Descreva o projeto com pelo menos 20 caracteres.")
    .max(2000, "Use no máximo 2000 caracteres."),
  area: optionalArea,
});

export const projectMilestoneSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Descreva o marco com pelo menos 2 caracteres.")
    .max(140, "Use no máximo 140 caracteres."),
  description: z
    .string()
    .trim()
    .max(500, "Use no máximo 500 caracteres na descrição.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  dueAt: optionalDate,
});

export const projectTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Descreva a tarefa com pelo menos 2 caracteres.")
    .max(140, "Use no máximo 140 caracteres."),
  dueAt: optionalDate,
});
