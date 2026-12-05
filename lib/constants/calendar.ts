/** Calendar vocabulary. Values are stored as strings, validated by Zod on write. */
export const CALENDAR_KINDS = ["EVENT", "DEADLINE"] as const;
export type CalendarKind = (typeof CALENDAR_KINDS)[number];

export const CALENDAR_KIND_LABELS: Record<CalendarKind, string> = {
  EVENT: "Evento",
  DEADLINE: "Prazo",
};
