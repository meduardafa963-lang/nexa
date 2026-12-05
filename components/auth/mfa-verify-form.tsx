"use client";

import { useActionState } from "react";

import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState, type ActionState } from "@/lib/actions/shared";

type MfaVerifyFormProps = {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel?: string;
  hint?: string;
};

/** Code entry for the second factor (login or settings enrollment). */
export function MfaVerifyForm({
  action,
  submitLabel = "Verificar",
  hint = "6 dígitos do app autenticador ou um código de recuperação.",
}: MfaVerifyFormProps) {
  const [state, formAction] = useActionState(action, emptyActionState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.message ? <Alert variant="danger">{state.message}</Alert> : null}

      <Field label="Código de verificação" htmlFor="code" error={state.fieldErrors?.code} hint={hint}>
        <Input
          id="code"
          name="code"
          inputMode="text"
          autoComplete="one-time-code"
          placeholder="000000"
          maxLength={40}
          required
          autoFocus
          aria-invalid={Boolean(state.fieldErrors?.code)}
        />
      </Field>

      <SubmitButton className="w-full" pendingLabel="Verificando…">
        {submitLabel}
      </SubmitButton>
    </form>
  );
}
