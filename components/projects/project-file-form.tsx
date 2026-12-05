"use client";

import { Upload } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { uploadProjectFileAction } from "@/app/actions/projects";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";
import { controlClass } from "@/components/ui/field";
import {
  PROJECT_FILE_ACCEPT,
  PROJECT_FILE_MAX_BYTES,
  PROJECT_FILE_MAX_PER_PROJECT,
} from "@/lib/constants/projects";

export function ProjectFileForm({ projectId }: { projectId: string }) {
  const [state, formAction] = useActionState(uploadProjectFileAction, emptyActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-2.5" noValidate>
      <input type="hidden" name="projectId" value={projectId} />

      <Field
        label="Arquivo"
        htmlFor="project-file"
        hint={`Até ${PROJECT_FILE_MAX_BYTES / (1024 * 1024)} MB. Limite de ${PROJECT_FILE_MAX_PER_PROJECT} arquivos por projeto.`}
        error={state.fieldErrors?.file}
      >
        <input
          id="project-file"
          name="file"
          type="file"
          accept={PROJECT_FILE_ACCEPT}
          required
          className={`${controlClass} cursor-pointer py-2 text-[12.5px] file:mr-3 file:rounded-full file:border-0 file:bg-surface-muted file:px-3 file:py-1.5 file:text-[12px] file:font-medium file:text-ink`}
        />
      </Field>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <SubmitButton size="sm" variant="secondary" pendingLabel="Enviando…" className="w-full">
        <Upload className="size-3.5" aria-hidden />
        Enviar arquivo
      </SubmitButton>

      <p className="text-[11px] leading-relaxed text-ink-faint">
        Os arquivos ficam privados: apenas participantes do projeto podem listar e baixar. O
        conteúdo não passa por verificação de malware.
      </p>
    </form>
  );
}
