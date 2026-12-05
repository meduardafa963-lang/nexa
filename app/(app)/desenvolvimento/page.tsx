import {
  ExternalLink,
  FileText,
  FolderOpen,
  Layers,
  Target,
  Trash2,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { removePortfolioItemAction } from "@/app/actions/portfolio";
import { removeSkillEvidenceAction, removeUserSkillAction } from "@/app/actions/skills";
import { PageHeader } from "@/components/app/page-header";
import { PortfolioForm } from "@/components/portfolio/portfolio-form";
import { SkillEvidenceForm } from "@/components/skills/skill-evidence-form";
import { SkillForm } from "@/components/skills/skill-form";
import { SkillValidationForm } from "@/components/skills/skill-validation-form";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  SKILL_EVIDENCE_KIND_LABELS,
  SKILL_LEVEL_LABELS,
  SKILL_STATUS_LABELS,
  skillArea,
  skillLabel,
  type SkillEvidenceKind,
  type SkillLevel,
  type SkillStatus,
} from "@/lib/constants/skills";
import {
  PORTFOLIO_KINDS,
  PORTFOLIO_KIND_LABELS,
  type PortfolioKind,
} from "@/lib/constants/portfolio";
import { profileCompleteness, toProfileData } from "@/lib/profile";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Meu desenvolvimento" };

function levelVariant(level: string): "neutral" | "brand" | "success" {
  if (level === "ADVANCED") return "success";
  if (level === "INTERMEDIATE") return "brand";
  return "neutral";
}

