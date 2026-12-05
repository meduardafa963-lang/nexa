"use client";

import { Send } from "lucide-react";
import { useActionState, useEffect, useState } from "react";

import { postCommunityMessageAction } from "@/app/actions/communities";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";

export function MessageComposer({ communityId }: { communityId: string }) {
  const [state, formAction] = useActionState(postCommunityMessageAction, emptyActionState);
  const [body, setBody] = useState("");

  useEffect(() => {
    if (state.ok) setBody("");
  }, [state]);

  return (
    <form action={formAction} className="space-y-2 border-t border-line pt-4">
      <input type="hidden" name="communityId" value={communityId} />
      <Textarea
        name="body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={2}
        maxLength={1000}
        placeholder="Escreva uma mensagem para a comunidade…"
        aria-label="Mensagem para a comunidade"
        required
      />
      {state.message && !state.ok ? (
        <p role="alert" className="text-[12px] text-danger">
          {state.message}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-ink-faint">
          Participantes podem ler e responder. Quem administra pode remover mensagens.
        </p>
        <SubmitButton size="sm" pendingLabel="Enviando…">
          <Send className="size-4" aria-hidden />
          Enviar
        </SubmitButton>
      </div>
    </form>
  );
}
