"use client";

import { useActionState } from "react";

import { requestPasswordResetAction } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(requestPasswordResetAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.ok && state.message ? (
        <Alert variant="info" title="Solicitação registrada">
          {state.message}
        </Alert>
      ) : null}

      {state.message && !state.ok ? <Alert variant="danger">{state.message}</Alert> : null}

      {state.devHint ? (
        <Alert variant="warning" title="Envio de e-mail ainda não configurado">
          <p>
            Este ambiente não tem um provedor de e-mail conectado, então o link não foi enviado.
            Use o link abaixo — ele também aparece no log do servidor e é válido por 1 hora.
          </p>
          <a
            href={state.devHint}
            className="mt-2 inline-block break-all text-[12.5px] font-medium text-primary underline underline-offset-2"
          >
            {state.devHint}
          </a>
        </Alert>
      ) : null}

      <Field label="E-mail" htmlFor="email" error={state.fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@escola.edu.br"
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
      </Field>

      <SubmitButton className="w-full" size="lg" pendingLabel="Gerando link…">
        Gerar link de redefinição
      </SubmitButton>
    </form>
  );
}
