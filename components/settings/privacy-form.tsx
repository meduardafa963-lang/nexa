"use client";

import { useActionState } from "react";

import { updatePrivacyAction } from "@/app/actions/profile";
import { Alert } from "@/components/ui/alert";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";
import {
  VISIBILITY_DESCRIPTIONS,
  VISIBILITY_LABELS,
  VISIBILITY_LEVELS,
} from "@/lib/constants/domain";
import type { ProfileData } from "@/lib/profile";

const fields: { key: keyof ProfileData["privacy"]; label: string; description: string }[] = [
  { key: "profile", label: "Perfil", description: "Seu nome, apresentação e histórico acadêmico." },
  { key: "bio", label: "Bio", description: "O texto de apresentação do seu perfil." },
  { key: "institution", label: "Instituição e curso", description: "Onde você estuda hoje." },
  { key: "city", label: "Cidade e estado", description: "Sua localização. Começa privada." },
  { key: "interests", label: "Interesses", description: "Áreas de conhecimento selecionadas." },
  {
    key: "skills",
    label: "Competências",
    description: "Competências, níveis e comprovações do passaporte.",
  },
  {
    key: "portfolio",
    label: "Portfólio",
    description: "Cursos, certificados e conquistas do seu portfólio.",
  },
  {
    key: "projects",
    label: "Projetos concluídos",
    description: "Projetos colaborativos em que você participou e que foram concluídos.",
  },
];

export function PrivacyForm({ privacy }: { privacy: ProfileData["privacy"] }) {
  const [state, formAction] = useActionState(updatePrivacyAction, emptyActionState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.ok && state.message ? <Alert variant="success">{state.message}</Alert> : null}
      {state.message && !state.ok ? <Alert variant="danger">{state.message}</Alert> : null}

      <div className="divide-y divide-line">
        {fields.map((field) => (
          <div key={field.key} className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-ink">{field.label}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-ink-faint">
                {field.description}
              </p>
            </div>
            <div className="sm:w-56">
              <Select
                name={`privacy.${field.key}`}
                defaultValue={privacy[field.key]}
                aria-label={`Visibilidade de ${field.label}`}
              >
                {VISIBILITY_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {VISIBILITY_LABELS[level]}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        ))}
      </div>

      <p className="text-[11.5px] leading-relaxed text-ink-faint">
        {VISIBILITY_DESCRIPTIONS.MEMBERS} O modo público vale apenas para informações que você
        escolher — nunca para data de nascimento ou e-mail.
      </p>

      <div className="flex justify-end">
        <SubmitButton size="sm" pendingLabel="Salvando…">
          Salvar privacidade
        </SubmitButton>
      </div>
    </form>
  );
}
