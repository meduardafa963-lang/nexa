import { Bell, BellRing, CheckCheck, Settings2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { markAllReadAction, markReadAction } from "@/app/actions/notifications";
import { PageHeader } from "@/components/app/page-header";
import { NotificationForm } from "@/components/settings/notification-form";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import type { NotificationType } from "@/lib/constants/social";
import { cn, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Notificações" };

function describe(
  type: NotificationType,
  actorName: string | null,
  preview: string | null,
): { text: string; context: string | null } {
  const name = actorName ?? "Alguém";
  switch (type) {
    case "FOLLOW":
      return { text: `${name} começou a seguir você.`, context: null };
    case "LIKE":
      return { text: `${name} curtiu sua publicação.`, context: preview };
    case "COMMENT":
      return { text: `${name} comentou na sua publicação:`, context: preview };
    case "COMMUNITY_JOIN":
      return { text: `${name} entrou na comunidade ${preview ?? ""}.`.trim(), context: null };
    case "POST_REMOVED":
      return { text: "Sua publicação foi removida pela moderação.", context: preview };
    case "MESSAGE_REMOVED":
      return { text: "Sua mensagem foi removida pela moderação.", context: preview };
    case "SKILL_VALIDATION_REQUEST":
      return { text: `${name} pediu para você validar uma competência.`, context: preview };
    case "SKILL_VALIDATED":
      return { text: `${name} validou uma competência do seu passaporte.`, context: preview };
    case "SKILL_VALIDATION_DECLINED":
      return { text: `${name} não validou uma competência do seu passaporte.`, context: preview };
    case "PROJECT_JOIN":
      return { text: `${name} entrou no projeto ${preview ?? ""}.`.trim(), context: null };
    case "PROJECT_COMPLETED":
      return { text: `${name} concluiu o projeto ${preview ?? ""}.`.trim(), context: null };
    case "OPPORTUNITY_APPLIED":
      return { text: `${name} se candidatou a uma oportunidade:`, context: preview };
    case "ORGANIZATION_REVIEWED":
      return { text: "Sua organização recebeu uma decisão de verificação.", context: preview };
    case "OPPORTUNITY_MODERATED":
      return { text: "Um anúncio da sua organização recebeu decisão de moderação.", context: preview };
    default:
      return { text: "Nova atividade na NEXA.", context: preview };
  }
}

export default async function NotificationsPage() {
  const user = await requireUser();

  const [notifications, preferences, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id },
      include: { actor: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.notificationPreference.findUnique({ where: { userId: user.id } }),
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="Avisos"
        title="Notificações"
        description="Interações reais com o seu conteúdo e a sua rede."
        actions={
          unread > 0 ? (
            <form action={markAllReadAction}>
              <Button type="submit" size="sm" variant="secondary">
                <CheckCheck className="size-4" aria-hidden />
                Marcar todas como lidas
              </Button>
            </form>
          ) : undefined
        }
      />

      <div className="space-y-5">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <BellRing className="size-4 text-ink-faint" aria-hidden />
              Atividade
            </CardTitle>
            {unread > 0 ? <Badge variant="brand">{unread} não lida(s)</Badge> : null}
          </CardHeader>
          <CardContent>
            {notifications.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="Nenhuma notificação ainda"
                description="Curtidas, comentários e novos seguidores aparecem aqui. Elas são criadas a partir de interações reais, nunca de exemplo."
              />
            ) : (
              <ul className="divide-y divide-line">
                {notifications.map((notification) => {
                  const { text, context } = describe(
                    notification.type as NotificationType,
                    notification.actor?.displayName ?? null,
                    notification.preview,
                  );
                  const unreadItem = !notification.readAt;

                  return (
                    <li
                      key={notification.id}
                      className={cn(
                        "-mx-2 flex items-start gap-3 rounded-[0.625rem] px-2 py-3.5",
                        unreadItem && "bg-primary-soft/40",
                      )}
                    >
                      {notification.actor ? (
                        <Link href={`/pessoas/${notification.actor.id}`}>
                          <Avatar name={notification.actor.displayName} size="sm" />
                        </Link>
                      ) : (
                        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-faint">
                          <Bell className="size-4" aria-hidden />
                        </span>
                      )}

                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] leading-relaxed text-ink">
                          {notification.href ? (
                            <Link href={notification.href} className="hover:text-primary">
                              {text}
                            </Link>
                          ) : (
                            text
                          )}
                        </p>
                        {context ? (
                          <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-ink-faint">
                            “{context}”
                          </p>
                        ) : null}
                        <p className="mt-1 text-[11px] text-ink-faint">
                          {timeAgo(notification.createdAt)}
                          {unreadItem ? " · não lida" : ""}
                        </p>
                      </div>

                      {unreadItem ? (
                        <form action={markReadAction}>
                          <input type="hidden" name="id" value={notification.id} />
                          <button
                            type="submit"
                            className="rounded-full px-2 py-1 text-[11px] text-ink-faint transition-colors hover:bg-surface-muted hover:text-ink"
                          >
                            Marcar como lida
                          </button>
                        </form>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <Settings2 className="size-4 text-primary" aria-hidden />
            <div>
              <CardTitle>Preferências de aviso</CardTitle>
              <CardDescription>
                Escolha o que aparece aqui. Avisos de moderação são sempre entregues.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <NotificationForm
              preferences={{
                likes: preferences?.likes ?? true,
                comments: preferences?.comments ?? true,
                follows: preferences?.follows ?? true,
                communities: preferences?.communities ?? true,
              }}
            />
          </CardContent>
        </Card>

        <div className="flex items-center justify-between rounded-card border border-line bg-surface-muted/50 px-4 py-3">
          <p className="text-[12px] text-ink-soft">
            Ajustes de privacidade e conta ficam em Configurações.
          </p>
          <Link
            href="/configuracoes"
            className={buttonStyles({ variant: "secondary", size: "sm" })}
          >
            Abrir configurações
          </Link>
        </div>
      </div>
    </div>
  );
}
