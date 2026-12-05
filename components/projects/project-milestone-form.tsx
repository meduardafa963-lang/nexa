"use client";

import { Flag } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { addProjectMilestoneAction } from "@/app/actions/projects";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";

export function ProjectMilestoneForm({ projectId }: { projectId: string }) {
  const [state, formAction] = useActionState(addProjectMilestoneAction, emptyActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-2.5" noValidate>
      <input type="hidden" name="projectId" value={projectId} />

      <Field label="Novo marco" htmlFor="milestone-title" error={state.fieldErrors?.title}>
        <Input
          id="milestone-title"
          name="title"
          maxLength={140}
          required
          placeholder="Primeira versão do mapa publicada"
        />
      </Field>

      <Field
        label="Descrição"
        htmlFor="milestone-description"
        optional
        error={state.fieldErrors?.description}
      >
        <Textarea
          id="milestone-description"
          name="description"
          rows={2}
          maxLength={500}
          placeholder="O que precisa estar pronto para considerar este marco alcançado."
        />
      </Field>

      <Field label="Prazo" htmlFor="milestone-due-at" optional error={state.fieldErrors?.dueAt}>
        <Input id="milestone-due-at" name="dueAt" type="date" />
      </Field>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <SubmitButton size="sm" variant="secondary" pendingLabel="Adicionando…" className="w-full">
        <Flag className="size-3.5" aria-hidden />
        Adicionar marco
      </SubmitButton>
    </form>
  );
}
