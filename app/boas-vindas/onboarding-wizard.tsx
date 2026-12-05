"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";

import { completeOnboardingAction } from "@/app/actions/profile";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { TagPicker } from "@/components/ui/tag-picker";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { emptyActionState } from "@/lib/actions/shared";
import {
  EDUCATION_LEVELS,
  EDUCATION_LEVEL_LABELS,
  GOALS,
  KNOWLEDGE_AREAS,
} from "@/lib/constants/domain";
import { cn } from "@/lib/utils";

export type OnboardingDefaults = {
  displayName: string;
  educationLevel: string;
  institution: string;
  course: string;
  graduationYear: string;
  headline: string;
  bio: string;
  interests: string[];
  goals: string[];
};

const steps = [
  { title: "Seu contexto", hint: "Onde você está hoje" },
  { title: "Interesses", hint: "O que você quer explorar" },
  { title: "Apresentação", hint: "Como você se apresenta" },
];

export function OnboardingWizard({ defaultValues }: { defaultValues: OnboardingDefaults }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(defaultValues.displayName);
  const [interests, setInterests] = useState<string[]>(defaultValues.interests);
  const [goals, setGoals] = useState<string[]>(defaultValues.goals);
  const [state, formAction] = useActionState(completeOnboardingAction, emptyActionState);

  useEffect(() => {
    if (state.ok) {
      router.replace("/inicio");
      router.refresh();
    }
  }, [state.ok, router]);

  function next() {
    if (step === 0 && displayName.trim().length < 2) {
      setStepError("Informe seu nome para continuar.");
      return;
    }
    setStepError(null);
    setStep((current) => Math.min(steps.length - 1, current + 1));
  }

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-line bg-surface-muted/40 px-5 py-4 sm:px-6">
        <ol className="flex items-center gap-2 sm:gap-4">
          {steps.map((item, index) => {
            const active = index === step;
            const done = index < step;
            return (
              <li key={item.title} className="flex flex-1 items-center gap-2 sm:gap-3">
                <span
                  className={cn(
                    "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                    active
                      ? "bg-primary text-on-primary"
                      : done
                        ? "bg-primary-soft text-primary"
                        : "bg-surface-strong text-ink-faint",
                  )}
                  aria-hidden
                >
                  {done ? <Check className="size-3.5" /> : index + 1}
                </span>
                <div className="min-w-0">
                  <p
                    className={cn(
                      "truncate text-[12.5px]",
                      active ? "font-medium text-ink" : "text-ink-faint",
                    )}
                  >
                    {item.title}
                  </p>
                  <p className="hidden truncate text-[10.5px] text-ink-faint sm:block">{item.hint}</p>
                </div>
                {index < steps.length - 1 ? (
                  <span aria-hidden className="hidden h-px flex-1 bg-line sm:block" />
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

      <form action={formAction} noValidate>
        <div className="space-y-5 p-5 sm:p-6">
          {state.message && !state.ok ? <Alert variant="danger">{state.message}</Alert> : null}
          {stepError ? <Alert variant="warning">{stepError}</Alert> : null}

          <section hidden={step !== 0} className="space-y-5">
            <Field label="Nome de exibição" htmlFor="displayName" error={state.fieldErrors?.displayName}>
              <Input
                id="displayName"
                name="displayName"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                autoComplete="name"
                required
                aria-invalid={Boolean(state.fieldErrors?.displayName)}
              />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Etapa de ensino" htmlFor="educationLevel" optional error={state.fieldErrors?.educationLevel}>
                <Select
                  id="educationLevel"
                  name="educationLevel"
                  defaultValue={defaultValues.educationLevel}
                >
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
                  placeholder="2028"
                  defaultValue={defaultValues.graduationYear}
                  maxLength={4}
                />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Instituição" htmlFor="institution" optional error={state.fieldErrors?.institution}>
                <Input
                  id="institution"
                  name="institution"
                  defaultValue={defaultValues.institution}
                  placeholder="Escola, faculdade ou curso"
                />
              </Field>
              <Field label="Curso" htmlFor="course" optional error={state.fieldErrors?.course}>
                <Input
                  id="course"
                  name="course"
                  defaultValue={defaultValues.course}
                  placeholder="Ex.: Ensino médio, Engenharia"
                />
              </Field>
            </div>
          </section>

          <section hidden={step !== 1} className="space-y-6">
            <div>
              <p className="text-[13px] font-medium text-ink">Áreas de conhecimento</p>
              <p id="interests-hint" className="mt-1 mb-3 text-[12.5px] text-ink-faint">
                Use isso para receber recomendações de projetos, comunidades e oportunidades.
              </p>
              <TagPicker
                name="interests"
                options={KNOWLEDGE_AREAS}
                selected={interests}
                onChange={setInterests}
                max={8}
                describedBy="interests-hint"
              />
            </div>

            <div>
              <p className="text-[13px] font-medium text-ink">Objetivos agora</p>
              <p id="goals-hint" className="mt-1 mb-3 text-[12.5px] text-ink-faint">
                Escolha até 5. Você pode mudar sempre que quiser.
              </p>
              <TagPicker
                name="goals"
                options={GOALS}
                selected={goals}
                onChange={setGoals}
                max={5}
                describedBy="goals-hint"
              />
            </div>
          </section>

          <section hidden={step !== 2} className="space-y-5">
            <Field
              label="Apresentação curta"
              htmlFor="headline"
              optional
              error={state.fieldErrors?.headline}
              hint="Uma linha sobre você. Ex.: Estudante do 2º ano interessada em pesquisa e dados."
            >
              <Input id="headline" name="headline" maxLength={120} defaultValue={defaultValues.headline} />
            </Field>

            <Field
              label="Bio"
              htmlFor="bio"
              optional
              error={state.fieldErrors?.bio}
              hint="Conte o que você está aprendendo e construindo. Evite dados pessoais sensíveis."
            >
              <Textarea id="bio" name="bio" rows={4} maxLength={1000} defaultValue={defaultValues.bio} />
            </Field>

            <Alert variant="info" title="Visibilidade inicial">
              Seu perfil fica visível apenas para membros autenticados. Localização começa privada e
              cada campo pode ser ajustado em Configurações → Privacidade.
            </Alert>
          </section>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4 sm:px-6">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setStep((current) => Math.max(0, current - 1))}
            disabled={step === 0}
          >
            <ArrowLeft className="size-4" aria-hidden />
            Voltar
          </Button>

          {step < steps.length - 1 ? (
            <Button type="button" size="sm" onClick={next}>
              Continuar
              <ArrowRight className="size-4" aria-hidden />
            </Button>
          ) : (
            <SubmitButton size="sm" pendingLabel="Salvando…">
              Ir para o painel
              <ArrowRight className="size-4" aria-hidden />
            </SubmitButton>
          )}
        </div>
      </form>
    </Card>
  );
}
