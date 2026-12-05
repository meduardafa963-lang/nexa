"use client";

import { Building2 } from "lucide-react";
import { useActionState } from "react";

import { submitOrganizationAction } from "@/app/actions/opportunities";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";

export type OrganizationFormData = {
  legalName: string;
  description: string;
  website: string;
  city: string;
  state: string;
  status: string;
  reviewNote: string | null;
};

export function OrganizationForm({ organization }: { organization: OrganizationFormData | null }) {
  const [state, formAction] = useActionState(submitOrganizationAction, emptyActionState);
  const pending = organization?.status === "PENDING";
  const rejected = organization?.status === "REJECTED";

  return (
    <section className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Building2 className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-[14px] font-semibold text-ink">
            {pending ? "Dados em análise" : rejected ? "Corrigir e reenviar" : "Verificar organização"}
          </h2>
          <p className="text-[11.5px] text-ink-faint">
            A verificação é feita pela equipe NEXA antes de qualquer publicação.
          </p>
        </div>
      </div>

      {pending ? (
        <Alert variant="warning" className="mb-4">
          Sua organização está na fila de análise. Você pode atualizar os dados abaixo; o envio
          volta para o fim da fila.
        </Alert>
      ) : null}

      {rejected ? (
        <Alert variant="danger" className="mb-4" title="A verificação não foi aprovada">
          {organization?.reviewNote ?? "A equipe não deixou uma observação. Revise os dados e reenvie."}
        </Alert>
      ) : null}

      <form action={formAction} className="space-y-3" noValidate>
        <Field
          label="Nome oficial"
          htmlFor="organization-legal-name"
          error={state.fieldErrors?.legalName}
          hint="Como a organização aparece em documentos e no site."
        >
          <Input
            id="organization-legal-name"
            name="legalName"
            maxLength={140}
            required
            defaultValue={organization?.legalName ?? ""}
            placeholder="Instituto Horizonte de Educação"
          />
        </Field>

        <Field
          label="Descrição"
          htmlFor="organization-description"
          error={state.fieldErrors?.description}
        >
          <Textarea
            id="organization-description"
            name="description"
            rows={4}
            maxLength={1000}
            required
            defaultValue={organization?.description ?? ""}
            placeholder="O que a organização faz, desde quando atua e que tipo de oportunidades oferece."
          />
        </Field>

        <Field
          label="Site"
          htmlFor="organization-website"
          optional
          error={state.fieldErrors?.website}
        >
          <Input
            id="organization-website"
            name="website"
            type="url"
            maxLength={500}
            defaultValue={organization?.website ?? ""}
            placeholder="https://"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Cidade" htmlFor="organization-city" optional error={state.fieldErrors?.city}>
            <Input
              id="organization-city"
              name="city"
              maxLength={80}
              defaultValue={organization?.city ?? ""}
            />
          </Field>
          <Field label="Estado" htmlFor="organization-state" optional error={state.fieldErrors?.state}>
            <Input
              id="organization-state"
              name="state"
              maxLength={60}
              defaultValue={organization?.state ?? ""}
            />
          </Field>
        </div>

        {state.message ? (
          <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
        ) : null}

        <SubmitButton size="sm" pendingLabel="Enviando…" className="w-full">
          <Building2 className="size-3.5" aria-hidden />
          {rejected ? "Reenviar para análise" : pending ? "Atualizar dados" : "Enviar para análise"}
        </SubmitButton>

        <p className="text-[11px] leading-relaxed text-ink-faint">
          Não há cobrança nem selo automático. A aprovação é manual e fica registrada na auditoria
          da plataforma.
        </p>
      </form>
    </section>
  );
}
