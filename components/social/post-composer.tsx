"use client";

import { PenLine } from "lucide-react";
import { useActionState, useEffect, useState } from "react";

import { createPostAction } from "@/app/actions/social";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import { KNOWLEDGE_AREAS } from "@/lib/constants/domain";
import {
  POST_KINDS,
  POST_KIND_HINTS,
  POST_KIND_LABELS,
  POST_VISIBILITIES,
  POST_VISIBILITY_LABELS,
  type PostKind,
} from "@/lib/constants/social";

export function PostComposer({
  communityId,
  communityName,
}: {
  communityId?: string;
  communityName?: string;
}) {
  const [state, formAction] = useActionState(createPostAction, emptyActionState);
  const [kind, setKind] = useState<PostKind>("POST");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  useEffect(() => {
    if (state.ok) {
      setTitle("");
      setBody("");
    }
  }, [state]);

  return (
    <section className="rounded-card border border-line bg-surface p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
          <PenLine className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-[14px] font-semibold text-ink">
            {communityName ? `Publicar em ${communityName}` : "Compartilhar na NEXA"}
          </h2>
          <p className="text-[11.5px] text-ink-faint">{POST_KIND_HINTS[kind]}</p>
        </div>
      </div>

      <form action={formAction} className="space-y-3" noValidate>
        {communityId ? <input type="hidden" name="communityId" value={communityId} /> : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tipo" htmlFor="post-kind">
            <Select
              id="post-kind"
              name="kind"
              value={kind}
              onChange={(event) => setKind(event.target.value as PostKind)}
            >
              {POST_KINDS.map((option) => (
                <option key={option} value={option}>
                  {POST_KIND_LABELS[option]}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Área do conhecimento" htmlFor="post-area" optional>
            <Select id="post-area" name="area" defaultValue="">
              <option value="">Sem área específica</option>
              {KNOWLEDGE_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Título" htmlFor="post-title" optional error={state.fieldErrors?.title}>
          <Input
            id="post-title"
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={120}
            placeholder="Um título curto, se fizer sentido"
          />
        </Field>

        <Field label="Conteúdo" htmlFor="post-body" error={state.fieldErrors?.body}>
          <Textarea
            id="post-body"
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            maxLength={2000}
            placeholder={
              kind === "QUESTION"
                ? "Descreva sua dúvida com o contexto necessário…"
                : "Escreva algo verdadeiro e útil para a comunidade…"
            }
            required
          />
          <p className="text-right text-[11px] text-ink-faint">{body.length}/2000</p>
        </Field>

        {communityId ? (
          <p className="text-[11.5px] text-ink-faint">
            Publicações em comunidades são visíveis apenas para membros.
          </p>
        ) : (
          <Field label="Quem pode ver" htmlFor="post-visibility">
            <Select id="post-visibility" name="visibility" defaultValue="MEMBERS">
              {POST_VISIBILITIES.map((option) => (
                <option key={option} value={option}>
                  {POST_VISIBILITY_LABELS[option]}
                </option>
              ))}
            </Select>
          </Field>
        )}

        {state.message ? (
          <Alert variant={state.ok ? "success" : "danger"}>{state.message}</Alert>
        ) : null}

        <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
          <p className="max-w-xs text-[11px] leading-relaxed text-ink-faint">
            Respeite as regras da comunidade. Denúncias são analisadas pela moderação.
          </p>
          <SubmitButton size="sm" pendingLabel="Publicando…">
            Publicar
          </SubmitButton>
        </div>
      </form>
    </section>
  );
}
