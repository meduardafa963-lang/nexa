import { z } from "zod";

import { PORTFOLIO_KINDS } from "@/lib/constants/portfolio";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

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

export const portfolioItemSchema = z.object({
  kind: z.enum(PORTFOLIO_KINDS),
  title: z
    .string()
    .trim()
    .min(3, "Descreva o item com pelo menos 3 caracteres.")
    .max(140, "Use no máximo 140 caracteres no título."),
  issuer: optionalText(120, "Use no máximo 120 caracteres."),
  completedAt: optionalDate,
  url: optionalUrl,
  description: optionalText(600, "Use no máximo 600 caracteres."),
});
