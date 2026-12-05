import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type AlertVariant = "info" | "success" | "warning" | "danger";

const config: Record<
  AlertVariant,
  { icon: typeof Info; className: string; role: "status" | "alert" }
> = {
  info: { icon: Info, className: "text-info", role: "status" },
  success: { icon: CheckCircle2, className: "text-success", role: "status" },
  warning: { icon: AlertTriangle, className: "text-warning", role: "status" },
  danger: { icon: ShieldAlert, className: "text-danger", role: "alert" },
};

export function Alert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const { icon: Icon, className: tone, role } = config[variant];
  return (
    <div
      role={role}
      className={cn(
        "flex gap-3 rounded-xl border border-line bg-surface-muted/70 p-3.5",
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", tone)} aria-hidden />
      <div className="space-y-1 text-[13px] leading-relaxed text-ink-soft">
        {title ? <p className="font-medium text-ink">{title}</p> : null}
        {children}
      </div>
    </div>
  );
}
