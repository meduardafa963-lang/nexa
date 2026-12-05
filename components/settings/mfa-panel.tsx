import { beginMfaEnrollmentAction } from "@/app/actions/mfa";
import { MfaDisableForm } from "@/components/settings/mfa-disable-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export function MfaPanel({
  enrolled,
  required,
  enabledAt,
}: {
  enrolled: boolean;
  required: boolean;
  enabledAt: Date | null;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-[13.5px] font-semibold text-ink">Verificação em duas etapas</h3>
        <Badge variant={enrolled ? "success" : required ? "warning" : "neutral"}>
          {enrolled ? "Ativa" : required ? "Obrigatória, ainda não ativada" : "Desativada"}
        </Badge>
      </div>

      <p className="text-[12.5px] leading-relaxed text-ink-soft">
        {enrolled
          ? `Um código do app autenticador é pedido a cada entrada. Ativa desde ${formatDate(
              enabledAt ?? new Date(),
            )}.`
          : "Além da senha, um código de 6 dígitos gerado no seu celular será pedido a cada entrada."}
      </p>

      {enrolled ? (
        required ? (
          <p className="text-[11.5px] leading-relaxed text-ink-faint">
            Contas administrativas e institucionais precisam manter a verificação ativa. Para trocar
            de aparelho, guarde seus códigos de recuperação.
          </p>
        ) : (
          <MfaDisableForm />
        )
      ) : (
        <form action={beginMfaEnrollmentAction}>
          <Button type="submit" variant={required ? "primary" : "secondary"} size="sm">
            Ativar verificação em duas etapas
          </Button>
        </form>
      )}
    </div>
  );
}
