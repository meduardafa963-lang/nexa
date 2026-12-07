import { ArrowLeft, Coins, MessageSquare, Send, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getAiConfig } from "@/lib/ai/config";
import { countMessagesToday, getAiUsageSummary } from "@/lib/ai/usage";
import { resolveAiDailyLimit } from "@/lib/plans";
import { isPremium } from "@/lib/plans";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { formatDate, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Consumo da NEXA AI" };

const numberFormatter = new Intl.NumberFormat("pt-BR");

export default async function AiUsagePage() {
  const user = await requireUser();
  const config = getAiConfig();
  const dailyLimit = config
    ? resolveAiDailyLimit(user.plan, config.dailyLimit, config.premiumDailyLimit)
    : 0;

  const since = new Date(Date.now() - 30 * 86_400_000);
  const [usedToday, summary, recent] = await Promise.all([
    countMessagesToday(user.id),
    getAiUsageSummary(user.id, since),
    prisma.aiConversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 8,
      select: {
        id: true,
        title: true,
        updatedAt: true,
        createdAt: true,
        _count: { select: { messages: true } },
      },
    }),
  ]);

  const cards = [
    { label: "Mensagens hoje", value: numberFormatter.format(usedToday) },
    { label: "Mensagens enviadas (30 dias)", value: numberFormatter.format(summary.userMessages) },
    { label: "Respostas (30 dias)", value: numberFormatter.format(summary.assistantMessages) },
    { label: "Conversas (30 dias)", value: numberFormatter.format(summary.conversations) },
  ];

  return (
    <div className="max-w-4xl">
      <Link
        href="/nexa-ai"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-ink-faint transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Voltar para a NEXA AI
      </Link>

      <PageHeader
        eyebrow="Transparência de uso"
        title="Consumo da NEXA AI"
        description="Uso registrado por conta nos últimos 30 dias. Nenhum valor em dinheiro é exibido, porque o provedor não informa preços à plataforma."
        actions={
          <Badge variant={config ? "success" : "warning"}>
            {config ? "Provedor configurado" : "Provedor não configurado"}
          </Badge>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardContent className="py-4">
              <p className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                {card.label}
              </p>
              <p className="mt-1 text-[20px] font-semibold text-ink">{card.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <Coins className="size-4 text-primary" aria-hidden />
            <div>
              <CardTitle>Tokens informados pelo provedor</CardTitle>
              <CardDescription>Somente respostas que trouxeram essa informação.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-[12.5px] text-ink-soft">
            {summary.hasTokenData ? (
              <>
                <p className="flex items-center justify-between gap-3">
                  <span>Entrada (prompt)</span>
                  <span className="font-medium text-ink">
                    {numberFormatter.format(summary.promptTokens)}
                  </span>
                </p>
                <p className="flex items-center justify-between gap-3">
                  <span>Saída (resposta)</span>
                  <span className="font-medium text-ink">
                    {numberFormatter.format(summary.completionTokens)}
                  </span>
                </p>
              </>
            ) : (
              <p className="leading-relaxed text-ink-faint">
                O provedor configurado não informou consumo de tokens. A NEXA não estima esse
                número; o painel mostra apenas o que foi reportado.
              </p>
            )}
            <p className="border-t border-line pt-2 text-[11.5px] leading-relaxed text-ink-faint">
              Limite diário: {config ? `${dailyLimit} mensagens` : "definido no servidor"} por
              conta, contado a partir da meia-noite UTC.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <Send className="size-4 text-primary" aria-hidden />
            <div>
              <CardTitle>Como o limite funciona</CardTitle>
              <CardDescription>Aplicado no servidor, antes do provedor.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-[12px] leading-relaxed text-ink-soft">
            <p>
              Cada mensagem enviada conta para o limite do dia. Respostas do assistente não contam.
            </p>
            <p>
              O envio também tem um limite por minuto para evitar uso automatizado. Ao atingir o
              limite, a interface avisa e o campo fica bloqueado até o dia seguinte.
            </p>
            <p className="text-ink-faint">
              {isPremium(user.plan)
                ? "Sua conta está no plano Premium: limite diário ampliado."
                : "Sua conta está no plano gratuito. O plano Premium ampliará o limite diário quando o provedor de pagamento estiver integrado — sem cobrança nesta versão."}
            </p>
          </CardContent>
        </Card>
      </div>

      <section className="mt-6">
        <h2 className="mb-3 flex items-center gap-2 text-[13px] font-semibold tracking-[0.08em] text-ink-faint uppercase">
          <Sparkles className="size-3.5 text-primary" aria-hidden />
          Conversas recentes
        </h2>

        {recent.length === 0 ? (
          <EmptyState
            icon={MessageSquare}
            title="Nenhuma conversa registrada"
            description="Quando você usar a NEXA AI, o histórico aparece aqui com a data e o número de mensagens."
          />
        ) : (
          <Card>
            <CardContent className="py-2">
              <ul className="divide-y divide-line">
                {recent.map((conversation) => (
                  <li
                    key={conversation.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12.5px]"
                  >
                    <Link
                      href={`/nexa-ai?c=${conversation.id}`}
                      className="min-w-0 truncate font-medium text-ink hover:text-primary"
                    >
                      {conversation.title ?? "Conversa"}
                    </Link>
                    <span className="text-[11.5px] text-ink-faint">
                      {conversation._count.messages} mensagem(ns) · iniciada em{" "}
                      {formatDate(conversation.createdAt)} · {timeAgo(conversation.updatedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
