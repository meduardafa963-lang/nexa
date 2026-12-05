"use client";

import { Send, Sparkles, Square, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export type ChatMessage = { role: "USER" | "ASSISTANT"; content: string };

/**
 * Client-side chat surface. It only sends text to `/api/ai/chat` and renders the
 * streamed reply; all authorization, limits and persistence happen on the
 * server. Nothing here knows the provider key.
 */
export function AiChat({
  conversationId,
  initialMessages,
  dailyLimit,
  usedToday,
}: {
  conversationId: string | null;
  initialMessages: ChatMessage[];
  dailyLimit: number;
  usedToday: number;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [conversation, setConversation] = useState<string | null>(conversationId);
  const [input, setInput] = useState("");
  const [includeContext, setIncludeContext] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [used, setUsed] = useState(usedToday);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const limitReached = used >= dailyLimit;

  function scrollToBottom() {
    requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ block: "end" }));
  }

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const text = input.trim();
    if (!text || pending || limitReached) return;

    setPending(true);
    setError(null);
    setInput("");
    setMessages((previous) => [
      ...previous,
      { role: "USER", content: text },
      { role: "ASSISTANT", content: "" },
    ]);
    scrollToBottom();

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          conversationId: conversation,
          includeContext,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string };
        setMessages((previous) => previous.slice(0, -1));
        setError(data.message ?? "Não foi possível obter resposta do provedor de IA.");
        return;
      }

      const newId = response.headers.get("X-Conversation-Id");
      if (newId) setConversation(newId);

      const reader = response.body?.getReader();
      if (!reader) {
        setMessages((previous) => previous.slice(0, -1));
        setError("O navegador não conseguiu ler a resposta.");
        return;
      }

      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;
        setMessages((previous) => {
          const next = [...previous];
          const last = next[next.length - 1];
          if (!last || last.role !== "ASSISTANT") return previous;
          next[next.length - 1] = { ...last, content: last.content + chunk };
          return next;
        });
        scrollToBottom();
      }

      setUsed((value) => value + 1);
      router.refresh();
    } catch (caught) {
      if ((caught as Error).name === "AbortError") {
        setMessages((previous) => {
          const next = [...previous];
          const last = next[next.length - 1];
          if (last && last.role === "ASSISTANT" && last.content.length === 0) {
            next.pop();
          }
          return next;
        });
      } else {
        setMessages((previous) => {
          const last = previous[previous.length - 1];
          return last?.role === "ASSISTANT" && last.content.length === 0
            ? previous.slice(0, -1)
            : previous;
        });
        setError("A conexão com a NEXA AI falhou. Tente novamente.");
      }
    } finally {
      setPending(false);
      abortRef.current = null;
    }
  }

  return (
    <div className="rounded-card border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
          <Sparkles className="size-3.5 text-primary" aria-hidden />
          Conversa
        </p>
        <span className="text-[11px] text-ink-faint">
          {used} de {dailyLimit} mensagens hoje
        </span>
      </div>

      <div className="max-h-[26rem] min-h-[16rem] space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="rounded-[0.625rem] bg-surface-muted/60 px-3.5 py-3 text-[12.5px] leading-relaxed text-ink-soft">
            Escreva uma pergunta sobre estudos, competências, projetos ou próximos passos. As
            respostas são geradas por um provedor de IA configurado no servidor e podem conter
            erros.
          </div>
        ) : (
          messages.map((message, index) => {
            const isUser = message.role === "USER";
            return (
              <div
                key={`${message.role}-${index}`}
                className={cn("flex gap-2.5", isUser ? "justify-end" : "justify-start")}
              >
                {!isUser ? (
                  <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                    <Sparkles className="size-3.5" aria-hidden />
                  </span>
                ) : null}
                <div
                  className={cn(
                    "max-w-[88%] rounded-[0.75rem] px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line",
                    isUser
                      ? "bg-primary text-on-primary"
                      : "border border-line bg-surface-muted/60 text-ink",
                  )}
                >
                  {message.content || (
                    <span className="inline-flex gap-1 text-ink-faint" aria-label="Gerando resposta">
                      <span className="animate-pulse">•</span>
                      <span className="animate-pulse [animation-delay:150ms]">•</span>
                      <span className="animate-pulse [animation-delay:300ms]">•</span>
                    </span>
                  )}
                </div>
                {isUser ? (
                  <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-faint">
                    <UserRound className="size-3.5" aria-hidden />
                  </span>
                ) : null}
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="space-y-2.5 border-t border-line px-4 py-3">
        {error ? <Alert variant="danger">{error}</Alert> : null}
        {limitReached ? (
          <Alert variant="warning">
            Você atingiu o limite de {dailyLimit} mensagens hoje. O contador volta a zero à
            meia-noite (UTC).
          </Alert>
        ) : null}

        <Textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send();
            }
          }}
          rows={3}
          maxLength={4000}
          placeholder="Pergunte algo sobre seu desenvolvimento acadêmico ou profissional…"
          aria-label="Mensagem para a NEXA AI"
          disabled={limitReached}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-start gap-2 text-[11.5px] leading-relaxed text-ink-soft">
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(event) => setIncludeContext(event.target.checked)}
              className="mt-0.5 size-3.5 accent-[var(--color-primary)]"
            />
            <span>
              Incluir dados do meu perfil nesta conversa
              <span className="block text-[11px] text-ink-faint">
                Escolaridade, competências, portfólio e projetos. Sem essa opção, a NEXA AI não
                recebe seus dados.
              </span>
            </span>
          </label>

          <div className="flex items-center gap-2">
            {pending ? (
              <Button type="button" size="sm" variant="secondary" onClick={() => abortRef.current?.abort()}>
                <Square className="size-3.5" aria-hidden />
                Parar
              </Button>
            ) : null}
            <Button type="submit" size="sm" disabled={pending || limitReached || !input.trim()}>
              <Send className="size-3.5" aria-hidden />
              Enviar
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
