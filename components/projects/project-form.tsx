"use client";

import { FolderPlus } from "lucide-react";
import { useActionState } from "react";

import { createProjectAction } from "@/app/actions/projects";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import { KNOWLEDGE_AREAS } from "@/lib/constants/domain";

export function ProjectForm() {
  const [state, formAction] = useActionState(createProjectAction, emptyActionState);

  return (
    <section className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
          <FolderPlus className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-[14px] font-semibold text-ink">Criar projeto</h2>
          <p className="text-[11.5px] text-ink-faint">Você será o criador e participante.</p>
        </div>
      </div>

      <form action={formAction} className="space-y-3" noValidate>
        <Field label="Título" htmlFor="project-title" error={state.fieldErrors?.title}>
          <Input
            id="project-title"
            name="title"
            maxLength={100}
            required
            placeholder="Mapa de dados abertos da cidade"
          />
        </Field>

        <Field label="Área" htmlFor="project-area" optional error={state.fieldErrors?.area}>
          <Select id="project-area" name="area" defaultValue="">
            <option value="">Sem área específica</option>
            {KNOWLEDGE_AREAS.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Descrição"
          htmlFor="project-description"
          error={state.fieldErrors?.description}
        >
          <Textarea
            id="project-description"
            name="description"
            rows={4}
            maxLength={2000}
            required
            placeholder="O que o projeto quer resolver, o que já existe e o que você procura em outras pessoas."
          />
        </Field>

        {state.message ? <Alert variant="danger">{state.message}</Alert> : null}

        <SubmitButton size="sm" pendingLabel="Criando…" className="w-full">
          <FolderPlus className="size-3.5" aria-hidden />
          Criar projeto
        </SubmitButton>

        <p className="text-[11px] leading-relaxed text-ink-faint">
          Projetos ficam visíveis para pessoas autenticadas na NEXA. As tarefas são visíveis apenas
          para quem participa.
        </p>
      </form>
    </section>
  );
}
