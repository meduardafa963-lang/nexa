"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, type ActionState } from "@/lib/actions/shared";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { notificationPreferencesSchema } from "@/lib/validation/social";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function markAllReadAction(): Promise<void> {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/notificacoes");
  revalidatePath("/inicio");
}

export async function markReadAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = text(formData, "id");
  if (!id) return;

  await prisma.notification.updateMany({
    where: { id, userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });

  revalidatePath("/notificacoes");
  revalidatePath("/inicio");
}

export async function updateNotificationPreferencesAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = notificationPreferencesSchema.safeParse({
    likes: formData.get("likes") === "on",
    comments: formData.get("comments") === "on",
    follows: formData.get("follows") === "on",
    communities: formData.get("communities") === "on",
  });

  if (!parsed.success) {
    return { ok: false, message: "Não foi possível salvar as preferências." };
  }

  await prisma.notificationPreference.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...parsed.data },
    update: parsed.data,
  });

  revalidatePath("/notificacoes");
  revalidatePath("/configuracoes");
  return { ok: true, message: "Preferências de notificação salvas." };
}
