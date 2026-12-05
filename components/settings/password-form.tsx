"use client";

import { useActionState } from "react";

import { changePasswordAction } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";

export function PasswordForm() {
  const [state, formAction] = useActionState(changePasswordAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.ok && state.message ? <Alert variant="success">{state.message}</Alert> : null}
      {state.message && !state.ok ? <Alert variant="danger">{state.message}</Alert> : null}

      <Field label="Senha atual" htmlFor="currentPassword" error={state.fieldErrors?.currentPassword}>
        <Input
          id="currentPassword"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(state.fieldErrors?.currentPassword)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Nova senha"
          htmlFor="password"
          error={state.fieldErrors?.password}
          hint="8+ caracteres, com letra e número."
        >
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
        </Field>

        <Field
          label="Confirmar nova senha"
          htmlFor="confirmPassword"
          error={state.fieldErrors?.confirmPassword}
        >
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            aria-invalid={Boolean(state.fieldErrors?.confirmPassword)}
          />
        </Field>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11.5px] text-ink-faint">
          Ao trocar a senha, as outras sessões são encerradas automaticamente.
        </p>
        <SubmitButton size="sm" pendingLabel="Atualizando…">
          Trocar senha
        </SubmitButton>
      </div>
    </form>
  );
}
