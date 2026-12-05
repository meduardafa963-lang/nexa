"use client";

import { BadgePlus } from "lucide-react";
import { useActionState, useEffect, useState } from "react";

import { addUserSkillAction } from "@/app/actions/skills";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import { KNOWLEDGE_AREAS } from "@/lib/constants/domain";
import { SKILL_CATALOG, SKILL_LEVELS, SKILL_LEVEL_LABELS } from "@/lib/constants/skills";

export function SkillForm() {
  const [state, formAction] = useActionState(addUserSkillAction, emptyActionState);
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (state.ok) setDescription("");
  }, [state]);

  return (
    <section className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
          <BadgePlus className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-[14px] font-semibold text-ink">Registrar competência</h2>
          <p className="text-[11.5px] text-ink-faint">
            Por enquanto, toda competência é autodeclarada.
          </p>
        </div>
      </div>

      <form action={formAction} className="space-y-3" noValidate>
        <Field label="Competência" htmlFor="skill-key" error={state.fieldErrors?.skillKey}>
          <Select id="skill-key" name="skillKey" defaultValue="" required>
            <option value="" disabled>
              Selecione uma competência
            </option>
            {KNOWLEDGE_AREAS.map((area) => {
              const skills = SKILL_CATALOG.filter((skill) => skill.area === area);
              if (skills.length === 0) return null;
              return (
                <optgroup key={area} label={area}>
                  {skills.map((skill) => (
                    <option key={skill.key} value={skill.key}>
                      {skill.label}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </Select>
        </Field>

        <Field label="Nível" htmlFor="skill-level" error={state.fieldErrors?.level}>
          <Select id="skill-level" name="level" defaultValue="BEGINNER">
            {SKILL_LEVELS.map((level) => (
              <option key={level} value={level}>
                {SKILL_LEVEL_LABELS[level]}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Como você desenvolveu"
          htmlFor="skill-description"
          optional
          error={state.fieldErrors?.description}
        >
          <Textarea
            id="skill-description"
            name="description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            maxLength={300}
            placeholder="Curso, projeto ou prática que sustenta esse nível"
          />
        </Field>

        {state.message ? (
          <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
        ) : null}

        <SubmitButton size="sm" pendingLabel="Salvando…" className="w-full">
          Adicionar competência
        </SubmitButton>
      </form>
    </section>
  );
}