export default async function DevelopmentPage() {
  const user = await requireUser();
  const [profile, skills, validations, teachers, portfolio] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id } }),
    prisma.userSkill.findMany({
      where: { userId: user.id },
      include: {
        validatedBy: { select: { id: true, displayName: true } },
        evidences: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.skillValidation.findMany({
      where: { userSkill: { userId: user.id } },
      include: { teacher: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({
      where: {
        accountType: "TEACHER",
        status: "ACTIVE",
        id: { not: user.id },
        onboardingCompletedAt: { not: null },
      },
      select: {
        id: true,
        displayName: true,
        profile: { select: { institution: true, headline: true } },
      },
      orderBy: { displayName: "asc" },
      take: 100,
    }),
    prisma.portfolioItem.findMany({
      where: { userId: user.id },
      orderBy: [{ completedAt: "desc" }, { createdAt: "desc" }],
    }),
  ]);
  const data = toProfileData(profile);
  const { percent } = profileCompleteness(data);
  const validatedCount = skills.filter((skill) => skill.status === "VALIDATED").length;

  const validationsBySkill = new Map<string, typeof validations>();
  for (const validation of validations) {
    const group = validationsBySkill.get(validation.userSkillId);
    if (group) group.push(validation);
    else validationsBySkill.set(validation.userSkillId, [validation]);
  }

  const groups = new Map<string, (typeof skills)[number][]>();
  for (const skill of skills) {
    const area = skillArea(skill.skillKey);
    const group = groups.get(area);
    if (group) group.push(skill);
    else groups.set(area, [skill]);
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="Seu percurso"
        title="Meu desenvolvimento"
        description="Competências, portfólio, currículo, projetos e metas em um só lugar."
      />

      <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Perfil", value: `${percent}%`, hint: "Completude das informações básicas" },
            {
              label: "Competências",
              value: String(skills.length),
              hint: skills.length === 1 ? "Registrada por você" : "Registradas por você",
            },
            {
              label: "Validadas",
              value: String(validatedCount),
              hint: validatedCount === 1 ? "Por professor convidado" : "Por professores convidados",
            },
            {
              label: "Portfólio",
              value: String(portfolio.length),
              hint: portfolio.length === 1 ? "Item registrado" : "Itens registrados",
            },
          ].map((item) => (
            <Card key={item.label}>
              <CardContent className="pt-5 sm:pt-6">
                <p className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                  {item.label}
                </p>
                <p className="mt-1 font-display text-3xl tracking-[-0.02em] text-ink">{item.value}</p>
                <p className="mt-1 text-[11.5px] text-ink-faint">{item.hint}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Layers className="size-4 text-primary" aria-hidden />
              <div>
                <CardTitle>Passaporte de competências</CardTitle>
                <CardDescription>
                  Registro estruturado, com nível e visibilidade controlada no perfil.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {skills.length === 0 ? (
                <EmptyState
                  icon={Layers}
                  title="Nenhuma competência registrada"
                  description="Escolha uma competência do catálogo e informe seu nível. Você poderá atualizar o nível ou remover depois."
                  className="border-0 px-0 py-2"
                />
              ) : (
                <div className="space-y-5">
                  {Array.from(groups.entries()).map(([area, items]) => (
                    <section key={area}>
                      <h3 className="mb-2 text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                        {area}
                      </h3>
                      <ul className="divide-y divide-line">
                        {items.map((skill) => {
                          const skillValidations = validationsBySkill.get(skill.id) ?? [];
                          const pending = skillValidations.filter(
                            (validation) => validation.status === "PENDING",
                          );
                          return (
                            <li key={skill.id} className="flex items-start gap-3 py-3 first:pt-0">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-[13.5px] font-medium text-ink">
                                    {skillLabel(skill.skillKey)}
                                  </p>
                                  <Badge variant={levelVariant(skill.level)}>
                                    {SKILL_LEVEL_LABELS[skill.level as SkillLevel] ?? skill.level}
                                  </Badge>
                                  <Badge
                                    variant={skill.status === "VALIDATED" ? "success" : "neutral"}
                                  >
                                    {SKILL_STATUS_LABELS[skill.status as SkillStatus] ?? skill.status}
                                  </Badge>
                                </div>
                                {skill.description ? (
                                  <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                                    {skill.description}
                                  </p>
                                ) : null}
                                {skill.status === "VALIDATED" && skill.validatedBy ? (
                                  <p className="mt-1.5 text-[11.5px] text-ink-faint">
                                    Validada por{" "}
                                    <Link
                                      href={`/pessoas/${skill.validatedById}`}
                                      className="font-medium text-primary hover:text-primary-hover"
                                    >
                                      {skill.validatedBy.displayName}
                                    </Link>
                                    {skill.validatedAt
                                      ? ` em ${formatDate(skill.validatedAt)}`
                                      : ""}
                                    {"."}
                                  </p>
                                ) : null}
                                {pending.length > 0 ? (
                                  <p className="mt-1.5 text-[11.5px] text-ink-faint">
                                    Convite pendente para{" "}
                                    {pending
                                      .map((validation) => validation.teacher.displayName)
                                      .join(", ")}
                                    .
                                  </p>
                                ) : null}

                                {skill.evidences.length > 0 ? (
                                  <ul className="mt-2 space-y-1.5">
                                    {skill.evidences.map((evidence) => (
                                      <li
                                        key={evidence.id}
                                        className="flex flex-wrap items-center gap-2 text-[11.5px]"
                                      >
                                        <Link
                                          href={evidence.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 font-medium text-primary hover:text-primary-hover"
                                        >
                                          <ExternalLink className="size-3" aria-hidden />
                                          {evidence.title}
                                        </Link>
                                        <span className="text-ink-faint">
                                          {SKILL_EVIDENCE_KIND_LABELS[
                                            evidence.kind as SkillEvidenceKind
                                          ] ?? evidence.kind}
                                        </span>
                                        <ConfirmSubmit
                                          action={removeSkillEvidenceAction}
                                          hidden={{ evidenceId: evidence.id }}
                                          message={`Remover a comprovação “${evidence.title}”?`}
                                          className="px-1.5 py-0.5 text-[11px]"
                                        >
                                          <Trash2 className="size-3" aria-hidden />
                                          Remover comprovação
                                        </ConfirmSubmit>
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}

                                <SkillEvidenceForm skillId={skill.id} />
                              </div>

                              <ConfirmSubmit
                                action={removeUserSkillAction}
                                hidden={{ skillId: skill.id }}
                                message={`Remover ${skillLabel(skill.skillKey)} do seu passaporte?`}
                              >
                                <Trash2 className="size-3.5" aria-hidden />
                                Remover
                              </ConfirmSubmit>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
            <SkillForm />

            <Card>
              <CardHeader>
                <CardTitle>Validação por professor</CardTitle>
                <CardDescription>Convide um professor para validar.</CardDescription>
              </CardHeader>
              <CardContent>
                <SkillValidationForm
                  skills={skills
                    .filter((skill) => skill.status !== "VALIDATED")
                    .map((skill) => ({
                      id: skill.id,
                      label: skillLabel(skill.skillKey),
                      levelLabel:
                        SKILL_LEVEL_LABELS[skill.level as SkillLevel] ?? skill.level,
                    }))}
                  teachers={teachers.map((teacher) => ({
                    id: teacher.id,
                    name: teacher.displayName,
                    hint: teacher.profile?.institution ?? teacher.profile?.headline ?? null,
                  }))}
                />
                <p className="mt-3 border-t border-line pt-3 text-[11px] leading-relaxed text-ink-faint">
                  Sem a validação, a competência permanece autodeclarada e assim é exibida. Alterar
                  o nível reinicia as validações.
                </p>
              </CardContent>
            </Card>
          </aside>
        </div>

        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <FolderOpen className="size-4 text-primary" aria-hidden />
            <div>
              <CardTitle>Portfólio</CardTitle>
              <CardDescription>
                Cursos, certificados e conquistas que mostram seu percurso.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
              <div>
                {portfolio.length === 0 ? (
                  <EmptyState
                    icon={FolderOpen}
                    title="Portfólio vazio"
                    description="Adicione um curso concluído, um certificado ou uma conquista. Você pode remover depois."
                    className="border-0 px-0 py-2"
                  />
                ) : (
                  <div className="space-y-5">
                    {PORTFOLIO_KINDS.map((kind) => {
                      const items = portfolio.filter((item) => item.kind === kind);
                      if (items.length === 0) return null;
                      return (
                        <section key={kind}>
                          <h3 className="mb-2 text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                            {PORTFOLIO_KIND_LABELS[kind]}
                          </h3>
                          <ul className="divide-y divide-line">
                            {items.map((item) => (
                              <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-[13.5px] font-medium text-ink">{item.title}</p>
                                    <Badge variant="brand">
                                      {PORTFOLIO_KIND_LABELS[item.kind as PortfolioKind] ??
                                        item.kind}
                                    </Badge>
                                  </div>
                                  {item.issuer || item.completedAt ? (
                                    <p className="mt-1 text-[11.5px] text-ink-faint">
                                      {[item.issuer, item.completedAt ? formatDate(item.completedAt) : null]
                                        .filter(Boolean)
                                        .join(" · ")}
                                    </p>
                                  ) : null}
                                  {item.description ? (
                                    <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">
                                      {item.description}
                                    </p>
                                  ) : null}
                                  {item.url ? (
                                    <Link
                                      href={item.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="mt-1 inline-flex items-center gap-1 text-[11.5px] font-medium text-primary hover:text-primary-hover"
                                    >
                                      <ExternalLink className="size-3" aria-hidden />
                                      Abrir comprovação
                                    </Link>
                                  ) : null}
                                </div>

                                <ConfirmSubmit
                                  action={removePortfolioItemAction}
                                  hidden={{ itemId: item.id }}
                                  message={`Remover “${item.title}” do portfólio?`}
                                >
                                  <Trash2 className="size-3.5" aria-hidden />
                                  Remover
                                </ConfirmSubmit>
                              </li>
                            ))}
                          </ul>
                        </section>
                      );
                    })}
                  </div>
                )}
              </div>

              <PortfolioForm />
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-5 sm:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Objetivos atuais</CardTitle>
                <CardDescription>Definidos no seu onboarding.</CardDescription>
              </div>
              <Target className="size-4 text-ink-faint" aria-hidden />
            </CardHeader>
            <CardContent>
              {data.goals.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {data.goals.map((goal) => (
                    <li key={goal}>
                      <Badge variant="brand">{goal}</Badge>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[13px] text-ink-faint">
                  Nenhum objetivo selecionado.{" "}
                  <Link href="/perfil" className="font-medium text-primary hover:text-primary-hover">
                    Adicionar
                  </Link>
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Currículo</CardTitle>
                <CardDescription>Gerado com seus dados, com PDF.</CardDescription>
              </div>
              <FileText className="size-4 text-ink-faint" aria-hidden />
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[12.5px] leading-relaxed text-ink-soft">
                Seu currículo reúne perfil, competências, portfólio e projetos concluídos. Edite o
                objetivo, escolha as seções e baixe o PDF. Nenhuma experiência é inventada.
              </p>
              <Link href="/curriculo" className={buttonStyles({ variant: "secondary", size: "sm" })}>
                <FileText className="size-3.5" aria-hidden />
                Abrir gerador
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
