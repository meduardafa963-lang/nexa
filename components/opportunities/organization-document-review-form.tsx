"use client";

import { Check, X } from "lucide-react";
import { useActionState } from "react";

import { reviewOrganizationDocumentAction } from "@/app/actions/organization-documents";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";

/** Staff decision on one uploaded document. */
export function OrganizationDocumentReviewForm({ documentId }: { documentId: string }) {
  const [state, formAction] = useActionState(
    reviewOrganizationDocumentAction,
    emptyActionState,
  );

  return (
    <form action={formAction} className="space-y-2" noValidate>
      <input type="hidden" name="documentId" value={documentId} />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          name="decision"
          value="APPROVED"
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-soft transition-colors hover:border-success/40 hover:bg-success/10 hover:text-success"
        >
          <Check className="size-3" aria-hidden /> Conferido
        </button>
        <button
          type="submit"
          name="decision"
          value="REJECTED"
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[11.5px] text-ink-soft transition-colors hover:border-danger/40 hover:bg-danger/10 hover:text-danger"
        >
          <X className="size-3" aria-hidden /> Com problema
        </button>
        <input
          name="note"
          maxLength={300}
          placeholder="Observação opcional"
          aria-label="Observação sobre o documento"
          className="h-8 min-w-0 flex-1 rounded-[0.5rem] border border-line-strong bg-surface px-2.5 text-[12px] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}
    </form>
  );
}
