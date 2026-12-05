"use client";

import { FolderPlus } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { addPortfolioItemAction } from "@/app/actions/portfolio";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import { PORTFOLIO_KINDS, PORTFOLIO_KIND_LABELS } from "@/lib/constants/portfolio";

export function PortfolioForm() {
  const [state, formAction] = useActionState(addPortfolioItemAction, emptyActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <section className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
          <FolderPlus className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-[14px] font-semibold text-ink">Adicionar ao portfólio</h2>
          <p className="text-[11.5px] text-ink-faint">Curso, certificado ou conquista.</p>
        </div>
      </div>

      <form ref={formRef} action={formAction} className="space-y-3" noValidate>
        <Field label="Tipo" htmlFor="portfolio-kind" error={state.fieldErrors?.kind}>
          <Select id="portfolio-kind" name="kind" defaultValue="COURSE">
            {PORTFOLIO_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {PORTFOLIO_KIND_LABELS[kind]}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Título" htmlFor="portfolio-title" error={state.fieldErrors?.title}>
          <Input
            id="portfolio-title"
            name="title"
            maxLength={140}
            required
            placeholder="Curso de análise de dados"
          />
        </Field>

        <Field
          label="Instituição ou organização"
          htmlFor="portfolio-issuer"
          optional
          error={state.fieldErrors?.issuer}
        >
          <Input
            id="portfolio-issuer"
            name="issuer"
            maxLength={120}
            placeholder="Escola, plataforma ou organizador"
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Data de conclusão"
            htmlFor="portfolio-date"
            optional
            error={state.fieldErrors?.completedAt}
          >
            <Input id="portfolio-date" name="completedAt" type="date" />
          </Field>

          <Field label="Link" htmlFor="portfolio-url" optional error={state.fieldErrors?.url}>
            <Input
              id="portfolio-url"
              name="url"
              type="url"
              inputMode="url"
              maxLength={500}
              placeholder="https://…"
            />
          </Field>
        </div>

        <Field
          label="Descrição"
          htmlFor="portfolio-description"
          optional
          error={state.fieldErrors?.description}
        >
          <Textarea
            id="portfolio-description"
            name="description"
            rows={2}
            maxLength={600}
            placeholder="O que você aprendeu, produziu ou conquistou"
          />
        </Field>

        {state.message ? (
          <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
        ) : null}

        <SubmitButton size="sm" pendingLabel="Adicionando…" className="w-full">
          <FolderPlus className="size-3.5" aria-hidden />
          Adicionar ao portfólio
        </SubmitButton>

        <p className="text-[11px] leading-relaxed text-ink-faint">
          Os itens são autodeclarados e não passam por verificação automática. O portfólio respeita
          a visibilidade “Portfólio” do seu perfil.
        </p>
      </form>
    </section>
  );
}
