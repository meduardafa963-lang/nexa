import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

/**
 * Explicit "not built yet" surface. Never renders fake content: it states the
 * planned phase and what already works today.
 */
export function PhaseCard({
  icon: Icon,
  phase,
  title,
  description,
  planned,
  available,
}: {
  icon: LucideIcon;
  phase: string;
  title: string;
  description: string;
  planned: string[];
  available?: string;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-line bg-surface-muted/50 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-full bg-surface text-primary ring-1 ring-line">
            <Icon className="size-4" aria-hidden />
          </span>
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          <Badge variant="neutral" className="ml-auto">
            {phase}
          </Badge>
        </div>
      </div>
      <div className="space-y-5 p-5 sm:p-6">
        <p className="text-[13.5px] leading-relaxed text-ink-soft">{description}</p>

        {available ? (
          <div className="rounded-xl border border-line bg-surface-muted/60 p-3.5">
            <p className="text-[11px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
              Já disponível
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink">{available}</p>
          </div>
        ) : null}

        <div>
          <p className="text-[11px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
            Planejado
          </p>
          <ul className="mt-2 space-y-1.5">
            {planned.map((item) => (
              <li key={item} className="flex gap-2 text-[13px] leading-relaxed text-ink-soft">
                <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-line-strong" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
