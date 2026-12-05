import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  Building2,
  CalendarClock,
  ExternalLink,
  GraduationCap,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  toggleSaveOpportunityAction,
  withdrawApplicationAction,
} from "@/app/actions/opportunities";
import { PageHeader } from "@/components/app/page-header";
import { ApplyForm } from "@/components/opportunities/apply-form";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { ReportMenu } from "@/components/social/report-menu";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_MODALITY_LABELS,
  type OpportunityCategory,
  type OpportunityModality,
} from "@/lib/constants/opportunities";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { can } from "@/lib/rbac";
import {
  educationLevelsLabel,
  evaluateOpportunityEligibility,
  isOpportunityOpen,
  parseEducationLevels,
} from "@/lib/opportunities";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const opportunity = await prisma.opportunity.findUnique({
    where: { id },
    select: { title: true },
  });
  return { title: opportunity?.title ?? "Oportunidade" };
}

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const opportunity = await prisma.opportunity.findUnique({
    where: { id },
    include: {
      organization: {
        select: {
          ownerId: true,
          legalName: true,
          description: true,
          website: true,
          city: true,
          state: true,
          status: true,
        },
      },
    },
  });

  if (!opportunity) notFound();

  const isOwner = opportunity.organization.ownerId === user.id;
  const isModerator = can(user, "admin.review");
  if (opportunity.hiddenAt && !isOwner && !isModerator) notFound();

  const [profile, saved, application] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id }, select: { educationLevel: true } }),
    prisma.savedOpportunity.findUnique({
      where: { opportunityId_userId: { opportunityId: opportunity.id, userId: user.id } },
      select: { id: true },
    }),
    prisma.opportunityApplication.findUnique({
      where: { opportunityId_userId: { opportunityId: opportunity.id, userId: user.id } },
      select: { status: true, message: true, createdAt: true },
    }),
  ]);

  const open = isOpportunityOpen(opportunity);
  const eligibility = evaluateOpportunityEligibility(
    { birthDate: user.birthDate, educationLevel: profile?.educationLevel ?? null },
    opportunity,
  );
  const levels = parseEducationLevels(opportunity.educationLevels);
  const category = opportunity.category as OpportunityCategory;
  const modality = opportunity.modality as OpportunityModality;
  const applied = application?.status === "APPLIED";

  return (
    <div className="max-w-4xl">
      <Link
        href="/oportunidades"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-ink-faint transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        Voltar para oportunidades
      </Link>

      <PageHeader
        eyebrow={OPPORTUNITY_CATEGORY_LABELS[category] ?? category}
        title={opportunity.title}
        description={`Publicada por ${opportunity.organization.legalName}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!isOwner && !opportunity.hiddenAt ? (
              <ReportMenu targetType="OPPORTUNITY" targetId={opportunity.id} />
            ) : null}
            <form action={toggleSaveOpportunityAction}>
              <input type="hidden" name="opportunityId" value={opportunity.id} />
              <Button type="submit" size="sm" variant="secondary">
                {saved ? (
                  <>
                    <BookmarkCheck className="size-4 text-primary" aria-hidden />
                    Salva
                  </>
                ) : (
                  <>
                    <Bookmark className="size-4" aria-hidden />
                    Salvar
                  </>
                )}
              </Button>
            </form>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card>
            <CardContent className="space-y-4 py-5 sm:py-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="brand">{OPPORTUNITY_CATEGORY_LABELS[category] ?? category}</Badge>
                <Badge variant="neutral">
                  {OPPORTUNITY_MODALITY_LABELS[modality] ?? modality}
                </Badge>
                {opportunity.organization.status === "APPROVED" ? (
                  <Badge variant="success">
                    <BadgeCheck className="size-3" aria-hidden />
                    Organização verificada
                  </Badge>
                ) : null}
                {!open ? <Badge variant="warning">Fora do prazo</Badge> : null}
                {opportunity.hiddenAt ? <Badge variant="danger">Oculta pela moderação</Badge> : null}
              </div>

              <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
                {opportunity.description}
              </p>

              <dl className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
                <div>
                  <dt className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                    Prazo
                  </dt>
                  <dd className="mt-0.5 inline-flex items-center gap-1.5 text-[12.5px] text-ink">
                    <CalendarClock className="size-3.5 text-primary" aria-hidden />
                    {formatDate(opportunity.deadline)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                    Local
                  </dt>
                  <dd className="mt-0.5 inline-flex items-center gap-1.5 text-[12.5px] text-ink">
                    <MapPin className="size-3.5 text-primary" aria-hidden />
                    {opportunity.location ?? "Não informado"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                    Escolaridade
                  </dt>
                  <dd className="mt-0.5 inline-flex items-start gap-1.5 text-[12.5px] text-ink">
                    <GraduationCap className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
                    {educationLevelsLabel(levels)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                    Idade
                  </dt>
                  <dd className="mt-0.5 text-[12.5px] text-ink">
                    {opportunity.minAge === null && opportunity.maxAge === null
                      ? "Sem restrição informada"
                      : `${opportunity.minAge ?? "—"} a ${opportunity.maxAge ?? "—"} anos`}
                  </dd>
                </div>
              </dl>

              {opportunity.requirements ? (
                <div className="border-t border-line pt-4">
                  <p className="text-[10.5px] font-semibold tracking-[0.1em] text-ink-faint uppercase">
                    Requisitos informados pela organização
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-[12.5px] leading-relaxed text-ink-soft">
                    {opportunity.requirements}
                  </p>
                </div>
              ) : null}

              {applied ? (
                <div className="border-t border-line pt-4">
                  <ConfirmSubmit
                    action={withdrawApplicationAction}
                    hidden={{ opportunityId: opportunity.id }}
                    message="Retirar sua candidatura? O prazo desta oportunidade sairá do seu calendário."
                    className="border border-line px-3 py-1.5 text-[12px] text-danger hover:bg-danger/10"
                  >
                    Retirar candidatura
                  </ConfirmSubmit>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {isOwner ? (
            <>
              {opportunity.hiddenAt ? (
                <Alert variant="warning" title="Anúncio oculto pela moderação">
                  A oportunidade saiu da lista pública e não recebe novas candidaturas.{" "}
                  {opportunity.hiddenReason ? `Motivo: ${opportunity.hiddenReason}` : null} As
                  candidaturas já registradas continuam no painel.{" "}
                  <Link href="/oportunidades/gerenciar" className="font-medium text-primary">
                    Abrir painel da organização
                  </Link>
                  .
                </Alert>
              ) : null}
              <Alert variant="info" title="Esta oportunidade é da sua organização">
                Você acompanha as candidaturas em{" "}
                <Link href="/oportunidades/gerenciar" className="font-medium text-primary">
                  Gerenciar oportunidades
                </Link>
                . Não é possível se candidatar ao próprio anúncio.
              </Alert>
            </>
          ) : opportunity.hiddenAt ? (
            <Alert variant="warning" title="Anúncio em análise pela moderação">
              Esta oportunidade não está disponível para novas candidaturas enquanto a equipe NEXA
              analisa a denúncia.
            </Alert>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Candidatura</CardTitle>
                <CardDescription>
                  O registro é interno à NEXA e adiciona o prazo ao seu calendário.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ApplyForm
                  opportunityId={opportunity.id}
                  eligible={eligibility.eligible}
                  reasons={eligibility.reasons}
                  applied={applied}
                />
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Building2 className="size-4 text-primary" aria-hidden />
              <div>
                <CardTitle>{opportunity.organization.legalName}</CardTitle>
                <CardDescription>
                  {opportunity.organization.status === "APPROVED"
                    ? "Organização verificada pela equipe NEXA."
                    : "Organização não verificada."}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-[12px] leading-relaxed text-ink-soft">
              <p>{opportunity.organization.description}</p>
              {opportunity.organization.city || opportunity.organization.state ? (
                <p className="text-ink-faint">
                  {[opportunity.organization.city, opportunity.organization.state]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
              {opportunity.organization.website ? (
                <Link
                  href={opportunity.organization.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:text-primary-hover"
                >
                  <ExternalLink className="size-3" aria-hidden />
                  Site da organização
                </Link>
              ) : null}
            </CardContent>
          </Card>

          <div className="rounded-card border border-line bg-surface-muted/50 p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink">
              <ShieldCheck className="size-3.5 text-primary" aria-hidden />
              O que a verificação significa
            </p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-ink-faint">
              A equipe NEXA confirma que a organização existe e responde pela publicação. Isso não
              é uma avaliação da qualidade do programa nem uma garantia de vaga.
            </p>
          </div>

          {application ? (
            <Card>
              <CardHeader>
                <CardTitle>Sua candidatura</CardTitle>
                <CardDescription>
                  Registrada em {formatDate(application.createdAt)}.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-[12px] leading-relaxed text-ink-soft">
                <Badge variant={applied ? "success" : "neutral"}>
                  {applied ? "Ativa" : "Retirada"}
                </Badge>
                {application.message ? (
                  <p className="whitespace-pre-line text-ink-faint">“{application.message}”</p>
                ) : null}
                <Link
                  href="/oportunidades/acompanhar"
                  className={buttonStyles({ variant: "secondary", size: "sm" })}
                >
                  Ver acompanhamento
                </Link>
              </CardContent>
            </Card>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
