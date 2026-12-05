"use server";

import { revalidatePath } from "next/cache";

import { recordAudit } from "@/lib/auth/audit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";

export async function deleteAiConversationAction(formData: FormData): Promise<void> {
  const user = await requireUser();

  const conversationId = formData.get("conversationId");
  if (typeof conversationId !== "string" || !conversationId) return;

  const conversation = await prisma.aiConversation.findFirst({
    where: { id: conversationId, userId: user.id },
    select: { id: true },
  });
  if (!conversation) return;

  await prisma.aiConversation.delete({ where: { id: conversation.id } });

  await recordAudit({
    actorId: user.id,
    action: "ai.conversation.deleted",
    targetType: "AiConversation",
    targetId: conversation.id,
  });

  revalidatePath("/nexa-ai");
  revalidatePath("/nexa-ai/uso");
}
