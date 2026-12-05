"use client";

import { CalendarPlus } from "lucide-react";
import { useActionState, useEffect, useState } from "react";

import { createCalendarEventAction } from "@/app/actions/calendar";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import { CALENDAR_KINDS, CALENDAR_KIND_LABELS } from "@/lib/constants/calendar";

export function CalendarEventForm() {
  const [state, formAction] = useActionState(createCalendarEventAction, emptyActionState);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (state.ok) {
      setTitle("");
      setNotes("");
    }
  }, [state]);

  return (
    <section className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
          <CalendarPlus className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-[14px] font-semibold text-ink">Novo prazo ou evento</h2>
          <p className="text-[11.5px] text-ink-faint">Visível apenas para você.</p>
        </div>
      </div>

      <form action={formAction} className="space-y-3" noValidate>
        <Field label="Título" htmlFor="event-title" error={state.fieldErrors?.title}>
          <Input
            id="event-title"
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            placeholder="Ex.: Entrega do trabalho de cálculo"
            required
          />
        </Field>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tipo" htmlFor="event-kind">
            <Select id="event-kind" name="kind" defaultValue="EVENT">
              {CALENDAR_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {CALENDAR_KIND_LABELS[kind]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Data e horário" htmlFor="event-starts-at" error={state.fieldErrors?.startsAt}>
            <Input id="event-starts-at" name="startsAt" type="datetime-local" required />
          </Field>
        </div>

        <Field label="Observações" htmlFor="event-notes" optional error={state.fieldErrors?.notes}>
          <Textarea
            id="event-notes"
            name="notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={2}
            maxLength={500}
            placeholder="Detalhes, links ou o que precisa ser feito"
          />
        </Field>

        {state.message ? (
          <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
        ) : null}

        <SubmitButton size="sm" pendingLabel="Adicionando…" className="w-full">
          Adicionar ao calendário
        </SubmitButton>
      </form>
    </section>
  );
}
