"use client";

import { Send } from "lucide-react";
import { useActionState } from "react";

import { applyToOpportunityAction } from "@/app/actions/opportunities";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";

export function ApplyForm({
  opportunityId,
  eligible,
  reasons,
  applied,
}: {
  opportunityId: string;
  eligible: boolean;
  reasons: string[];
  applied: boolean;
}) {
  const [state, formAction] = useActionState(applyToOpportunityAction, emptyActionState);

  if (applied) {
    return (
      <Alert variant="success" title="Candidatura registrada">
        O prazo desta oportunidade está no seu calendário. Você pode retirar a candidatura nesta
        página.
      </Alert>
    );
  }

  if (!eligible) {
    return (
      <Alert variant="warning" title="Esta oportunidade não está disponível para o seu perfil">
        {reasons.join(" ")}
      </Alert>
    );
  }

  return (
    <form action={formAction} className="space-y-3" noValidate>
      <input type="hidden" name="opportunityId" value={opportunityId} />

      <Field
        label="Mensagem para a organização"
        htmlFor="application-message"
        optional
        error={state.fieldErrors?.message}
        hint="A organização vê seu nome público e esta mensagem. Nada além disso."
      >
        <Textarea
          id="application-message"
          name="message"
          rows={4}
          maxLength={600}
          placeholder="Por que esta oportunidade faz sentido para você."
        />
      </Field>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <SubmitButton size="sm" pendingLabel="Registrando…" className="w-full">
        <Send className="size-3.5" aria-hidden />
        Registrar candidatura
      </SubmitButton>

      <p className="text-[11px] leading-relaxed text-ink-faint">
        A candidatura é um registro na NEXA e adiciona o prazo ao seu calendário. A NEXA não envia
        currículo nem dados de contato automaticamente para a organização.
      </p>
    </form>
  );
}
