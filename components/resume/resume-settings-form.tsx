"use client";

import { FileText } from "lucide-react";
import { useActionState } from "react";

import { updateResumeAction } from "@/app/actions/resume";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import {
  RESUME_OBJECTIVE_MAX,
  RESUME_SECTION_OPTIONS,
  type ResumeSettings,
} from "@/lib/constants/resume";

export function ResumeSettingsForm({
  settings,
  objective,
}: {
  settings: ResumeSettings;
  objective: string | null;
}) {
  const [state, formAction] = useActionState(updateResumeAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <Field
        label="Objetivo"
        htmlFor="resume-objective"
        optional
        hint="Se ficar em branco, usamos a bio do seu perfil."
        error={state.fieldErrors?.objective}
      >
        <Textarea
          id="resume-objective"
          name="objective"
          rows={4}
          maxLength={RESUME_OBJECTIVE_MAX}
          defaultValue={objective ?? ""}
          placeholder="Estudante de ensino médio buscando a primeira experiência em análise de dados."
        />
      </Field>

      <fieldset className="space-y-2.5">
        <legend className="text-[13px] font-medium text-ink">Seções do documento</legend>
        {RESUME_SECTION_OPTIONS.map((option) => (
          <label
            key={option.key}
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line px-3 py-2.5 transition-colors hover:bg-surface-muted/60"
          >
            <input
              type="checkbox"
              name={option.key}
              defaultChecked={settings[option.key]}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span className="min-w-0">
              <span className="block text-[12.5px] font-medium text-ink">{option.label}</span>
              <span className="mt-0.5 block text-[11.5px] leading-relaxed text-ink-faint">
                {option.description}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <SubmitButton size="sm" pendingLabel="Salvando…" className="w-full">
        <FileText className="size-3.5" aria-hidden />
        Salvar currículo
      </SubmitButton>

      <p className="text-[11px] leading-relaxed text-ink-faint">
        O PDF é montado no servidor a partir dos seus registros. Nenhuma experiência é inventada:
        seções sem dados são omitidas.
      </p>
    </form>
  );
}
