"use client";

import { ShieldCheck } from "lucide-react";
import { useActionState } from "react";

import { reviewOrganizationAction } from "@/app/actions/opportunities";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";

export function OrganizationReviewForm({ organizationId }: { organizationId: string }) {
  const [state, formAction] = useActionState(reviewOrganizationAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-3" noValidate>
      <input type="hidden" name="organizationId" value={organizationId} />

      <div className="grid gap-3 sm:grid-cols-[190px_1fr]">
        <Field label="Decisão" htmlFor={`decision-${organizationId}`} error={state.fieldErrors?.decision}>
          <Select id={`decision-${organizationId}`} name="decision" defaultValue="APPROVED">
            <option value="APPROVED">Aprovar e verificar</option>
            <option value="REJECTED">Não aprovar</option>
          </Select>
        </Field>

        <Field
          label="Observação"
          htmlFor={`note-${organizationId}`}
          optional
          error={state.fieldErrors?.note}
          hint="A observação é enviada à organização."
        >
          <Textarea id={`note-${organizationId}`} name="note" rows={2} maxLength={500} />
        </Field>
      </div>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <SubmitButton size="sm" pendingLabel="Registrando decisão…">
        <ShieldCheck className="size-3.5" aria-hidden />
        Registrar decisão
      </SubmitButton>
    </form>
  );
}
