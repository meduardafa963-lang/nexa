"use client";

import { ShieldCheck } from "lucide-react";
import { useActionState, useState } from "react";

import { registerAction } from "@/app/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";
import { ADULT_AGE, type AccountType } from "@/lib/constants/domain";

function ageFromIso(value: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const birth = new Date(`${value}T12:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDelta = now.getMonth() - birth.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && now.getDate() < birth.getDate())) age -= 1;
  return age;
}

export function RegisterForm({ accountType }: { accountType: AccountType }) {
  const [state, formAction] = useActionState(registerAction, emptyActionState);
  // Identity fields are controlled: React resets the form after an action, and
  // a validation error should not force the person to retype everything.
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const age = ageFromIso(birthDate);
  const isMinor = age !== null && age < ADULT_AGE;

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="accountType" value={accountType} />

      {state.message ? <Alert variant="danger">{state.message}</Alert> : null}

      <Field label="Nome completo" htmlFor="displayName" error={state.fieldErrors?.displayName}>
        <Input
          id="displayName"
          name="displayName"
          autoComplete="name"
          placeholder="Como você quer ser chamado"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          required
          aria-invalid={Boolean(state.fieldErrors?.displayName)}
        />
      </Field>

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

      <Field
        label="Data de nascimento"
        htmlFor="birthDate"
        error={state.fieldErrors?.birthDate}
        hint="Usamos apenas para adequar oportunidades e proteções à sua idade. Não é pública."
      >
        <Input
          id="birthDate"
          name="birthDate"
          type="date"
          required
          max={new Date().toISOString().slice(0, 10)}
          value={birthDate}
          onChange={(event) => setBirthDate(event.target.value)}
          aria-invalid={Boolean(state.fieldErrors?.birthDate)}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Senha" htmlFor="password" error={state.fieldErrors?.password} hint="8+ caracteres, com letra e número.">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            aria-invalid={Boolean(state.fieldErrors?.password)}
          />
        </Field>

        <Field label="Confirmar senha" htmlFor="confirmPassword" error={state.fieldErrors?.confirmPassword}>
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

      {isMinor ? (
        <div className="space-y-3 rounded-xl border border-line bg-surface-muted/60 p-4">
          <div className="flex gap-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <p className="text-[12.5px] leading-relaxed text-ink-soft">
              Como você tem menos de 18 anos, sua conta começa com visibilidade restrita por
              padrão. Não há mensagens privadas individuais na NEXA.
            </p>
          </div>
          <label className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-ink">
            <input
              type="checkbox"
              name="guardianAck"
              className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
            />
            <span>
              Declaro que meu responsável legal está ciente e de acordo com a criação desta conta.
            </span>
          </label>
          {state.fieldErrors?.guardianAck ? (
            <p role="alert" className="text-[12.5px] text-danger">
              {state.fieldErrors.guardianAck}
            </p>
          ) : null}
        </div>
      ) : null}

      <label className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-ink">
        <input
          type="checkbox"
          name="acceptTerms"
          className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
          required
        />
        <span>
          Li e aceito os Termos de uso e a Política de privacidade, incluindo o tratamento dos
          dados necessários para operar a conta.
        </span>
      </label>
      {state.fieldErrors?.acceptTerms ? (
        <p role="alert" className="text-[12.5px] text-danger">
          {state.fieldErrors.acceptTerms}
        </p>
      ) : null}

      <SubmitButton className="w-full" size="lg" pendingLabel="Criando conta…">
        Criar conta
      </SubmitButton>

      <p className="text-[11.5px] leading-relaxed text-ink-faint">
        Você receberá acesso ao painel imediatamente e poderá completar o perfil depois. Nenhuma
        informação do seu perfil é publicada automaticamente.
      </p>
    </form>
  );
}
