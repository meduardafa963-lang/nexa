import { Compass, LockKeyhole, Plus, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { CreateCommunityForm } from "@/components/community/create-community-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { can } from "@/lib/rbac";

export const metadata: Metadata = { title: "Comunidades" };

export default async function CommunitiesPage() {
  const user = await requireUser();
  const canCreate = can(user, "community.create");

  const communities = await prisma.community.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      area: true,
      _count: { select: { members: true, posts: true } },
      members: { where: { userId: user.id }, select: { role: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 60,
  });

  return (
    <div>
      <PageHeader
        eyebrow="Comunidades"
        title="Espaços para aprender juntos"
        description="Comunidades têm regras próprias e publicações visíveis apenas para quem participa."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {communities.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Nenhuma comunidade ainda"
              description={
                canCreate
                  ? "Comunidades reúnem pessoas em torno de um tema, com regras e moderação. Crie a primeira usando o formulário ao lado."
                  : "Comunidades reúnem pessoas em torno de um tema, com regras e moderação. Professores e instituições podem criar comunidades na NEXA."
              }
            />
          ) : (
            communities.map((community) => {
              const role = community.members[0]?.role;
              return (
                <Card key={community.id}>
                  <CardContent className="py-4 sm:py-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/comunidades/${community.slug}`}
                          className="text-[14.5px] font-semibold text-ink transition-colors hover:text-primary"
                        >
                          {community.name}
                        </Link>
                        <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-ink-soft">
                          {community.description}
                        </p>
                      </div>
                      {role ? (
                        <Badge variant="success">
                          {role === "OWNER" ? "Administrando" : "Participando"}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-[11.5px] text-ink-faint">
                      <span className="inline-flex items-center gap-1">
                        <Users className="size-3.5" aria-hidden />
                        {community._count.members} participante(s)
                      </span>
                      <span>{community._count.posts} publicação(ões)</span>
                      {community.area ? <Badge variant="neutral">{community.area}</Badge> : null}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <aside className="space-y-5">
          {canCreate ? (
            <Card>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <Plus className="size-4" aria-hidden />
                </span>
                <div>
                  <CardTitle>Criar comunidade</CardTitle>
                  <CardDescription>Disponível para o seu tipo de conta.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <CreateCommunityForm />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-surface-muted text-ink-faint">
                  <LockKeyhole className="size-4" aria-hidden />
                </span>
                <div>
                  <CardTitle>Criação restrita</CardTitle>
                  <CardDescription>Professores e instituições criam comunidades.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-[12.5px] leading-relaxed text-ink-soft">
                  Você pode participar de qualquer comunidade aberta. Se representa uma instituição,
                  o tipo de conta permite criar espaços próprios.
                </p>
                <Link
                  href="/explorar?tipo=comunidades"
                  className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-primary hover:text-primary-hover"
                >
                  <Compass className="size-3.5" aria-hidden />
                  Encontrar comunidades
                </Link>
              </CardContent>
            </Card>
          )}

          <div className="rounded-card border border-line bg-surface-muted/50 p-4">
            <p className="text-[12px] font-medium text-ink">Como funcionam as comunidades</p>
            <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-ink-faint">
              <li>Publicações ficam visíveis apenas para participantes.</li>
              <li>Quem cria a comunidade define regras e modera conteúdos.</li>
              <li>Denúncias ficam registradas para análise da moderação.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
