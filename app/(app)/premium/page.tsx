import { Coins, ShieldCheck, Sparkles } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { isPremium } from "@/lib/plans";
import { formatPriceCents } from "@/lib/plans";
import { listPlans, parsePlanFeatures } from "@/lib/plans-catalog";
import { prisma } from "@/lib/db";
import { cancelSubscriptionFormAction } from "@/app/actions/billing";

export const metadata: Metadata = { title: "NEXA Premium" };

const principles = [
  "Segurança, privacidade e aprendizagem essencial nunca ficam atrás de pagamento.",
  "Dados pessoais não são vendidos, em nenhum plano.",
  "O plano gratuito continua útil: perfil, desenvolvimento, comunidades e oportunidades.",
  "Recursos Premium serão adicionais — não versões mutiladas do que já existe.",
];

export default async function PremiumPage() {
  const user = await requireUser();
  const premium = isPremium(user.plan);
  const studentPlans = (await listPlans()).filter((plan) => {
    try {
      const types = JSON.parse(plan.accountTypes) as string[];
      return Array.isArray(types) && types.includes("STUDENT");
    } catch {
      return false;
    }
  });

  const activeSubscription = await prisma.subscription.findFirst({
    where: { userId: user.id, status: "ACTIVE" },
    include: { plan: true },
    orderBy: { startedAt: "desc" },
  });

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="Assinatura"
        title="NEXA Premium"
        description="Recursos adicionais e limites ampliados. Valores provisórios, sem cobrança nesta versão."
        actions={
          <Badge variant={premium ? "success" : "neutral"}>
            {premium ? "Plano Premium" : "Plano gratuito"}
          </Badge>
        }
      />

      <div className="space-y-5">
        <Alert variant="warning" title="Modelo comercial em definição">
          Os valores são provisórios e não há cobrança real. A assinatura pode ser simulada
          pelo checkout fictício para testar os limites Premium.
        </Alert>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <div>
              <CardTitle>Seu plano hoje</CardTitle>
              <CardDescription>
                {premium
                  ? "Sua conta está no plano Premium: limites ampliados de uso da NEXA AI."
                  : "Sua conta está no plano gratuito. Os limites atuais valem para todas as contas."}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="text-[12.5px] leading-relaxed text-ink-soft">
            {premium ? (
              <p>
                O plano Premium amplia o limite diário da NEXA AI e habilitará os recursos
                adicionais quando eles forem entregues. Nenhum valor é cobrado nesta versão.
              </p>
            ) : (
              <p>
                Enquanto não houver provedor de pagamento integrado, todas as contas permanecem
                no plano gratuito. A infraestrutura de separação entre gratuito e Premium já
                está preparada para aplicar limites distintos quando a cobrança for ativada.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <div>
              <CardTitle>Assinatura atual</CardTitle>
              <CardDescription>Estado da sua assinatura na plataforma simulada.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-[12.5px] leading-relaxed text-ink-soft">
            {activeSubscription ? (
              <>
                <p>
                  Plano ativo: <strong className="text-ink">{activeSubscription.plan.name}</strong>
                  {activeSubscription.currentPeriodEnd
                    ? ` (até ${activeSubscription.currentPeriodEnd.toLocaleDateString("pt-BR")})`
                    : ""}
                  . Provedor: {activeSubscription.provider ?? "—"} (simulação).
                </p>
                <form action={cancelSubscriptionFormAction}>
                  <input type="hidden" name="subscriptionId" value={activeSubscription.id} />
                  <button
                    type="submit"
                    className="inline-flex items-center rounded-md border border-line px-3 py-1.5 text-[13px] text-ink hover:bg-surface-muted"
                  >
                    Cancelar assinatura (simulação)
                  </button>
                </form>
              </>
            ) : (
              <p>
                Nenhuma assinatura ativa. Você pode simular uma assinatura em um dos planos
                abaixo.
              </p>
            )}
            <p>
              <a
                href="/premium/checkout"
                className="inline-flex items-center rounded-md border border-line px-3 py-1.5 text-[13px] text-ink hover:bg-surface-muted"
              >
                Abrir checkout simulado
              </a>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <div>
              <CardTitle>Planos para estudantes</CardTitle>
              <CardDescription>Valores provisórios, sujeitos a validação.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {studentPlans.map((plan) => {
                const features = parsePlanFeatures(plan);
                return (
                  <div key={plan.key} className="rounded-card border border-line bg-surface-muted/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-ink">{plan.name}</p>
                      {plan.isProvisional ? <Badge variant="warning">Provisório</Badge> : null}
                    </div>
                    <p className="mt-1 text-[12px] text-ink-soft">
                      {plan.priceCents === 0 ? "Gratuito" : `${formatPriceCents(plan.priceCents, plan.currency)}/mês`}
                    </p>
                    <ul className="mt-2 space-y-1 text-[11.5px] text-ink-faint">
                      {features.slice(0, 4).map((feature, index) => (
                        <li key={index}>{feature}</li>
                      ))}
                    </ul>
                    <a
                      href={`/premium/checkout?plan=${encodeURIComponent(plan.key)}`}
                      className="mt-3 inline-flex items-center rounded-md border border-line px-3 py-1.5 text-[12.5px] text-ink hover:bg-surface-muted"
                    >
                      Simular assinatura
                    </a>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary">
              <Sparkles className="size-4" aria-hidden />
            </span>
            <div>
              <CardTitle>O que está sendo considerado</CardTitle>
              <CardDescription>Sem promessa de entrega antes da validação.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-[13px] leading-relaxed text-ink-soft">
              <li>Limites ampliados de uso da NEXA AI e de geração de currículos.</li>
              <li>Ferramentas avançadas de portfólio e análise de competências.</li>
              <li>Recursos para professores e instituições parceiras.</li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3 space-y-0">
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-surface-muted text-ink-soft">
              <ShieldCheck className="size-4" aria-hidden />
            </span>
            <div>
              <CardTitle>Compromissos do modelo</CardTitle>
              <CardDescription>Regras que não serão negociadas.</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-[13px] leading-relaxed text-ink-soft">
              {principles.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span aria-hidden className="mt-[7px] size-1 shrink-0 rounded-full bg-line-strong" />
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="flex items-center gap-2 rounded-card border border-line bg-surface-muted/50 p-4 text-[12px] leading-relaxed text-ink-soft">
          <Coins className="size-4 shrink-0 text-warning" aria-hidden />
          Quando houver preço aprovado, a assinatura será processada por um provedor de pagamentos
          com cobrança somente para maiores de 18 anos ou com autorização do responsável.
        </div>
      </div>
    </div>
  );
}
