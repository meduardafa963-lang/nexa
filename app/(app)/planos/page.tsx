import { Coins } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { formatPriceCents } from "@/lib/plans";
import { listPlans, parsePlanFeatures } from "@/lib/plans-catalog";
import { ACCOUNT_TYPE_LABELS } from "@/lib/constants/domain";
import type { AccountType } from "@/lib/constants/domain";

export const metadata: Metadata = { title: "Planos" };

const SEGMENTS: AccountType[] = ["STUDENT", "TEACHER", "COMPANY", "UNIVERSITY"];

export default async function PlansPage() {
  await requireUser();
  const plans = await listPlans();

  const grouped = SEGMENTS.map((type) => ({
    type,
    label: ACCOUNT_TYPE_LABELS[type],
    plans: plans.filter((plan) => {
      try {
        const types = JSON.parse(plan.accountTypes) as string[];
        return Array.isArray(types) && types.includes(type);
      } catch {
        return false;
      }
    }),
  })).filter((group) => group.plans.length > 0);

  return (
    <div className="max-w-5xl">
      <PageHeader
        eyebrow="Planos"
        title="Planos e valores"
        description="Valores provisórios para desenvolvimento. Nenhuma cobrança é realizada nesta versão."
      />

      <div className="space-y-8">
        {grouped.length === 0 ? (
          <EmptyState
            icon={Coins}
            title="Nenhum plano cadastrado"
            description="Os planos são carregados do banco de dados. Execute o seed para populá-los."
          />
        ) : (
          grouped.map((group) => (
            <section key={group.type} className="space-y-3">
              <h2 className="text-[15px] font-semibold text-ink">{group.label}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.plans.map((plan) => {
                  const features = parsePlanFeatures(plan);
                  return (
                    <Card key={plan.key} className="flex flex-col">
                      <CardHeader className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <CardTitle>{plan.name}</CardTitle>
                          {plan.isProvisional ? (
                            <Badge variant="warning">Provisório</Badge>
                          ) : null}
                        </div>
                        <CardDescription>
                          {plan.priceOnRequest
                            ? "Sob consulta"
                            : plan.priceCents === 0
                              ? "Gratuito"
                              : `${formatPriceCents(plan.priceCents, plan.currency)}/${periodLabel(plan.period)}`}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1">
                        <ul className="space-y-1.5 text-[12.5px] leading-relaxed text-ink-soft">
                          {features.map((feature, index) => (
                            <li key={index} className="flex gap-2">
                              <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-line-strong" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                        {plan.priceOnRequest ? (
                          <p className="mt-3 text-[11.5px] text-ink-faint">
                            Condições comerciais negociadas diretamente com a equipe NEXA.
                          </p>
                        ) : null}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))
        )}

        <Card>
          <CardHeader>
            <CardTitle>Como os valores são gerenciados</CardTitle>
            <CardDescription>
              Os planos vivem no banco de dados e podem ser ajustados sem alterar o código.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-[12.5px] leading-relaxed text-ink-soft">
            <p>
              Valores, recursos e limites são armazenados na tabela <code>Plan</code> e podem
              ser editados via Prisma Studio (<code>npm run db:studio</code>) ou SQL. A
              integração com um provedor de pagamentos ainda não está ativa: nenhuma cobrança
              é realizada e as assinaturas permanecem preparadas na tabela{" "}
              <code>Subscription</code>.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function periodLabel(period: string): string {
  switch (period) {
    case "MONTHLY":
      return "mês";
    case "YEARLY":
      return "ano";
    case "ONE_TIME":
      return "pagamento único";
    default:
      return "";
  }
}
