"use client";

import { useActionState, useState } from "react";

import { updateProfileAction } from "@/app/actions/profile";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { TagPicker } from "@/components/ui/tag-picker";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import {
  EDUCATION_LEVELS,
  EDUCATION_LEVEL_LABELS,
  GOALS,
  KNOWLEDGE_AREAS,
} from "@/lib/constants/domain";
import type { ProfileData } from "@/lib/profile";

export function ProfileForm({
  displayName,
  profile,
}: {
  displayName: string;
  profile: ProfileData;
}) {
  const [state, formAction] = useActionState(updateProfileAction, emptyActionState);
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [goals, setGoals] = useState<string[]>(profile.goals);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.ok && state.message ? <Alert variant="success">{state.message}</Alert> : null}
      {state.message && !state.ok ? <Alert variant="danger">{state.message}</Alert> : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Nome de exibição" htmlFor="displayName" error={state.fieldErrors?.displayName}>
          <Input
            id="displayName"
            name="displayName"
            defaultValue={displayName}
            autoComplete="name"
            required
            aria-invalid={Boolean(state.fieldErrors?.displayName)}
          />
        </Field>

        <Field
          label="Apresentação curta"
          htmlFor="headline"
          optional
          error={state.fieldErrors?.headline}
        >
          <Input
            id="headline"
            name="headline"
            maxLength={120}
            defaultValue={profile.headline ?? ""}
            placeholder="Estudante interessada em pesquisa e dados"
          />
        </Field>
      </div>

      <Field label="Bio" htmlFor="bio" optional error={state.fieldErrors?.bio}>
        <Textarea
          id="bio"
          name="bio"
          rows={4}
          maxLength={1000}
          defaultValue={profile.bio ?? ""}
          placeholder="O que você está aprendendo, construindo e buscando."
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Etapa de ensino" htmlFor="educationLevel" optional error={state.fieldErrors?.educationLevel}>
          <Select id="educationLevel" name="educationLevel" defaultValue={profile.educationLevel ?? ""}>
            <option value="">Selecionar</option>
            {EDUCATION_LEVELS.map((level) => (
              <option key={level} value={level}>
                {EDUCATION_LEVEL_LABELS[level]}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Ano de conclusão previsto"
          htmlFor="graduationYear"
          optional
          error={state.fieldErrors?.graduationYear}
        >
          <Input
            id="graduationYear"
            name="graduationYear"
            inputMode="numeric"
            maxLength={4}
            defaultValue={profile.graduationYear ?? ""}
          />
        </Field>

        <Field label="Instituição" htmlFor="institution" optional error={state.fieldErrors?.institution}>
          <Input id="institution" name="institution" defaultValue={profile.institution ?? ""} />
        </Field>

        <Field label="Curso" htmlFor="course" optional error={state.fieldErrors?.course}>
          <Input id="course" name="course" defaultValue={profile.course ?? ""} />
        </Field>

        <Field label="Cidade" htmlFor="city" optional error={state.fieldErrors?.city}>
          <Input id="city" name="city" defaultValue={profile.city ?? ""} />
        </Field>

        <Field label="Estado" htmlFor="state" optional error={state.fieldErrors?.state}>
          <Input id="state" name="state" maxLength={40} defaultValue={profile.state ?? ""} />
        </Field>
      </div>

      <div className="space-y-2 border-t border-line pt-5">
        <p className="text-[13px] font-medium text-ink">Áreas de conhecimento</p>
        <TagPicker
          name="interests"
          options={KNOWLEDGE_AREAS}
          selected={interests}
          onChange={setInterests}
          max={8}
        />
      </div>

      <div className="space-y-2">
        <p className="text-[13px] font-medium text-ink">Objetivos</p>
        <TagPicker name="goals" options={GOALS} selected={goals} onChange={setGoals} max={5} />
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line pt-5">
        <p className="text-[11.5px] text-ink-faint">
          A visibilidade de cada informação é ajustada em Configurações.
        </p>
        <SubmitButton pendingLabel="Salvando…">Salvar perfil</SubmitButton>
      </div>
    </form>
  );
}
