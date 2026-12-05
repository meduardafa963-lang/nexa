import { z } from "zod";

import {
  SKILL_EVIDENCE_KINDS,
  SKILL_KEYS,
  SKILL_LEVELS,
} from "@/lib/constants/skills";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

export const userSkillSchema = z.object({
  skillKey: z.enum(SKILL_KEYS),
  level: z.enum(SKILL_LEVELS),
  description: z
    .string()
    .trim()
    .max(300, "Use no máximo 300 caracteres.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export const skillEvidenceSchema = z.object({
  skillId: z.string().trim().min(1),
  title: z
    .string()
    .trim()
    .min(3, "Descreva a comprovação com pelo menos 3 caracteres.")
    .max(120, "Use no máximo 120 caracteres no título."),
  url: z
    .string()
    .trim()
    .max(500, "Use no máximo 500 caracteres no link.")
    .url("Informe um endereço válido, começando com http:// ou https://.")
    .refine((value) => /^https?:\/\//i.test(value), {
      message: "Use um endereço http:// ou https://.",
    }),
  kind: z.enum(SKILL_EVIDENCE_KINDS),
});

export const skillValidationRequestSchema = z.object({
  skillId: z.string().trim().min(1),
  teacherId: z.string().trim().min(1),
  message: optionalText(300, "Use no máximo 300 caracteres."),
});

export const skillValidationDecisionSchema = z.object({
  validationId: z.string().trim().min(1),
  decision: z.enum(["APPROVED", "DECLINED"]),
  note: optionalText(500, "Use no máximo 500 caracteres."),
});
