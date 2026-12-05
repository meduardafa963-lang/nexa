import "server-only";

import { prisma } from "@/lib/db";
import { startOfUtcDay } from "@/lib/ai/config";

/** User messages sent today, counted from the same UTC boundary the UI shows. */
export async function countMessagesToday(userId: string, now = new Date()): Promise<number> {
  return prisma.aiMessage.count({
    where: {
      role: "USER",
      conversation: { userId },
      createdAt: { gte: startOfUtcDay(now) },
    },
  });
}

export type AiUsageSummary = {
  userMessages: number;
  assistantMessages: number;
  conversations: number;
  promptTokens: number;
  completionTokens: number;
  /** True when at least one reply reported usage. */
  hasTokenData: boolean;
};

/** Aggregate for the usage panel. Nothing is estimated when usage is missing. */
export async function getAiUsageSummary(
  userId: string,
  since: Date,
): Promise<AiUsageSummary> {
  const [userMessages, assistantMessages, conversations, totals, repliesWithUsage] =
    await Promise.all([
      prisma.aiMessage.count({
        where: { role: "USER", conversation: { userId }, createdAt: { gte: since } },
      }),
      prisma.aiMessage.count({
        where: { role: "ASSISTANT", conversation: { userId }, createdAt: { gte: since } },
      }),
      prisma.aiConversation.count({ where: { userId, createdAt: { gte: since } } }),
      prisma.aiMessage.aggregate({
        where: { role: "ASSISTANT", conversation: { userId }, createdAt: { gte: since } },
        _sum: { promptTokens: true, completionTokens: true },
      }),
      prisma.aiMessage.count({
        where: {
          role: "ASSISTANT",
          conversation: { userId },
          createdAt: { gte: since },
          promptTokens: { not: null },
        },
      }),
    ]);

  return {
    userMessages,
    assistantMessages,
    conversations,
    promptTokens: totals._sum.promptTokens ?? 0,
    completionTokens: totals._sum.completionTokens ?? 0,
    hasTokenData: repliesWithUsage > 0,
  };
}
