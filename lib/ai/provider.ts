import "server-only";

import type { AiConfig } from "@/lib/ai/config";

/**
 * Minimal client for OpenAI-compatible chat completions, streamed.
 *
 * The provider's response body is parsed here so the route can forward only the
 * generated text and still capture the usage numbers the provider reports. No
 * estimate is made: when the provider omits usage, the field stays null.
 */

export type AiChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type AiStreamChunk =
  | { type: "text"; text: string }
  | {
      type: "usage";
      promptTokens: number | null;
      completionTokens: number | null;
    };

export class AiProviderError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "AiProviderError";
    this.status = status;
  }
}

function textFromDelta(delta: unknown): string {
  if (!delta || typeof delta !== "object") return "";
  const content = (delta as { content?: unknown }).content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) =>
        part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string"
          ? (part as { text: string }).text
          : "",
      )
      .join("");
  }
  return "";
}

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export async function* streamChatCompletion({
  config,
  messages,
  signal,
}: {
  config: AiConfig;
  messages: AiChatMessage[];
  signal?: AbortSignal;
}): AsyncGenerator<AiStreamChunk> {
  const endpoint = `${config.baseUrl.replace(/\/+$/, "")}/chat/completions`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        stream: true,
        temperature: 0.4,
        max_tokens: config.maxOutputTokens,
        stream_options: { include_usage: true },
      }),
      signal,
      cache: "no-store",
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new AiProviderError("Não foi possível falar com o provedor de IA.");
  }

  if (!response.ok || !response.body) {
    // Never surface the provider body: it can echo request details.
    await response.text().catch(() => "");
    throw new AiProviderError(
      response.status === 401 || response.status === 403
        ? "O provedor recusou a credencial configurada."
        : response.status === 429
          ? "O provedor está limitando as requisições. Tente novamente em instantes."
          : "O provedor de IA retornou um erro.",
      response.status,
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  // A mutable box: the value is assigned inside the SSE line handler, and
  // TypeScript's flow analysis cannot see assignments made in a closure.
  const usageBox: {
    current: { promptTokens: number | null; completionTokens: number | null } | null;
  } = { current: null };

  const handleLine = (line: string): string => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return "";
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") return "";

    let event: unknown;
    try {
      event = JSON.parse(payload);
    } catch {
      return "";
    }
    if (!event || typeof event !== "object") return "";

    const record = event as {
      choices?: Array<{ delta?: unknown }>;
      usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
    };

    if (record.usage) {
      usageBox.current = {
        promptTokens: numberOrNull(record.usage.prompt_tokens),
        completionTokens: numberOrNull(record.usage.completion_tokens),
      };
    }

    const delta = record.choices?.[0]?.delta;
    return textFromDelta(delta);
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() ?? "";
      for (const event of events) {
        for (const line of event.split(/\r?\n/)) {
          const text = handleLine(line);
          if (text) yield { type: "text", text };
        }
      }
    }

    if (buffer.trim()) {
      for (const line of buffer.split(/\r?\n/)) {
        const text = handleLine(line);
        if (text) yield { type: "text", text };
      }
    }

    const finalUsage = usageBox.current;
    if (finalUsage) {
      yield {
        type: "usage",
        promptTokens: finalUsage.promptTokens,
        completionTokens: finalUsage.completionTokens,
      };
    }
  } finally {
    reader.releaseLock();
  }
}
