import {
  ArrowLeft,
  ExternalLink,
  FolderCheck,
  FolderOpen,
  GraduationCap,
  MapPin,
  Newspaper,
  ShieldOff,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { FollowButton } from "@/components/social/follow-button";
import { PostCard } from "@/components/social/post-card";
import { ReportMenu } from "@/components/social/report-menu";
import { PageHeader } from "@/components/app/page-header";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
import {
  SKILL_EVIDENCE_KIND_LABELS,
  SKILL_LEVEL_LABELS,
  SKILL_STATUS_LABELS,
  skillLabel,
  type SkillEvidenceKind,
  type SkillLevel,
  type SkillStatus,
} from "@/lib/constants/skills";
import {
  PORTFOLIO_KIND_LABELS,
  type PortfolioKind,
} from "@/lib/constants/portfolio";
import { canSeeField, getFeed, getProfileView } from "@/lib/social";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Perfil" };

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const viewer = await requireUser();
  const { id } = await params;

  const view = await getProfileView(viewer.id, id);
  if (!view) notFound();
  if (view.isOwner) redirect("/perfil");

  if (view.restricted) {
    return (
      <div className="mx-auto max-w-2xl">
        <Link
          href="/explorar"
          className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] text-ink-soft transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Voltar para explorar
        </Link>
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={ShieldOff}
              title="Este perfil é privado"
              description={`${view.user.displayName} escolheu não exibir o perfil para outras pessoas. A conta existe, mas nenhuma informação pessoal é mostrada. Se houver uma publicação pública, ela continua acessível pelo link.`}
              action={<FollowButton targetId={view.user.id} isFollowing={view.isFollowing} />}
              className="border-0 py-4"
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  const posts = await getFeed(viewer.id, { authorId: view.user.id, limit: 10 });
  const roleLabel = ACCOUNT_TYPE_LABELS[view.user.accountType as AccountType] ?? "Conta NEXA";
  const profile = view.profile;
  const showBio = canSeeField(profile.privacy, "bio", false);
  const showInstitution = canSeeField(profile.privacy, "institution", false);
  const showCity = canSeeField(profile.privacy, "city", false);
  const showInterests = canSeeField(profile.privacy, "interests", false);
  const showSkills = canSeeField(profile.privacy, "skills", false);
  const showPortfolio = canSeeField(profile.privacy, "portfolio", false);
  const showProjects = canSeeField(profile.privacy, "projects", false);

  return (
    <div>
      <PageHeader
        eyebrow="Perfil na rede"
        title={view.user.displayName}
        description={[roleLabel, `Na NEXA desde ${formatDate(view.user.createdAt)}`].join(" · ")}
        actions={
          <div className="flex items-center gap-2">
            <FollowButton targetId={view.user.id} isFollowing={view.isFollowing} />
            <ReportMenu targetType="PROFILE" targetId={view.user.id} />
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_318px]">
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-5 sm:pt-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar name={view.user.displayName} size="xl" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] leading-relaxed text-ink-soft">
                    {profile.headline ?? "Sem apresentação curta."}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-ink-faint">
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3.5" aria-hidden />
                      {view.followers} seguidor(es) · {view.following} seguindo
                    </span>
                    {showCity && profile.city ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5" aria-hidden />
                        {profile.city}
                        {profile.state ? `, ${profile.state}` : ""}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {showBio && profile.bio ? (
                <p className="mt-5 border-t border-line pt-4 text-[13px] leading-relaxed text-ink-soft">
                  {profile.bio}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {posts.length > 0 ? (
            posts.map((post) => <PostCard key={post.id} post={post} viewerId={viewer.id} />)
          ) : (
            <EmptyState
              icon={Newspaper}
              title="Nenhuma publicação visível"
              description="Esta pessoa ainda não publicou nada que você possa ver."
            />
          )}
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Formação</CardTitle>
              <CardDescription>Informações marcadas como visíveis.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                  Etapa
                </p>
                <p className="mt-1 text-[13px] text-ink">
                  {showInstitution && profile.educationLevel
                    ? (EDUCATION_LEVEL_LABELS[profile.educationLevel as EducationLevel] ??
                      profile.educationLevel)
                    : "Não informado"}
                </p>
              </div>
              <div>
                <p className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                  Instituição
                </p>
                <p className="mt-1 flex items-start gap-1.5 text-[13px] text-ink">
                  <GraduationCap className="mt-0.5 size-3.5 shrink-0 text-ink-faint" aria-hidden />
                  {showInstitution ? (profile.institution ?? "Não informada") : "Privado"}
                </p>
              </div>
              {showInstitution && profile.course ? (
                <div>
                  <p className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                    Curso
                  </p>
                  <p className="mt-1 text-[13px] text-ink">{profile.course}</p>
                </div>
              ) : null}

              {!showInstitution ? (
                <p className="text-[11.5px] leading-relaxed text-ink-faint">
                  Os dados de formação estão restritos pela configuração de privacidade.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Interesses</CardTitle>
              <CardDescription>
                {showInterests ? "Áreas escolhidas pela pessoa." : "Restritos pela privacidade."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {showInterests && profile.interests.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {profile.interests.map((interest) => (
                    <Badge key={interest} variant="neutral">
                      {interest}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-[12.5px] text-ink-faint">Nenhum interesse visível.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Competências</CardTitle>
              <CardDescription>
                {showSkills
                  ? "Autodeclaradas e validadas por professores."
                  : "Restritas pela privacidade."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {showSkills && view.skills.length > 0 ? (
                <ul className="space-y-2">
                  {view.skills.slice(0, 12).map((skill) => (
                    <li key={skill.id} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[12.5px] text-ink">
                          {skillLabel(skill.skillKey)}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <Badge variant="neutral">
                            {SKILL_LEVEL_LABELS[skill.level as SkillLevel] ?? skill.level}
                          </Badge>
                          <Badge variant={skill.status === "VALIDATED" ? "success" : "neutral"}>
                            {SKILL_STATUS_LABELS[skill.status as SkillStatus] ?? skill.status}
                          </Badge>
                        </span>
                      </div>
                      {skill.status === "VALIDATED" && skill.validatedBy ? (
                        <p className="text-[11px] text-ink-faint">
                          Validada por{" "}
                          <Link
                            href={`/pessoas/${skill.validatedBy.id}`}
                            className="font-medium text-primary hover:text-primary-hover"
                          >
                            {skill.validatedBy.displayName}
                          </Link>
                          {skill.validatedAt ? ` em ${formatDate(skill.validatedAt)}` : ""}.
                        </p>
                      ) : null}
                      {skill.evidences.length > 0 ? (
                        <ul className="mt-1 space-y-0.5">
                          {skill.evidences.slice(0, 3).map((evidence) => (
                            <li key={evidence.id}>
                              <Link
                                href={evidence.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:text-primary-hover"
                              >
                                <ExternalLink className="size-2.5" aria-hidden />
                                {evidence.title}
                              </Link>{" "}
                              <span className="text-[10.5px] text-ink-faint">
                                {SKILL_EVIDENCE_KIND_LABELS[
                                  evidence.kind as SkillEvidenceKind
                                ] ?? evidence.kind}
                              </span>
                            </li>
                          ))}
                          {skill.evidences.length > 3 ? (
                            <li className="text-[10.5px] text-ink-faint">
                              +{skill.evidences.length - 3} outra(s) comprovação(ões)
                            </li>
                          ) : null}
                        </ul>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12.5px] text-ink-faint">
                  {showSkills ? "Nenhuma competência visível." : "Competências restritas."}
                </p>
              )}
              {showSkills && view.skills.length > 0 ? (
                <p className="mt-3 text-[11px] leading-relaxed text-ink-faint">
                  Competências ainda não validadas são identificadas como autodeclaradas.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <FolderOpen className="size-4 text-ink-faint" aria-hidden />
              <div>
                <CardTitle>Portfólio</CardTitle>
                <CardDescription>
                  {showPortfolio
                    ? "Cursos, certificados e conquistas."
                    : "Restrito pela privacidade."}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {showPortfolio && view.portfolio.length > 0 ? (
                <ul className="space-y-3">
                  {view.portfolio.map((item) => (
                    <li key={item.id}>
                      <div className="flex items-start justify-between gap-2">
                        {item.url ? (
                          <Link
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-start gap-1 text-[12.5px] font-medium text-primary hover:text-primary-hover"
                          >
                            {item.title}
                            <ExternalLink className="mt-0.5 size-2.5 shrink-0" aria-hidden />
                          </Link>
                        ) : (
                          <span className="text-[12.5px] font-medium text-ink">{item.title}</span>
                        )}
                        <Badge variant="neutral">
                          {PORTFOLIO_KIND_LABELS[item.kind as PortfolioKind] ?? item.kind}
                        </Badge>
                      </div>
                      {item.issuer || item.completedAt ? (
                        <p className="mt-0.5 text-[11px] text-ink-faint">
                          {[item.issuer, item.completedAt ? formatDate(item.completedAt) : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      ) : null}
                      {item.description ? (
                        <p className="mt-1 line-clamp-3 text-[11.5px] leading-relaxed text-ink-soft">
                          {item.description}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12.5px] text-ink-faint">
                  {showPortfolio ? "Nenhum item no portfólio." : "Itens restritos."}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <FolderCheck className="size-4 text-ink-faint" aria-hidden />
              <div>
                <CardTitle>Projetos concluídos</CardTitle>
                <CardDescription>
                  {showProjects
                    ? "Projetos colaborativos registrados no perfil."
                    : "Restrito pela privacidade."}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {showProjects && view.projects.length > 0 ? (
                <ul className="space-y-3">
                  {view.projects.map((project) => (
                    <li key={project.id}>
                      <Link
                        href={`/projetos/${project.id}`}
                        className="text-[12.5px] font-medium text-primary hover:text-primary-hover"
                      >
                        {project.title}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-ink-faint">
                        {[project.area, project.completedAt ? formatDate(project.completedAt) : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12.5px] text-ink-faint">
                  {showProjects ? "Nenhum projeto concluído." : "Projetos restritos."}
                </p>
              )}
            </CardContent>
          </Card>

          <div className="rounded-card border border-line bg-surface-muted/50 p-4">
            <p className="text-[11px] font-medium text-ink">
              Privacidade do perfil: {VISIBILITY_LABELS[profile.privacy.profile]}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-faint">
              Campos marcados como privados não são enviados para esta página. A verificação acontece
              no servidor, antes de renderizar.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
