"use client";

import { ListPlus } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { addProjectTaskAction } from "@/app/actions/projects";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";

export function ProjectTaskForm({ projectId }: { projectId: string }) {
  const [state, formAction] = useActionState(addProjectTaskAction, emptyActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-2.5" noValidate>
      <input type="hidden" name="projectId" value={projectId} />

      <Field label="Nova tarefa" htmlFor="task-title" error={state.fieldErrors?.title}>
        <Input
          id="task-title"
          name="title"
          maxLength={140}
          required
          placeholder="Levantar bases de dados públicas"
        />
      </Field>

      <Field label="Prazo" htmlFor="task-due-at" optional error={state.fieldErrors?.dueAt}>
        <Input id="task-due-at" name="dueAt" type="date" />
      </Field>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <SubmitButton size="sm" variant="secondary" pendingLabel="Adicionando…" className="w-full">
        <ListPlus className="size-3.5" aria-hidden />
        Adicionar tarefa
      </SubmitButton>
    </form>
  );
}
