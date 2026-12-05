"use client";

import { useActionState } from "react";

import { updateAccountAction } from "@/app/actions/profile";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";

export function AccountForm({ displayName }: { displayName: string }) {
  const [state, formAction] = useActionState(updateAccountAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.ok && state.message ? <Alert variant="success">{state.message}</Alert> : null}
      {state.message && !state.ok ? <Alert variant="danger">{state.message}</Alert> : null}

      <Field label="Nome de exibição" htmlFor="displayName" error={state.fieldErrors?.displayName}>
        <Input id="displayName" name="displayName" defaultValue={displayName} required />
      </Field>

      <div className="flex justify-end">
        <SubmitButton size="sm" pendingLabel="Salvando…">
          Salvar
        </SubmitButton>
      </div>
    </form>
  );
}
