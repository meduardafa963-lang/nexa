"use client";

import { useActionState } from "react";

import { createCommunityAction } from "@/app/actions/communities";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import { KNOWLEDGE_AREAS } from "@/lib/constants/domain";

export function CreateCommunityForm() {
  const [state, formAction] = useActionState(createCommunityAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-3.5" noValidate>
      <Field label="Nome" htmlFor="community-name" error={state.fieldErrors?.name}>
        <Input
          id="community-name"
          name="name"
          maxLength={60}
          minLength={3}
          placeholder="Ex.: Estudo de cálculo"
          required
        />
      </Field>

      <Field
        label="Descrição"
        htmlFor="community-description"
        hint="O que acontece aqui e para quem é a comunidade."
        error={state.fieldErrors?.description}
      >
        <Textarea
          id="community-description"
          name="description"
          rows={3}
          maxLength={600}
          placeholder="Uma comunidade para…"
          required
        />
      </Field>

      <Field label="Área do conhecimento" htmlFor="community-area" optional>
        <Select id="community-area" name="area" defaultValue="">
          <option value="">Sem área específica</option>
          {KNOWLEDGE_AREAS.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Regras"
        htmlFor="community-rules"
        optional
        hint="Condutas esperadas. A moderação pode remover conteúdos que violem estas regras."
        error={state.fieldErrors?.rules}
      >
        <Textarea
          id="community-rules"
          name="rules"
          rows={4}
          maxLength={1000}
          placeholder="Seja respeitoso; cite fontes; sem spam…"
        />
      </Field>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <SubmitButton size="sm" pendingLabel="Criando…">
        Criar comunidade
      </SubmitButton>
    </form>
  );
}
