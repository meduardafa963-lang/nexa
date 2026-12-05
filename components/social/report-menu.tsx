"use client";

import { Flag } from "lucide-react";
import { useActionState } from "react";

import { reportAction } from "@/app/actions/social";
import { Select } from "@/components/ui/select";
import { SubmitButton } from "@/components/ui/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { emptyActionState } from "@/lib/actions/shared";
import {
  REPORT_REASONS,
  REPORT_REASON_LABELS,
  type ReportTargetType,
} from "@/lib/constants/social";

/**
 * Report control. A report is a real database row reviewed by moderation; it
 * never pretends to remove content automatically.
 */
export function ReportMenu({
  targetType,
  targetId,
  label = "Denunciar",
}: {
  targetType: ReportTargetType;
  targetId: string;
  label?: string;
}) {
  const [state, formAction] = useActionState(reportAction, emptyActionState);

  return (
    <details className="relative">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] text-ink-faint transition-colors hover:bg-surface-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        <Flag className="size-4" aria-hidden />
        <span>{label}</span>
      </summary>

      <div className="absolute right-0 z-20 mt-2 w-[min(19rem,calc(100vw-3rem))] rounded-card border border-line bg-surface p-4 shadow-xl">
        {state.ok ? (
          <p className="text-[12.5px] leading-relaxed text-success">{state.message}</p>
        ) : (
          <form action={formAction} className="space-y-3">
            <p className="text-[13px] font-semibold text-ink">Denunciar para a moderação</p>
            <input type="hidden" name="targetType" value={targetType} />
            <input type="hidden" name="targetId" value={targetId} />
            <Select name="reason" defaultValue="" aria-label="Motivo da denúncia" required>
              <option value="" disabled>
                Selecione o motivo
              </option>
              {REPORT_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {REPORT_REASON_LABELS[reason]}
                </option>
              ))}
            </Select>
            <Textarea
              name="details"
              rows={3}
              maxLength={500}
              placeholder="Conte o que aconteceu (opcional)"
              aria-label="Detalhes da denúncia"
            />
            {state.message && !state.ok ? (
              <p role="alert" className="text-[12px] text-danger">
                {state.message}
              </p>
            ) : null}
            <SubmitButton size="sm" variant="secondary" pendingLabel="Enviando…" className="w-full">
              Enviar denúncia
            </SubmitButton>
            <p className="text-[11px] leading-relaxed text-ink-faint">
              Denúncias são registradas com autor, motivo e horário. O conteúdo continua visível até
              a análise.
            </p>
          </form>
        )}
      </div>
    </details>
  );
}
