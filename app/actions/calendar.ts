"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { rateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { calendarEventSchema } from "@/lib/validation/calendar";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createCalendarEventAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const limit = rateLimit(`calendar.create:${user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return { ok: false, message: "Muitos itens criados em pouco tempo. Tente novamente em instantes." };
  }

  const parsed = calendarEventSchema.safeParse({
    title: text(formData, "title"),
    notes: text(formData, "notes"),
    kind: text(formData, "kind"),
    startsAt: text(formData, "startsAt"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  await prisma.calendarEvent.create({
    data: {
      userId: user.id,
      title: parsed.data.title,
      notes: parsed.data.notes,
      kind: parsed.data.kind,
      startsAt: parsed.data.startsAt,
    },
  });

  revalidatePath("/calendario");
  return { ok: true, message: "Adicionado ao calendário." };
}

export async function deleteCalendarEventAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = text(formData, "eventId");
  if (!id) return;

  // deleteMany with userId makes ownership part of the query, not a check.
  await prisma.calendarEvent.deleteMany({ where: { id, userId: user.id } });
  revalidatePath("/calendario");
}
