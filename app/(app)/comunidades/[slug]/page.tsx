import {
  ArrowLeft,
  LockKeyhole,
  LogOut,
  MessageCircle,
  Newspaper,
  ScrollText,
  Trash2,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  deleteCommunityMessageAction,
  joinCommunityAction,
  leaveCommunityAction,
} from "@/app/actions/communities";
import { PageHeader } from "@/components/app/page-header";
import { MessageComposer } from "@/components/community/message-composer";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { PostCard } from "@/components/social/post-card";
import { PostComposer } from "@/components/social/post-composer";
import { ReportMenu } from "@/components/social/report-menu";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { decoratePosts, postInclude } from "@/lib/social";
import { timeAgo } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const community = await prisma.community.findUnique({ where: { slug }, select: { name: true } });
  return { title: community?.name ?? "Comunidade" };
}

export default async function CommunityPage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await requireUser();
  const { slug } = await params;

  const community = await prisma.community.findUnique({
    where: { slug },
    include: {
      owner: { select: { id: true, displayName: true } },
      _count: {
        select: { members: true, posts: true, messages: { where: { deletedAt: null } } },
      },
      members: { where: { userId: user.id }, select: { role: true } },
    },
  });

  if (!community) notFound();

  const membership = community.members[0];
  const isMember = Boolean(membership);
  const canModerate =
    user.isPlatformAdmin || membership?.role === "OWNER" || membership?.role === "MODERATOR";

  const posts = isMember
    ? await decoratePosts(
        await prisma.post.findMany({
          where: { communityId: community.id, deletedAt: null },
          include: postInclude,
          orderBy: { createdAt: "desc" },
          take: 30,
        }),
        user.id,
      )
    : [];

  const messages = isMember
    ? (
        await prisma.communityMessage.findMany({
          where: { communityId: community.id, deletedAt: null },
          include: { author: { select: { id: true, displayName: true } } },
          orderBy: { createdAt: "desc" },
          take: 40,
        })
      ).reverse()
    : [];

  return (
    <div>
      <Link
        href="/comunidades"
        className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] text-ink-soft transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Todas as comunidades
      </Link>

      <PageHeader
        eyebrow="Comunidade"
        title={community.name}
        description={community.description}
        actions={
          isMember ? (
            membership?.role === "OWNER" ? (
              <Badge variant="brand">Você administra</Badge>
            ) : (
              <form action={leaveCommunityAction}>
                <input type="hidden" name="communityId" value={community.id} />
                <Button type="submit" size="sm" variant="secondary">
                  <LogOut className="size-4" aria-hidden />
                  Sair
                </Button>
              </form>
            )
          ) : (
            <form action={joinCommunityAction}>
              <input type="hidden" name="communityId" value={community.id} />
              <Button type="submit" size="sm">
                <Users className="size-4" aria-hidden />
                Participar
              </Button>
            </form>
          )
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-3 text-[12px] text-ink-faint">
        <span className="inline-flex items-center gap-1.5">
          <Users className="size-4" aria-hidden />
          {community._count.members} participante(s)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Newspaper className="size-4" aria-hidden />
          {community._count.posts} publicação(ões)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MessageCircle className="size-4" aria-hidden />
          {community._count.messages} mensagem(ns)
        </span>
        {community.area ? <Badge variant="neutral">{community.area}</Badge> : null}
        <span>
          Criada por{" "}
          <Link href={`/pessoas/${community.owner.id}`} className="text-primary hover:text-primary-hover">
            {community.owner.displayName}
          </Link>
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_310px]">
        <div className="space-y-4">
          {isMember ? (
            <>
              <PostComposer communityId={community.id} communityName={community.name} />

              <Card>
                <CardHeader className="flex-row items-center gap-2 space-y-0">
                  <MessageCircle className="size-4 text-primary" aria-hidden />
                  <div>
                    <CardTitle>Conversas</CardTitle>
                    <CardDescription>
                      Visível apenas para participantes. Mensagens podem ser removidas por quem
                      administra a comunidade ou pela equipe NEXA.
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {messages.length === 0 ? (
                    <p className="rounded-[0.625rem] border border-dashed border-line-strong px-3.5 py-4 text-[12.5px] leading-relaxed text-ink-soft">
                      Nenhuma mensagem ainda. Comece a conversa com uma dúvida, um combinado ou um
                      convite.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {messages.map((message) => {
                        const canDelete =
                          message.authorId === user.id || canModerate;

                        return (
                          <li
                            key={message.id}
                            id={`mensagem-${message.id}`}
                            className="flex items-start gap-2.5"
                          >
                            <Avatar name={message.author.displayName} size="sm" />
                            <div className="min-w-0 flex-1 rounded-[0.625rem] border border-line bg-surface-muted/40 px-3 py-2">
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <Link
                                  href={`/pessoas/${message.author.id}`}
                                  className="text-[12.5px] font-medium text-ink hover:text-primary"
                                >
                                  {message.author.displayName}
                                </Link>
                                <span className="text-[11px] text-ink-faint">
                                  {timeAgo(message.createdAt)}
                                </span>
                              </div>
                              <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-ink-soft">
                                {message.body}
                              </p>
                              <div className="mt-1 flex items-center justify-end">
                                {canDelete ? (
                                  <ConfirmSubmit
                                    action={deleteCommunityMessageAction}
                                    hidden={{ messageId: message.id }}
                                    message="Remover esta mensagem? A pessoa autora será avisada."
                                  >
                                    <Trash2 className="size-3.5" aria-hidden />
                                    Remover
                                  </ConfirmSubmit>
                                ) : (
                                  <ReportMenu
                                    targetType="COMMUNITY_MESSAGE"
                                    targetId={message.id}
                                  />
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <MessageComposer communityId={community.id} />
                </CardContent>
              </Card>

              {posts.length > 0 ? (
                posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    viewerId={user.id}
                    canModerate={canModerate}
                  />
                ))
              ) : (
                <EmptyState
                  icon={Newspaper}
                  title="Nenhuma publicação nesta comunidade"
                  description="Comece a conversa com uma pergunta, um projeto ou um material de estudo."
                />
              )}
            </>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <EmptyState
                  icon={LockKeyhole}
                  title="Entre para ver publicações e conversas"
                  description="As publicações e as conversas desta comunidade são visíveis apenas para participantes. Ao entrar, você passa a ver e criar conteúdo e recebe os avisos da comunidade."
                  action={
                    <form action={joinCommunityAction}>
                      <input type="hidden" name="communityId" value={community.id} />
                      <Button type="submit" size="sm">
                        Participar da comunidade
                      </Button>
                    </form>
                  }
                  className="border-0 py-2"
                />
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <ScrollText className="size-4 text-primary" aria-hidden />
              <div>
                <CardTitle>Regras da comunidade</CardTitle>
                <CardDescription>Definidas por quem administra.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {community.rules ? (
                <p className="whitespace-pre-line text-[12.5px] leading-relaxed text-ink-soft">
                  {community.rules}
                </p>
              ) : (
                <p className="text-[12.5px] leading-relaxed text-ink-faint">
                  Esta comunidade ainda não publicou regras específicas. Valem os termos da NEXA:
                  respeito, conteúdo verdadeiro e proteção de menores.
                </p>
              )}
            </CardContent>
          </Card>

          <div className="rounded-card border border-line bg-surface-muted/50 p-4">
            <p className="text-[11.5px] leading-relaxed text-ink-faint">
              Publicações e comentários podem ser removidos pela administração da comunidade ou pela
              equipe da NEXA. Denúncias são registradas com autor, motivo e horário.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
