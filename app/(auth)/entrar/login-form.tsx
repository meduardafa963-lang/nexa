"use client";

import { useActionState, useState } from "react";
import Link from "next/link";

import { loginAction } from "@/app/actions/auth";
import { emptyActionState } from "@/lib/actions/shared";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, emptyActionState);
  // Controlled so a failed attempt keeps the e-mail: React resets the form
  // after every action, and retyping the address is unnecessary friction.
  const [email, setEmail] = useState("");

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.message ? <Alert variant="danger">{state.message}</Alert> : null}

      <Field label="E-mail" htmlFor="email" error={state.fieldErrors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="voce@escola.edu.br"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          aria-invalid={Boolean(state.fieldErrors?.email)}
        />
      </Field>

      <Field label="Senha" htmlFor="password" error={state.fieldErrors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          placeholder="Sua senha"
          required
          aria-invalid={Boolean(state.fieldErrors?.password)}
        />
      </Field>

      <div className="flex items-center justify-end">
        <Link
          href="/recuperar-senha"
          className="text-[12.5px] text-ink-soft transition-colors hover:text-ink"
        >
          Esqueci minha senha
        </Link>
      </div>

      <SubmitButton className="w-full" size="lg" pendingLabel="Entrando…">
        Entrar
      </SubmitButton>
    </form>
  );
}
