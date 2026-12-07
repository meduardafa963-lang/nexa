import Link from "next/link";
import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { formatPriceCents } from "@/lib/plans";
import { listPlansForAccountType } from "@/lib/plans-catalog";
import { SimulatedCheckout } from "@/components/billing/simulated-checkout";

export const metadata: Metadata = { title: "Checkout simulado" };

type SearchParams = { plan?: string };

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const user = await requireUser();
  const { plan: planKey } = await searchParams;

  const eligible = await listPlansForAccountType(user.accountType);

  const selected = planKey
    ? eligible.find((plan) => plan.key === planKey) ?? null
    : null;

  if (!selected) {
    return (
      <div className="max-w-3xl">
        <PageHeader
          eyebrow="Pagamento simulado"
          title="Escolha um plano"
          description="Nenhum valor é cobrado. Selecione um plano para simular a assinatura."
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {eligible.map((plan) => (
            <Card key={plan.key}>
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <CardDescription>
                  {plan.priceOnRequest
                    ? "Sob consulta"
                    : plan.priceCents === 0
                      ? "Gratuito"
                      : `${formatPriceCents(plan.priceCents, plan.currency)}/${plan.period === "MONTHLY" ? "mês" : plan.period.toLowerCase()}`}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link
                  href={`/premium/checkout?plan=${encodeURIComponent(plan.key)}`}
                  className="inline-flex items-center rounded-md border border-line px-3 py-1.5 text-[13px] text-ink hover:bg-surface-muted"
                >
                  Simular assinatura
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const priceLabel =
    selected.priceOnRequest
      ? "sob consulta"
      : selected.priceCents === 0
        ? "gratuito"
        : `${formatPriceCents(selected.priceCents, selected.currency)}/mês`;

  return (
    <div className="max-w-2xl">
      <PageHeader
        eyebrow="Pagamento simulado"
        title={`Assinar ${selected.name}`}
        description="Ambiente fictício de demonstração. Nenhuma cobrança real é realizada."
      />
      <SimulatedCheckout
        planKey={selected.key}
        planName={selected.name}
        priceLabel={priceLabel}
      />
    </div>
  );
}
