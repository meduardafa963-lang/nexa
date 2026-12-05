"use client";

import { useActionState, useEffect, useState } from "react";

import { addCommentAction } from "@/app/actions/social";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";

export function CommentForm({ postId }: { postId: string }) {
  const [state, formAction] = useActionState(addCommentAction, emptyActionState);
  const [body, setBody] = useState("");

  useEffect(() => {
    if (state.ok) setBody("");
  }, [state]);

  return (
    <form action={formAction} className="space-y-2.5">
      <input type="hidden" name="postId" value={postId} />
      <Textarea
        name="body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={3}
        maxLength={600}
        placeholder="Escreva um comentário respeitoso e útil…"
        aria-label="Seu comentário"
        required
      />
      {state.message && !state.ok ? (
        <p role="alert" className="text-[12.5px] text-danger">
          {state.message}
        </p>
      ) : null}
      {state.ok && state.message ? (
        <p className="text-[12.5px] text-success">{state.message}</p>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] text-ink-faint">Sem respostas encadeadas, por design.</span>
        <SubmitButton size="sm" pendingLabel="Enviando…">
          Comentar
        </SubmitButton>
      </div>
    </form>
  );
}
