import { Compass, Newspaper, UserPlus, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { PostCard } from "@/components/social/post-card";
import { PostComposer } from "@/components/social/post-composer";
import { FollowButton } from "@/components/social/follow-button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ACCOUNT_TYPE_LABELS, type AccountType } from "@/lib/constants/domain";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getFeed, suggestedPeople } from "@/lib/social";
import { firstName, greetingFor } from "@/lib/utils";

export const metadata: Metadata = { title: "Início" };

export default async function HomePage() {
  const user = await requireUser();

  const [feed, people, communities] = await Promise.all([
    getFeed(user.id),
    suggestedPeople(user.id, 3),
    prisma.community.findMany({
      select: { id: true, slug: true, name: true, area: true, _count: { select: { members: true } } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  return (
    <div>
      <PageHeader
        eyebrow="Início"
        title={`${greetingFor()}, ${firstName(user.displayName)}`}
        description="Publicações recomendadas a partir dos seus interesses, de quem você segue e das suas comunidades."
        actions={
          <Link href="/explorar" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            <Compass className="size-4" aria-hidden />
            Explorar
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_318px]">
        <div className="space-y-4">
          <PostComposer />

          {feed.length > 0 ? (
            feed.map((post) => <PostCard key={post.id} post={post} viewerId={user.id} />)
          ) : (
            <EmptyState
              icon={Newspaper}
              title="Seu feed começa com a primeira publicação"
              description="Ainda não há publicações que você possa ver. Publique algo, siga pessoas com interesses em comum ou entre em uma comunidade — o feed é montado a partir dessas conexões reais."
              action={
                <Link href="/explorar" className={buttonStyles({ size: "sm" })}>
                  Encontrar pessoas e comunidades
                </Link>
              }
            />
          )}
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Como este feed é montado</CardTitle>
              <CardDescription>Recomendação, não apenas ordem cronológica.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5 text-[12.5px] leading-relaxed text-ink-soft">
              <p>O que aparece primeiro depende de sinais reais:</p>
              <ul className="space-y-1.5">
                {[
                  "Pessoas que você segue têm prioridade",
                  "Áreas que você escolheu no perfil ganham peso",
                  "Publicações das suas comunidades aparecem para você",
                  "Conteúdo muito antigo perde relevância",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span aria-hidden className="mt-1.5 size-1 shrink-0 rounded-full bg-line-strong" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="text-[11.5px] text-ink-faint">
                Nenhum anúncio é inserido no feed. Ajuste seus interesses no perfil para mudar as
                recomendações.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Pessoas para seguir</CardTitle>
              <CardDescription>Com interesses próximos aos seus.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {people.length === 0 ? (
                <p className="flex items-center gap-2 text-[12.5px] text-ink-faint">
                  <UserPlus className="size-4" aria-hidden />
                  Nenhuma sugestão no momento.
                </p>
              ) : (
                people.map((person) => (
                  <div key={person.id} className="flex items-start gap-3">
                    <Link href={`/pessoas/${person.id}`}>
                      <Avatar name={person.displayName} size="sm" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/pessoas/${person.id}`}
                        className="block truncate text-[12.5px] font-medium text-ink hover:text-primary"
                      >
                        {person.displayName}
                      </Link>
                      <p className="truncate text-[11px] text-ink-faint">
                        {ACCOUNT_TYPE_LABELS[person.accountType as AccountType] ?? "Conta NEXA"}
                        {person.sharedInterests > 0
                          ? ` · ${person.sharedInterests} interesse(s) em comum`
                          : ""}
                      </p>
                    </div>
                    <FollowButton targetId={person.id} isFollowing={false} />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Comunidades</CardTitle>
              <CardDescription>Espaços moderados para estudar e colaborar.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {communities.length === 0 ? (
                <p className="flex items-center gap-2 text-[12.5px] text-ink-faint">
                  <UsersRound className="size-4" aria-hidden />
                  Nenhuma comunidade criada ainda.
                </p>
              ) : (
                communities.map((community) => (
                  <Link
                    key={community.id}
                    href={`/comunidades/${community.slug}`}
                    className="block rounded-[0.625rem] border border-line px-3 py-2.5 transition-colors hover:border-line-strong hover:bg-surface-muted/50"
                  >
                    <p className="text-[12.5px] font-medium text-ink">{community.name}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-faint">
                      {community._count.members} participante(s)
                      {community.area ? <Badge variant="neutral">{community.area}</Badge> : null}
                    </p>
                  </Link>
                ))
              )}
              <Link
                href="/comunidades"
                className="inline-flex text-[12px] font-medium text-primary hover:text-primary-hover"
              >
                Ver todas as comunidades
              </Link>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
