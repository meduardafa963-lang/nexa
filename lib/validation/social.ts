import { z } from "zod";

import { KNOWLEDGE_AREAS } from "@/lib/constants/domain";
import {
  POST_KINDS,
  POST_VISIBILITIES,
  REPORT_REASONS,
  REPORT_TARGET_TYPES,
} from "@/lib/constants/social";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

export const postSchema = z.object({
  kind: z.enum(POST_KINDS),
  title: optionalText(120, "Use no máximo 120 caracteres no título."),
  body: z
    .string()
    .trim()
    .min(2, "Escreva pelo menos 2 caracteres.")
    .max(2000, "Use no máximo 2000 caracteres."),
  area: z.enum(KNOWLEDGE_AREAS).optional().or(z.literal("")),
  visibility: z.enum(POST_VISIBILITIES).default("MEMBERS"),
});

export const commentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Escreva um comentário.")
    .max(600, "Use no máximo 600 caracteres."),
});

export const reportSchema = z.object({
  targetType: z.enum(REPORT_TARGET_TYPES),
  targetId: z.string().trim().min(1),
  reason: z.enum(REPORT_REASONS),
  details: optionalText(500, "Use no máximo 500 caracteres."),
});

export const communityMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Escreva uma mensagem.")
    .max(1000, "Use no máximo 1000 caracteres."),
});

export const communitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Use pelo menos 3 caracteres.")
    .max(60, "Use no máximo 60 caracteres."),
  description: z
    .string()
    .trim()
    .min(20, "Descreva a comunidade com pelo menos 20 caracteres.")
    .max(600, "Use no máximo 600 caracteres."),
  rules: optionalText(1000, "Use no máximo 1000 caracteres."),
  area: z.enum(KNOWLEDGE_AREAS).optional().or(z.literal("")),
});

export const notificationPreferencesSchema = z.object({
  likes: z.boolean(),
  comments: z.boolean(),
  follows: z.boolean(),
  communities: z.boolean(),
});

export const moderationSchema = z.object({
  reportId: z.string().trim().min(1),
  decision: z.enum(["RESOLVED", "DISMISSED"]),
  note: optionalText(500, "Use no máximo 500 caracteres."),
});
