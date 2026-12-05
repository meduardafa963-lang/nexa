"use client";

import { useActionState } from "react";

import { resolveReportAction } from "@/app/actions/moderation";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";

export function ReportDecisionForm({ reportId }: { reportId: string }) {
  const [state, formAction] = useActionState(resolveReportAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-2.5">
      <input type="hidden" name="reportId" value={reportId} />
      <Textarea
        name="note"
        rows={2}
        maxLength={500}
        placeholder="Nota interna da decisão (opcional)"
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
      <div className="flex flex-wrap gap-2">
        <SubmitButton size="sm" name="decision" value="RESOLVED" pendingLabel="Salvando…">
          Marcar como resolvida
        </SubmitButton>
        <SubmitButton
          size="sm"
          variant="secondary"
          name="decision"
          value="DISMISSED"
          pendingLabel="Salvando…"
        >
          Arquivar sem ação
        </SubmitButton>
      </div>
    </form>
  );
}
