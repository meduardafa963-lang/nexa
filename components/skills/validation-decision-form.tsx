"use client";

import { useActionState } from "react";

import { respondSkillValidationAction } from "@/app/actions/skill-validations";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";

export function ValidationDecisionForm({ validationId }: { validationId: string }) {
  const [state, formAction] = useActionState(respondSkillValidationAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-3" noValidate>
      <input type="hidden" name="validationId" value={validationId} />

      <Field
        label="Observação"
        htmlFor={`validation-note-${validationId}`}
        optional
        error={state.fieldErrors?.note}
      >
        <Textarea
          id={`validation-note-${validationId}`}
          name="note"
          rows={2}
          maxLength={500}
          placeholder="O que você observou? A estudante vê esta observação."
        />
      </Field>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <SubmitButton
          size="sm"
          name="decision"
          value="APPROVED"
          pendingLabel="Validando…"
        >
          Validar competência
        </SubmitButton>
        <SubmitButton
          size="sm"
          variant="secondary"
          name="decision"
          value="DECLINED"
          pendingLabel="Enviando…"
        >
          Recusar
        </SubmitButton>
      </div>
    </form>
  );
}
