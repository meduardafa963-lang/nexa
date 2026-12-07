import { NextResponse } from "next/server";
import { z } from "zod";

import { getAiConfig } from "@/lib/ai/config";
import { buildProfileContext } from "@/lib/ai/context";
import { AI_SYSTEM_PROMPT, contextMessage } from "@/lib/ai/prompt";
import {
  AiProviderError,
  streamChatCompletion,
  type AiChatMessage,
} from "@/lib/ai/provider";
import { countMessagesToday } from "@/lib/ai/usage";
import { rateLimit } from "@/lib/auth/rate-limit";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { can } from "@/lib/rbac";
import { resolveAiDailyLimit } from "@/lib/plans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Escreva uma mensagem.")
    .max(4000, "Use no máximo 4000 caracteres."),
  conversationId: z.string().trim().min(1).max(40).optional().nullable(),
  includeContext: z.boolean().optional(),
});

function jsonError(message: string, status: number, extra?: Record<string, unknown>) {
  return NextResponse.json({ message, ...extra }, { status });
}

/**
 * Streaming chat endpoint. The provider key stays here; the browser receives
 * only generated text. Rate limits apply before the provider is called, and the
 * conversation/message rows are written by the server, never by the client.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError("Entre para usar a NEXA AI.", 401);
  if (!can(user, "ai.use")) return jsonError("Sua conta não tem acesso à NEXA AI.", 403);

  const config = getAiConfig();
  if (!config) {
    return jsonError(
      "A NEXA AI ainda não tem provedor configurado neste ambiente.",
      503,
    );
  }

  const limit = rateLimit(`ai.chat:${user.id}`, 8, 60_000);
  if (!limit.allowed) {
    return jsonError("Muitas mensagens em pouco tempo. Aguarde um instante.", 429);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError("Mensagem inválida.", 400);
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Mensagem inválida.", 400);
  }

  const message = parsed.data.message;

  if (parsed.data.conversationId) {
    const owned = await prisma.aiConversation.findFirst({
      where: { id: parsed.data.conversationId, userId: user.id },
      select: { id: true },
    });
    if (!owned) return jsonError("Conversa não encontrada.", 404);
  }

  const dailyLimit = resolveAiDailyLimit(
    user.plan,
    config.dailyLimit,
    config.premiumDailyLimit,
  );

  const usedToday = await countMessagesToday(user.id);
  if (usedToday >= dailyLimit) {
    return jsonError(
      `Você atingiu o limite de ${dailyLimit} mensagens por dia. O limite volta a zero à meia-noite (UTC).`,
      429,
      { limitReached: true, dailyLimit },
    );
  }

  const conversation = parsed.data.conversationId
    ? { id: parsed.data.conversationId }
    : await prisma.aiConversation.create({
        data: { userId: user.id, title: message.slice(0, 80) },
        select: { id: true },
      });

  const historyRows = await prisma.aiMessage.findMany({
    where: { conversationId: conversation.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { role: true, content: true },
  });

  const messages: AiChatMessage[] = [{ role: "system", content: AI_SYSTEM_PROMPT }];

  if (parsed.data.includeContext) {
    const context = await buildProfileContext(user.id);
    if (context) messages.push({ role: "system", content: contextMessage(context) });
  }

  for (const row of historyRows.reverse()) {
    if (row.role === "USER" || row.role === "ASSISTANT") {
      messages.push({
        role: row.role === "USER" ? "user" : "assistant",
        content: row.content,
      });
    }
  }
  messages.push({ role: "user", content: message });

  await prisma.aiMessage.create({
    data: { conversationId: conversation.id, role: "USER", content: message },
  });

  const abort = new AbortController();
  request.signal.addEventListener("abort", () => abort.abort());

  const iterator = streamChatCompletion({ config, messages, signal: abort.signal });

  // Preflight the first chunk so an early provider failure still becomes a JSON
  // error with the right status, instead of a broken 200 stream.
  let firstText = "";
  let firstUsage: { promptTokens: number | null; completionTokens: number | null } | null = null;
  let finished = false;

  try {
    while (true) {
      const step = await iterator.next();
      if (step.done) {
        finished = true;
        break;
      }
      if (step.value.type === "text") {
        firstText = step.value.text;
        break;
      }
      firstUsage = {
        promptTokens: step.value.promptTokens,
        completionTokens: step.value.completionTokens,
      };
    }
  } catch (error) {
    console.error("[ai] provider failed before streaming", error);
    return jsonError(
      error instanceof AiProviderError
        ? error.message
        : "Não foi possível obter resposta do provedor de IA.",
      502,
    );
  }

  if (finished) {
    return jsonError("O provedor não retornou nenhum texto.", 502);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answer = firstText;
      let promptTokens = firstUsage?.promptTokens ?? null;
      let completionTokens = firstUsage?.completionTokens ?? null;

      const push = (text: string) => {
        if (text) controller.enqueue(encoder.encode(text));
      };

      try {
        push(firstText);
        while (true) {
          const step = await iterator.next();
          if (step.done) break;
          if (step.value.type === "text") {
            answer += step.value.text;
            push(step.value.text);
          } else {
            promptTokens = step.value.promptTokens;
            completionTokens = step.value.completionTokens;
          }
        }
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          console.error("[ai] stream interrupted", error);
          push("\n\n— A resposta foi interrompida por um erro do provedor. Tente novamente.");
        }
      } finally {
        if (answer.trim()) {
          await prisma.aiMessage
            .create({
              data: {
                conversationId: conversation.id,
                role: "ASSISTANT",
                content: answer,
                promptTokens,
                completionTokens,
              },
            })
            .catch((error) => console.error("[ai] failed to save reply", error));
          await prisma.aiConversation
            .update({ where: { id: conversation.id }, data: { updatedAt: new Date() } })
            .catch(() => undefined);
        }
        try {
          controller.close();
        } catch {
          // Already closed by the runtime when the client disconnected.
        }
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Conversation-Id": conversation.id,
      "X-Accel-Buffering": "no",
    },
  });
}
