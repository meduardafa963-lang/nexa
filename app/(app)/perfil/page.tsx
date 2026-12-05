import { Bookmark, Eye, MapPin, Newspaper, PencilLine, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { ProfileForm } from "@/components/profile/profile-form";
import { PostCard } from "@/components/social/post-card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ACCOUNT_TYPE_LABELS,
  EDUCATION_LEVEL_LABELS,
  VISIBILITY_LABELS,
  type AccountType,
  type EducationLevel,
} from "@/lib/constants/domain";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { SKILL_LEVEL_LABELS, skillLabel, type SkillLevel } from "@/lib/constants/skills";
import { profileCompleteness, toProfileData } from "@/lib/profile";
import { getFeed } from "@/lib/social";

export const metadata: Metadata = { title: "Meu perfil" };

export default async function ProfilePage() {
  const user = await requireUser();
  const [profile, posts, skills] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    getFeed(user.id, { authorId: user.id, limit: 10 }),
    prisma.userSkill.findMany({
      where: { userId: user.id },
      include: { validatedBy: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);
  const data = toProfileData(profile);
  const { percent } = profileCompleteness(data);

  const roleLabel = ACCOUNT_TYPE_LABELS[user.accountType as AccountType] ?? "Conta NEXA";

  return (
    <div>
      <PageHeader
        eyebrow="Meu perfil"
        title="Perfil acadêmico"
        description="Essas informações alimentam seu portfólio, seu currículo e as recomendações da plataforma."
        actions={
          <div className="flex items-center gap-2">
            <Link href="/salvos" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              <Bookmark className="size-4" aria-hidden />
              Salvos
            </Link>
            <Link
              href="/configuracoes"
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              <Eye className="size-4" aria-hidden />
              Privacidade
            </Link>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card>
            <CardContent className="pt-5 sm:pt-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar name={user.displayName} size="xl" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[19px] font-semibold tracking-[-0.01em] text-ink">
                    {user.displayName}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                    {data.headline ?? "Adicione uma apresentação curta ao seu perfil."}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge variant="brand">{roleLabel}</Badge>
                    {data.educationLevel ? (
                      <Badge variant="neutral">
                        {EDUCATION_LEVEL_LABELS[data.educationLevel as EducationLevel] ??
                          data.educationLevel}
                      </Badge>
                    ) : null}
                    {data.city ? (
                      <span className="inline-flex items-center gap-1 text-[12px] text-ink-faint">
                        <MapPin className="size-3.5" aria-hidden />
                        {data.city}
                        {data.state ? `, ${data.state}` : ""}
                      </span>
                    ) : null}
                    <span className="text-[12px] text-ink-faint">{percent}% completo</span>
                  </div>
                </div>
              </div>

              {data.bio ? (
                <p className="mt-5 border-t border-line pt-4 text-[13.5px] leading-relaxed text-ink-soft">
                  {data.bio}
                </p>
              ) : null}
            </CardContent>
          </Card>

          <div>
            <h2 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-ink">
              <Newspaper className="size-4 text-primary" aria-hidden />
              Suas publicações
            </h2>
            {posts.length > 0 ? (
              <div className="space-y-4">
                {posts.map((post) => (
                  <PostCard key={post.id} post={post} viewerId={user.id} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Newspaper}
                title="Você ainda não publicou nada"
                description="Compartilhe um projeto, uma conquista ou uma pergunta no feed. Suas publicações também aparecem em /perfil para você."
                action={
                  <Link href="/inicio" className={buttonStyles({ size: "sm" })}>
                    Ir para o feed
                  </Link>
                }
              />
            )}
          </div>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Editar informações</CardTitle>
                <CardDescription>As alterações são salvas no banco de dados.</CardDescription>
              </div>
              <PencilLine className="size-4 text-ink-faint" aria-hidden />
            </CardHeader>
            <CardContent>
              <ProfileForm displayName={user.displayName} profile={data} />
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Quem vê o quê</CardTitle>
              <CardDescription>Configuração atual de visibilidade.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {[
                { label: "Perfil", value: data.privacy.profile },
                { label: "Bio", value: data.privacy.bio },
                { label: "Instituição", value: data.privacy.institution },
                { label: "Cidade", value: data.privacy.city },
                { label: "Interesses", value: data.privacy.interests },
                { label: "Competências", value: data.privacy.skills },
                { label: "Portfólio", value: data.privacy.portfolio },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px] text-ink-soft">{item.label}</span>
                  <Badge variant={item.value === "PRIVATE" ? "neutral" : "brand"}>
                    {VISIBILITY_LABELS[item.value]}
                  </Badge>
                </div>
              ))}
              <Link
                href="/configuracoes"
                className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:text-primary-hover"
              >
                Ajustar visibilidade
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Competências</CardTitle>
              <CardDescription>Autodeclaradas e validadas por professores.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {skills.length > 0 ? (
                <ul className="space-y-2">
                  {skills.map((skill) => (
                    <li key={skill.id} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] text-ink">
                          {skillLabel(skill.skillKey)}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <Badge variant="neutral">
                            {SKILL_LEVEL_LABELS[skill.level as SkillLevel] ?? skill.level}
                          </Badge>
                          {skill.status === "VALIDATED" ? (
                            <Badge variant="success">Validada</Badge>
                          ) : null}
                        </span>
                      </div>
                      {skill.status === "VALIDATED" && skill.validatedBy ? (
                        <p className="text-[11px] text-ink-faint">
                          Por {skill.validatedBy.displayName}.
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12.5px] leading-relaxed text-ink-faint">
                  Nenhuma competência registrada ainda.
                </p>
              )}
              <Link
                href="/desenvolvimento"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary hover:text-primary-hover"
              >
                Gerenciar competências
              </Link>
            </CardContent>
          </Card>

          <div className="rounded-card border border-line bg-surface-muted/50 p-4">
            <p className="flex items-center gap-2 text-[12px] font-medium text-ink">
              <ShieldCheck className="size-4 text-primary" aria-hidden />
              Dados de nascimento protegidos
            </p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-faint">
              Sua data de nascimento é usada apenas para elegibilidade e proteções de idade. Ela não
              aparece no perfil nem é exposta a empresas.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
