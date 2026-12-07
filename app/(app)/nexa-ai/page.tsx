import {
  Bot,
  Coins,
  FileText,
  GraduationCap,
  LineChart,
  MessageSquarePlus,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { deleteAiConversationAction } from "@/app/actions/ai";
import { PageHeader } from "@/components/app/page-header";
import { AiChat } from "@/components/ai/chat";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getAiConfig } from "@/lib/ai/config";
import { countMessagesToday } from "@/lib/ai/usage";
import { resolveAiDailyLimit } from "@/lib/plans";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "NEXA AI" };

const capabilities = [
  {
    icon: GraduationCap,
    title: "Orientação acadêmica",
    description: "Ajuda para escolher caminhos de estudo, organizar a rotina e entender próximos passos.",
  },
  {
    icon: LineChart,
    title: "Desenvolvimento de competências",
    description: "Sugestões práticas a partir das competências que você quer desenvolver.",
  },
  {
    icon: Wrench,
    title: "Apoio a projetos",
    description: "Estruturação de etapas, tarefas e critérios de conclusão de um projeto.",
  },
  {
    icon: FileText,
    title: "Currículo e portfólio",
    description: "Revisão de descrições reais do seu perfil — nunca invenção de experiências.",
  },
];

export default async function NexaAiPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const config = getAiConfig();
  const dailyLimit = config
    ? resolveAiDailyLimit(user.plan, config.dailyLimit, config.premiumDailyLimit)
    : 0;

  const [usedToday, conversations] = await Promise.all([
    countMessagesToday(user.id),
    prisma.aiConversation.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      take: 12,
      select: {
        id: true,
        title: true,
        updatedAt: true,
        _count: { select: { messages: true } },
      },
    }),
  ]);

  const selectedId = (params.c ?? "").trim();
  const selected = selectedId
    ? await prisma.aiConversation.findFirst({
        where: { id: selectedId, userId: user.id },
        select: {
          id: true,
          messages: {
            orderBy: { createdAt: "asc" },
            take: 60,
            select: { role: true, content: true },
          },
        },
      })
    : null;

  const initialMessages = (selected?.messages ?? [])
    .filter((message) => message.role === "USER" || message.role === "ASSISTANT")
    .map((message) => ({
      role: message.role as "USER" | "ASSISTANT",
      content: message.content,
    }));

  return (
    <div className="max-w-5xl">
      <PageHeader
        eyebrow="Inteligência artificial"
        title="NEXA AI"
        description="Orientação acadêmica e profissional com integração real por API — sem respostas simuladas."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={config ? "success" : "warning"}>
              {config ? "Provedor configurado" : "Provedor não configurado"}
            </Badge>
            <Link href="/nexa-ai/uso" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <Coins className="size-3.5" aria-hidden />
              Consumo
            </Link>
          </div>
        }
      />

      {!config ? (
        <div className="space-y-5">
          <Alert variant="warning" title="Nenhuma chave de IA neste ambiente">
            A NEXA AI depende de um provedor de API configurado no servidor. Enquanto{" "}
            <code className="text-ink">AI_API_KEY</code>,{" "}
            <code className="text-ink">AI_BASE_URL</code> e{" "}
            <code className="text-ink">AI_MODEL</code> não estiverem definidos, este recurso fica
            indisponível de forma transparente. Não exibimos um chat fictício.
          </Alert>

          <div className="grid gap-5 sm:grid-cols-2">
            {capabilities.map(({ icon: Icon, title, description }) => (
              <Card key={title}>
                <CardContent className="pt-5 sm:pt-6">
                  <span className="inline-flex size-9 items-center justify-center rounded-[0.7rem] bg-surface-muted text-primary">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <h2 className="mt-3.5 text-[14px] font-semibold text-ink">{title}</h2>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-soft">{description}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Como ativar</CardTitle>
              <CardDescription>Configuração somente no servidor (D-07).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-[12.5px] leading-relaxed text-ink-soft">
              <p>
                Defina no ambiente do servidor um endpoint compatível com OpenAI e o modelo
                desejado. A chave nunca é enviada ao navegador.
              </p>
              <pre className="overflow-x-auto rounded-[0.625rem] border border-line bg-surface-muted/60 p-3 text-[11.5px] text-ink">
{`AI_API_KEY=...
AI_BASE_URL=https://seu-provedor/v1
AI_MODEL=...
AI_DAILY_MESSAGE_LIMIT=20`}
              </pre>
              <p className="text-ink-faint">
                O limite diário é aplicado no servidor por conta. O consumo fica registrado para
                monitoramento de custo.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
          <aside className="space-y-3">
            <Link href="/nexa-ai" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <MessageSquarePlus className="size-3.5" aria-hidden />
              Nova conversa
            </Link>

            <div className="space-y-1">
              <p className="px-1 pb-1 text-[10.5px] font-semibold tracking-[0.12em] text-ink-faint uppercase">
                Conversas
              </p>
              {conversations.length === 0 ? (
                <p className="px-1 text-[12px] leading-relaxed text-ink-faint">
                  Suas conversas aparecem aqui. Só você as acessa.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {conversations.map((conversation) => {
                    const active = selected?.id === conversation.id;
                    return (
                      <li key={conversation.id} className="group flex items-center gap-1">
                        <Link
                          href={`/nexa-ai?c=${conversation.id}`}
                          aria-current={active ? "page" : undefined}
                          className={
                            active
                              ? "min-w-0 flex-1 rounded-[0.5rem] bg-primary-soft px-2.5 py-2 text-[12px] font-medium text-primary"
                              : "min-w-0 flex-1 rounded-[0.5rem] px-2.5 py-2 text-[12px] text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink"
                          }
                        >
                          <span className="block truncate">{conversation.title ?? "Conversa"}</span>
                          <span className="block text-[10.5px] font-normal text-ink-faint">
                            {conversation._count.messages} mensagem(ns) ·{" "}
                            {timeAgo(conversation.updatedAt)}
                          </span>
                        </Link>
                        <ConfirmSubmit
                          action={deleteAiConversationAction}
                          hidden={{ conversationId: conversation.id }}
                          message="Apagar esta conversa? As mensagens serão removidas do seu histórico."
                          className="shrink-0 opacity-0 group-hover:opacity-100 focus-within:opacity-100"
                        >
                          <Trash2 className="size-3" aria-hidden />
                          <span className="sr-only">Apagar conversa</span>
                        </ConfirmSubmit>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          <div className="space-y-4">
            <AiChat
              key={selected?.id ?? "new"}
              conversationId={selected?.id ?? null}
              initialMessages={initialMessages}
              dailyLimit={dailyLimit || config?.dailyLimit || 20}
              usedToday={usedToday}
            />

            <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface-muted/40 px-4 py-3 text-[11.5px] leading-relaxed text-ink-faint">
              <span className="inline-flex items-center gap-1.5">
                <Bot className="size-3.5 text-primary" aria-hidden />
                Modelo: {config.model}
              </span>
              <span>
                A NEXA AI pode errar. Confira informações importantes antes de decidir.
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Coins className="size-3.5" aria-hidden />
                Limite de {dailyLimit || config?.dailyLimit || 20} mensagens por dia (UTC).
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
