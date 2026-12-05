"use client";

import { useActionState } from "react";

import { updateNotificationPreferencesAction } from "@/app/actions/notifications";
import { Alert } from "@/components/ui/alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { emptyActionState } from "@/lib/actions/shared";

const rows = [
  { key: "likes", label: "Curtidas", description: "Quando alguém curte uma publicação sua." },
  { key: "comments", label: "Comentários", description: "Quando alguém comenta no que você publicou." },
  { key: "follows", label: "Novos seguidores", description: "Quando alguém passa a seguir você." },
  {
    key: "communities",
    label: "Comunidades",
    description: "Novas pessoas nas comunidades que você administra.",
  },
] as const;

export function NotificationForm({
  preferences,
}: {
  preferences: { likes: boolean; comments: boolean; follows: boolean; communities: boolean };
}) {
  const [state, formAction] = useActionState(
    updateNotificationPreferencesAction,
    emptyActionState,
  );

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.ok && state.message ? <Alert variant="success">{state.message}</Alert> : null}
      {state.message && !state.ok ? <Alert variant="danger">{state.message}</Alert> : null}

      <div className="divide-y divide-line">
        {rows.map((row) => (
          <label
            key={row.key}
            className="flex cursor-pointer items-start justify-between gap-4 py-3 first:pt-0"
          >
            <span>
              <span className="block text-[13px] font-medium text-ink">{row.label}</span>
              <span className="mt-0.5 block text-[12px] leading-relaxed text-ink-faint">
                {row.description}
              </span>
            </span>
            <input
              type="checkbox"
              name={row.key}
              defaultChecked={preferences[row.key]}
              className="mt-1 size-4 shrink-0 accent-[var(--color-primary)]"
            />
          </label>
        ))}
      </div>

      <p className="text-[11.5px] leading-relaxed text-ink-faint">
        Avisos de moderação sobre seus conteúdos não podem ser desativados.
      </p>

      <div className="flex justify-end">
        <SubmitButton size="sm" pendingLabel="Salvando…">
          Salvar preferências
        </SubmitButton>
      </div>
    </form>
  );
}
