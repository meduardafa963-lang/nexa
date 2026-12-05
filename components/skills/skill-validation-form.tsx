"use client";

import { Send } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";

import { requestSkillValidationAction } from "@/app/actions/skill-validations";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";

export type ValidationSkillOption = {
  id: string;
  label: string;
  levelLabel: string;
};

export type ValidationTeacherOption = {
  id: string;
  name: string;
  hint: string | null;
};

export function SkillValidationForm({
  skills,
  teachers,
}: {
  skills: ValidationSkillOption[];
  teachers: ValidationTeacherOption[];
}) {
  const [state, formAction] = useActionState(requestSkillValidationAction, emptyActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  if (skills.length === 0) {
    return (
      <p className="text-[12.5px] leading-relaxed text-ink-faint">
        Nenhuma competência disponível para validação agora. Registre uma nova competência ou
        aguarde a resposta dos convites já enviados.
      </p>
    );
  }

  if (teachers.length === 0) {
    return (
      <p className="text-[12.5px] leading-relaxed text-ink-faint">
        Nenhum professor ativo na NEXA no momento. Assim que houver, o convite aparece aqui.
      </p>
    );
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-3" noValidate>
      <Field label="Competência" htmlFor="validation-skill" error={state.fieldErrors?.skillId}>
        <Select id="validation-skill" name="skillId" defaultValue="" required>
          <option value="" disabled>
            Selecione do seu passaporte
          </option>
          {skills.map((skill) => (
            <option key={skill.id} value={skill.id}>
              {skill.label} — {skill.levelLabel}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Professor" htmlFor="validation-teacher" error={state.fieldErrors?.teacherId}>
        <Select id="validation-teacher" name="teacherId" defaultValue="" required>
          <option value="" disabled>
            Selecione um professor
          </option>
          {teachers.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>
              {teacher.name}
              {teacher.hint ? ` — ${teacher.hint}` : ""}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Mensagem"
        htmlFor="validation-message"
        optional
        error={state.fieldErrors?.message}
      >
        <Textarea
          id="validation-message"
          name="message"
          rows={3}
          maxLength={300}
          placeholder="Onde o professor pode ver essa competência? Curso, projeto, atividade…"
        />
      </Field>

      {state.message ? (
        <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
      ) : null}

      <SubmitButton size="sm" pendingLabel="Enviando…" className="w-full">
        <Send className="size-3.5" aria-hidden />
        Convidar professor
      </SubmitButton>

      <p className="text-[11px] leading-relaxed text-ink-faint">
        A competência só passa a “Validada” depois que o professor aceitar. O nome de quem
        validou fica registrado no perfil.
      </p>
    </form>
  );
}
