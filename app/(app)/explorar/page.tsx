import { Compass, Search, UserRoundSearch, UsersRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { FollowButton } from "@/components/social/follow-button";
import { PostCard } from "@/components/social/post-card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ACCOUNT_TYPE_LABELS, KNOWLEDGE_AREAS, type AccountType } from "@/lib/constants/domain";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { decoratePosts, postInclude } from "@/lib/social";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Explorar" };

const TABS = [
  { key: "tudo", label: "Tudo" },
  { key: "pessoas", label: "Pessoas" },
  { key: "publicacoes", label: "Publicações" },
  { key: "comunidades", label: "Comunidades" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string; area?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 80);
  const area = KNOWLEDGE_AREAS.includes(params.area as (typeof KNOWLEDGE_AREAS)[number])
    ? (params.area as string)
    : "";
  const tab: TabKey = TABS.some((item) => item.key === params.tipo)
    ? (params.tipo as TabKey)
    : "tudo";

  const [memberships, follows, peopleRaw, postsRaw, communities] = await Promise.all([
    prisma.communityMember.findMany({ where: { userId: user.id }, select: { communityId: true } }),
    prisma.follow.findMany({ where: { followerId: user.id }, select: { followingId: true } }),
    prisma.user.findMany({
      where: {
        status: "ACTIVE",
        onboardingCompletedAt: { not: null },
        id: { not: user.id },
        ...(query
          ? {
              OR: [
                { displayName: { contains: query } },
                { profile: { headline: { contains: query } } },
              ],
            }
          : {}),
        ...(area ? { profile: { interests: { contains: area } } } : {}),
      },
      select: {
        id: true,
        displayName: true,
        accountType: true,
        profile: { select: { headline: true, privacy: true, interests: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 24,
    }),
    prisma.post.findMany({
      where: {
        deletedAt: null,
        ...(area ? { area } : {}),
        ...(query
          ? { OR: [{ title: { contains: query } }, { body: { contains: query } }] }
          : {}),
      },
      include: postInclude,
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
    prisma.community.findMany({
      where: {
        ...(area ? { area } : {}),
        ...(query
          ? { OR: [{ name: { contains: query } }, { description: { contains: query } }] }
          : {}),
      },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        area: true,
        _count: { select: { members: true, posts: true } },
        members: { where: { userId: user.id }, select: { id: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const memberCommunityIds = new Set(memberships.map((row) => row.communityId));
  const followingIds = new Set(follows.map((row) => row.followingId));
  const visiblePosts = postsRaw.filter(
    (post) => !post.communityId || memberCommunityIds.has(post.communityId),
  );
  const posts = await decoratePosts(visiblePosts.slice(0, 12), user.id);

  const people = peopleRaw.filter((person) => {
    try {
      const privacy = JSON.parse(person.profile?.privacy ?? "{}") as Record<string, unknown>;
      return privacy.profile !== "PRIVATE";
    } catch {
      return true;
    }
  });

  function tabHref(nextTab: TabKey): string {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (area) search.set("area", area);
    if (nextTab !== "tudo") search.set("tipo", nextTab);
    const value = search.toString();
    return value ? `/explorar?${value}` : "/explorar";
  }

  const hasResults =
    (tab !== "pessoas" || people.length > 0) &&
    (tab !== "publicacoes" || posts.length > 0) &&
    (tab !== "comunidades" || communities.length > 0) &&
    (tab !== "tudo" || people.length + posts.length + communities.length > 0);

  const profileCompletion = query
    ? `Resultados para “${query}”`
    : "Pessoas, publicações e comunidades reais da plataforma.";

  return (
    <div>
      <PageHeader eyebrow="Descobrir" title="Explorar" description={profileCompletion} />

      <Card className="mb-5">
        <CardContent className="py-4 sm:py-5">
          <form action="/explorar" method="get" className="flex flex-col gap-3 sm:flex-row">
            {tab !== "tudo" ? <input type="hidden" name="tipo" value={tab} /> : null}
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-faint"
                aria-hidden
              />
              <Input
                name="q"
                defaultValue={query}
                placeholder="Buscar pessoas, publicações e comunidades"
                aria-label="Buscar na NEXA"
                className="pl-10"
                maxLength={80}
              />
            </div>
            <div className="sm:w-56">
              <Select name="area" defaultValue={area} aria-label="Filtrar por área do conhecimento">
                <option value="">Todas as áreas</option>
                {KNOWLEDGE_AREAS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </div>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[0.625rem] bg-primary px-5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
            >
              Buscar
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {TABS.map((item) => (
              <Link
                key={item.key}
                href={tabHref(item.key)}
                aria-current={tab === item.key ? "page" : undefined}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[12px] transition-colors",
                  tab === item.key
                    ? "bg-primary-soft font-medium text-primary"
                    : "text-ink-soft hover:bg-surface-muted hover:text-ink",
                )}
              >
                {item.label}
              </Link>
            ))}
            {area ? <Badge variant="brand">{area}</Badge> : null}
          </div>
        </CardContent>
      </Card>

      {!hasResults ? (
        <EmptyState
          icon={Compass}
          title="Nada encontrado com esses filtros"
          description="Tente outro termo ou remova a área selecionada. A busca cobre nome, apresentação, título, conteúdo e comunidades."
        />
      ) : (
        <div className="space-y-6">
          {tab !== "publicacoes" && tab !== "comunidades" && people.length > 0 ? (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink">
                <UserRoundSearch className="size-4 text-primary" aria-hidden />
                Pessoas
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {people.map((person) => (
                  <Card key={person.id}>
                    <CardContent className="flex items-start gap-3 py-4">
                      <Link href={`/pessoas/${person.id}`}>
                        <Avatar name={person.displayName} />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/pessoas/${person.id}`}
                          className="block truncate text-[13px] font-medium text-ink hover:text-primary"
                        >
                          {person.displayName}
                        </Link>
                        <p className="text-[11.5px] text-ink-faint">
                          {ACCOUNT_TYPE_LABELS[person.accountType as AccountType] ?? "Conta NEXA"}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-ink-soft">
                          {person.profile?.headline ?? "Sem apresentação curta."}
                        </p>
                      </div>
                      <FollowButton targetId={person.id} isFollowing={followingIds.has(person.id)} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {tab !== "pessoas" && tab !== "comunidades" && posts.length > 0 ? (
            <section>
              <h2 className="mb-3 text-[13px] font-semibold text-ink">Publicações</h2>
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} viewerId={user.id} />
                ))}
              </div>
            </section>
          ) : null}

          {tab !== "pessoas" && tab !== "publicacoes" && communities.length > 0 ? (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink">
                <UsersRound className="size-4 text-primary" aria-hidden />
                Comunidades
              </h2>
              <div className="space-y-3">
                {communities.map((community) => (
                  <Card key={community.id}>
                    <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <Link
                          href={`/comunidades/${community.slug}`}
                          className="text-[13.5px] font-medium text-ink hover:text-primary"
                        >
                          {community.name}
                        </Link>
                        <p className="mt-0.5 line-clamp-2 text-[12px] leading-relaxed text-ink-soft">
                          {community.description}
                        </p>
                        <p className="mt-1 text-[11px] text-ink-faint">
                          {community._count.members} participante(s) · {community._count.posts}{" "}
                          publicação(ões)
                          {community.area ? ` · ${community.area}` : ""}
                        </p>
                      </div>
                      {community.members.length > 0 ? (
                        <Badge variant="success">Participando</Badge>
                      ) : null}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
