import { z } from "zod";

import {
  EDUCATION_LEVELS,
  GOALS,
  KNOWLEDGE_AREAS,
  VISIBILITY_LEVELS,
} from "@/lib/constants/domain";

export const PRIVACY_FIELDS = [
  "profile",
  "bio",
  "institution",
  "city",
  "interests",
  "skills",
  "portfolio",
  "projects",
] as const;
export type PrivacyField = (typeof PRIVACY_FIELDS)[number];

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

const stringList = <T extends readonly [string, ...string[]]>(allowed: T, limit: number) =>
  z
    .array(z.enum(allowed))
    .max(limit)
    .optional()
    .transform((value) => value ?? []);

export const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Informe pelo menos 2 caracteres.")
    .max(80, "Use no máximo 80 caracteres."),
  headline: optionalText(120, "Use no máximo 120 caracteres."),
  bio: optionalText(1000, "Use no máximo 1000 caracteres."),
  educationLevel: z.enum(EDUCATION_LEVELS).optional().or(z.literal("")),
  institution: optionalText(120, "Use no máximo 120 caracteres."),
  course: optionalText(120, "Use no máximo 120 caracteres."),
  graduationYear: z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value) return null;
      const parsed = Number(value);
      return Number.isInteger(parsed) ? parsed : null;
    })
    .refine(
      (value) => value === null || (value >= 1950 && value <= 2100),
      "Informe um ano entre 1950 e 2100.",
    ),
  city: optionalText(80, "Use no máximo 80 caracteres."),
  state: optionalText(40, "Use no máximo 40 caracteres."),
  interests: stringList(KNOWLEDGE_AREAS, 8),
  goals: stringList(GOALS, 5),
});

export const privacySchema = z.object({
  privacy: z.record(
    z.enum(PRIVACY_FIELDS),
    z.enum(VISIBILITY_LEVELS),
  ),
});

export const accountSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Informe pelo menos 2 caracteres.")
    .max(80, "Use no máximo 80 caracteres."),
});

export type ProfileInput = z.infer<typeof profileSchema>;
