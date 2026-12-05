"use client";

import { Eye, EyeOff } from "lucide-react";
import { useActionState } from "react";

import { hideOpportunityAction, restoreOpportunityAction } from "@/app/actions/moderation";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";

/**
 * Moderation control for an opportunity. Hiding keeps the record and its
 * applications; it only removes the announcement from the public surfaces.
 */
export function OpportunityModerationForm({
  opportunityId,
  hidden,
}: {
  opportunityId: string;
  hidden: boolean;
}) {
  const [state, formAction] = useActionState(
    hidden ? restoreOpportunityAction : hideOpportunityAction,
    emptyActionState,
  );

  return (
    <form action={formAction} className="space-y-2.5">
      <input type="hidden" name="opportunityId" value={opportunityId} />
      <Textarea
        name="note"
        rows={2}
        maxLength={300}
        placeholder={
          hidden
            ? "Nota da restauração (opcional)"
            : "Motivo enviado à organização (opcional)"
        }
        aria-label="Nota da decisão"
      />
      {state.message ? (
        <p
          role="status"
          className={state.ok ? "text-[12px] text-success" : "text-[12px] text-danger"}
        >
          {state.message}
        </p>
      ) : null}
      <SubmitButton
        size="sm"
        variant={hidden ? "secondary" : "danger"}
        pendingLabel="Salvando…"
      >
        {hidden ? (
          <>
            <Eye className="size-3.5" aria-hidden />
            Restaurar anúncio
          </>
        ) : (
          <>
            <EyeOff className="size-3.5" aria-hidden />
            Ocultar anúncio
          </>
        )}
      </SubmitButton>
    </form>
  );
}
