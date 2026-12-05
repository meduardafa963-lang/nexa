"use client";

import { CalendarClock, Send } from "lucide-react";
import { useActionState } from "react";

import { createOpportunityAction } from "@/app/actions/opportunities";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import { EDUCATION_LEVEL_LABELS, EDUCATION_LEVELS } from "@/lib/constants/domain";
import {
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_MODALITIES,
  OPPORTUNITY_MODALITY_LABELS,
} from "@/lib/constants/opportunities";

export function OpportunityForm() {
  const [state, formAction] = useActionState(createOpportunityAction, emptyActionState);

  return (
    <section className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Send className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-[14px] font-semibold text-ink">Publicar oportunidade</h2>
          <p className="text-[11.5px] text-ink-faint">
            Publicada imediatamente, visível para pessoas autenticadas.
          </p>
        </div>
      </div>

      <form action={formAction} className="space-y-3" noValidate>
        <Field label="Título" htmlFor="opportunity-title" error={state.fieldErrors?.title}>
          <Input
            id="opportunity-title"
            name="title"
            maxLength={140}
            required
            placeholder="Estágio em análise de dados"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Categoria"
            htmlFor="opportunity-category"
            error={state.fieldErrors?.category}
          >
            <Select id="opportunity-category" name="category" required defaultValue="INTERNSHIP">
              {OPPORTUNITY_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {OPPORTUNITY_CATEGORY_LABELS[category]}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Modalidade"
            htmlFor="opportunity-modality"
            error={state.fieldErrors?.modality}
          >
            <Select id="opportunity-modality" name="modality" required defaultValue="REMOTE">
              {OPPORTUNITY_MODALITIES.map((modality) => (
                <option key={modality} value={modality}>
                  {OPPORTUNITY_MODALITY_LABELS[modality]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label="Descrição"
          htmlFor="opportunity-description"
          error={state.fieldErrors?.description}
        >
          <Textarea
            id="opportunity-description"
            name="description"
            rows={5}
            maxLength={3000}
            required
            placeholder="O que a oportunidade oferece, como funciona a seleção e o que a pessoa vai fazer."
          />
        </Field>

        <Field
          label="Local"
          htmlFor="opportunity-location"
          optional
          error={state.fieldErrors?.location}
          hint="Cidade e estado, ou “remoto” quando não houver local físico."
        >
          <Input id="opportunity-location" name="location" maxLength={120} />
        </Field>

        <Field
          label="Requisitos"
          htmlFor="opportunity-requirements"
          optional
          error={state.fieldErrors?.requirements}
          hint="Texto livre. A elegibilidade automática usa apenas idade e escolaridade."
        >
          <Textarea id="opportunity-requirements" name="requirements" rows={3} maxLength={1000} />
        </Field>

        <fieldset className="space-y-2">
          <legend className="text-[13px] font-medium text-ink">Escolaridade aceita</legend>
          <p className="text-[11.5px] text-ink-faint">
            Sem seleção, a oportunidade fica aberta a qualquer escolaridade.
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {EDUCATION_LEVELS.map((level) => (
              <label
                key={level}
                className="flex items-start gap-2 rounded-[0.625rem] border border-line px-3 py-2 text-[12px] text-ink-soft"
              >
                <input
                  type="checkbox"
                  name="educationLevels"
                  value={level}
                  className="mt-0.5 size-3.5 accent-[var(--color-primary)]"
                />
                {EDUCATION_LEVEL_LABELS[level]}
              </label>
            ))}
          </div>
          {state.fieldErrors?.educationLevels ? (
            <p className="text-[12.5px] text-danger">{state.fieldErrors.educationLevels}</p>
          ) : null}
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Idade mínima" htmlFor="opportunity-min-age" optional error={state.fieldErrors?.minAge}>
            <Input id="opportunity-min-age" name="minAge" type="number" min={10} max={100} />
          </Field>
          <Field label="Idade máxima" htmlFor="opportunity-max-age" optional error={state.fieldErrors?.maxAge}>
            <Input id="opportunity-max-age" name="maxAge" type="number" min={10} max={100} />
          </Field>
          <Field label="Prazo" htmlFor="opportunity-deadline" error={state.fieldErrors?.deadline}>
            <Input id="opportunity-deadline" name="deadline" type="date" required />
          </Field>
        </div>

        {state.message ? (
          <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
        ) : null}

        <SubmitButton size="sm" pendingLabel="Publicando…" className="w-full">
          <CalendarClock className="size-3.5" aria-hidden />
          Publicar oportunidade
        </SubmitButton>
      </form>
    </section>
  );
}
