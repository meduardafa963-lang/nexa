"use client";

import { useActionState } from "react";

import { disableMfaAction } from "@/app/actions/mfa";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";

/** Disabling MFA always requires the current password. */
export function MfaDisableForm() {
  const [state, formAction] = useActionState(disableMfaAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-3" noValidate>
      {state.ok && state.message ? <Alert variant="success">{state.message}</Alert> : null}
      {state.message && !state.ok ? <Alert variant="danger">{state.message}</Alert> : null}

      <Field
        label="Senha atual"
        htmlFor="mfa-password"
        error={state.fieldErrors?.password}
        hint="A senha confirma que é você desativando o segundo fator."
      >
        <Input
          id="mfa-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
        />
      </Field>

      <SubmitButton variant="secondary" size="sm" pendingLabel="Desativando…">
        Desativar verificação em duas etapas
      </SubmitButton>
    </form>
  );
}
