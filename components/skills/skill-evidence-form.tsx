"use client";

import { Paperclip } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { addSkillEvidenceAction } from "@/app/actions/skills";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";
import {
  SKILL_EVIDENCE_KINDS,
  SKILL_EVIDENCE_KIND_LABELS,
} from "@/lib/constants/skills";

export function SkillEvidenceForm({ skillId }: { skillId: string }) {
  const [state, formAction] = useActionState(addSkillEvidenceAction, emptyActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <details className="group mt-2">
      <summary className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-medium text-primary transition-colors hover:text-primary-hover">
        <Paperclip className="size-3" aria-hidden />
        Anexar comprovação
      </summary>

      <form ref={formRef} action={formAction} className="mt-2 space-y-2.5 rounded-[0.625rem] border border-line bg-surface-muted/40 p-3" noValidate>
        <input type="hidden" name="skillId" value={skillId} />

        <Field
          label="Título da comprovação"
          htmlFor={`evidence-title-${skillId}`}
          error={state.fieldErrors?.title}
        >
          <Input
            id={`evidence-title-${skillId}`}
            name="title"
            maxLength={120}
            required
            placeholder="Certificado de Python básico"
          />
        </Field>

        <div className="grid gap-2.5 sm:grid-cols-[1fr_180px]">
          <Field label="Link" htmlFor={`evidence-url-${skillId}`} error={state.fieldErrors?.url}>
            <Input
              id={`evidence-url-${skillId}`}
              name="url"
              type="url"
              inputMode="url"
              maxLength={500}
              required
              placeholder="https://…"
            />
          </Field>

          <Field label="Tipo" htmlFor={`evidence-kind-${skillId}`} error={state.fieldErrors?.kind}>
            <Select id={`evidence-kind-${skillId}`} name="kind" defaultValue="CERTIFICATE">
              {SKILL_EVIDENCE_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {SKILL_EVIDENCE_KIND_LABELS[kind]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {state.message ? (
          <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
        ) : null}

        <SubmitButton size="sm" variant="secondary" pendingLabel="Anexando…">
          Anexar comprovação
        </SubmitButton>

        <p className="text-[11px] leading-relaxed text-ink-faint">
          Por enquanto aceitamos links públicos. Upload de arquivo entra em uma etapa posterior, com
          armazenamento privado.
        </p>
      </form>
    </details>
  );
}
