import "server-only";

import type { NotificationType } from "@/lib/constants/social";
import { prisma } from "@/lib/db";
import { truncate } from "@/lib/utils";

/**
 * Create an in-app notification, honouring the recipient's preferences.
 * Self-notifications are never created. Notifications are a convenience, so a
 * failure here must not roll back the interaction that triggered it.
 */
export async function notifyUser(input: {
  userId: string;
  actorId?: string | null;
  type: NotificationType;
  href?: string | null;
  preview?: string | null;
}): Promise<void> {
  if (input.userId === input.actorId) return;

  try {
    const preferences = await prisma.notificationPreference.findUnique({
      where: { userId: input.userId },
    });

    const allowed =
      input.type === "LIKE"
        ? (preferences?.likes ?? true)
        : input.type === "COMMENT"
          ? (preferences?.comments ?? true)
          : input.type === "FOLLOW"
            ? (preferences?.follows ?? true)
            : input.type === "COMMUNITY_JOIN"
              ? (preferences?.communities ?? true)
              : true;

    if (!allowed) return;

    await prisma.notification.create({
      data: {
        userId: input.userId,
        actorId: input.actorId ?? null,
        type: input.type,
        href: input.href ?? null,
        preview: input.preview ? truncate(input.preview, 120) : null,
      },
    });
  } catch (error) {
    console.error("[notify] failed", input.type, error);
  }
}
