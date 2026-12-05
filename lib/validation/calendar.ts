import { z } from "zod";

import { CALENDAR_KINDS } from "@/lib/constants/calendar";

/**
 * `datetime-local` sends "YYYY-MM-DDTHH:mm" without a timezone. Interpret it as
 * UTC so the wall time the person typed is what the calendar displays,
 * independent of the server's timezone.
 */
function parseDateTimeLocal(value: string): Date | null {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::\d{2})?$/.exec(value.trim());
  if (!match?.[1]) return null;
  const date = new Date(`${match[1]}:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const calendarEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Use pelo menos 3 caracteres no título.")
    .max(120, "Use no máximo 120 caracteres no título."),
  notes: z
    .string()
    .trim()
    .max(500, "Use no máximo 500 caracteres nas observações.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null)),
  kind: z.enum(CALENDAR_KINDS),
  startsAt: z
    .string()
    .trim()
    .min(1, "Informe a data e o horário.")
    .transform((value) => parseDateTimeLocal(value))
    .refine((value): value is Date => value !== null, "Data ou horário inválido."),
});
