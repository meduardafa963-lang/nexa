import { BadgeCheck, Briefcase, Building2, CalendarClock, Power, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { toggleOpportunityStatusAction } from "@/app/actions/opportunities";
import { PageHeader } from "@/components/app/page-header";
import { OpportunityForm } from "@/components/opportunities/opportunity-form";
import { OrganizationDocuments } from "@/components/opportunities/organization-documents";
import { OrganizationForm } from "@/components/opportunities/organization-form";
import { Badge } from "@/components/ui/badge";
import { Button, buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  APPLICATION_STATUS_LABELS,
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_STATUS_LABELS,
  ORGANIZATION_STATUS_LABELS,
  type ApplicationStatus,
  type OpportunityCategory,
  type OpportunityStatus,
  type OrganizationStatus,
} from "@/lib/constants/opportunities";
import { can } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Gerenciar oportunidades" };

const organizationVariant: Record<OrganizationStatus, "neutral" | "success" | "danger"> = {
  PENDING: "neutral",
  APPROVED: "success",
  REJECTED: "danger",
};

export default async function ManageOpportunitiesPage() {
  const user = await requireUser();
  if (!can(user, "opportunity.publish")) notFound();

  const organization = await prisma.organization.findUnique({
    where: { ownerId: user.id },
    include: {
      documents: { orderBy: { createdAt: "desc" } },
      opportunities: {
        include: {
          applications: {
            include: { user: { select: { id: true, displayName: true } } },
            orderBy: { createdAt: "asc" },
          },
          _count: { select: { saves: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const status = organization?.status as OrganizationStatus | undefined;

  return (
    <div>
      <PageHeader
        eyebrow="Sua organização"
        title="Gerenciar oportunidades"
        description="Verificação da organização, publicação de oportunidades e acompanhamento das candidaturas recebidas."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {organization ? (
              <Badge variant={status ? organizationVariant[status] : "neutral"}>
                {status ? ORGANIZATION_STATUS_LABELS[status] ?? status : "Sem análise"}
              </Badge>
            ) : (
              <Badge variant="neutral">Não verificada</Badge>
            )}
            <Link href="/oportunidades" className={buttonStyles({ variant: "secondary", size: "sm" })}>
              Ver página pública
            </Link>
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section>
            <h2 className="mb-3 text-[13px] font-semibold tracking-[0.08em] text-ink-faint uppercase">
              Suas oportunidades
            </h2>

            {!organization?.opportunities.length ? (
              <EmptyState
                icon={Briefcase}
                title="Nenhuma oportunidade publicada"
                description={
                  status === "APPROVED"
                    ? "Use o formulário ao lado para publicar a primeira. Ela aparece imediatamente na lista de oportunidades."
                    : "Depois que a organização for aprovada, o formulário de publicação fica disponível aqui."
                }
              />
            ) : (
              <div className="space-y-3">
                {organization.opportunities.map((opportunity) => {
                  const category = opportunity.category as OpportunityCategory;
                  const opportunityStatus = opportunity.status as OpportunityStatus;
                  const applied = opportunity.applications.filter(
                    (application) => application.status === "APPLIED",
                  );
                  return (
                    <Card key={opportunity.id}>
                      <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/oportunidades/${opportunity.id}`}
                              className="text-[14px] font-semibold text-ink transition-colors hover:text-primary"
                            >
                              {opportunity.title}
                            </Link>
                            <Badge
                              variant={opportunityStatus === "PUBLISHED" ? "success" : "neutral"}
                            >
                              {OPPORTUNITY_STATUS_LABELS[opportunityStatus] ?? opportunity.status}
                            </Badge>
                            <Badge variant="brand">
                              {OPPORTUNITY_CATEGORY_LABELS[category] ?? category}
                            </Badge>
                            {opportunity.hiddenAt ? (
                              <Badge variant="danger">Oculta pela moderação</Badge>
                            ) : null}
                          </div>
                          <CardDescription className="mt-1">
                            Prazo em {formatDate(opportunity.deadline)} ·{" "}
                            {opportunity._count.saves} salva(s) · {applied.length} candidatura(s)
                          </CardDescription>
                        </div>

                        <form action={toggleOpportunityStatusAction} className="shrink-0">
                          <input type="hidden" name="opportunityId" value={opportunity.id} />
                          <Button type="submit" size="sm" variant="secondary">
                            <Power className="size-3.5" aria-hidden />
                            {opportunity.status === "PUBLISHED" ? "Encerrar" : "Reabrir"}
                          </Button>
                        </form>
                      </CardHeader>

                      <CardContent>
                        {opportunity.hiddenAt ? (
                          <p className="mb-3 rounded-[0.625rem] border border-danger/30 bg-danger/5 px-3 py-2 text-[11.5px] leading-relaxed text-ink-soft">
                            Ocultada pela moderação
                            {opportunity.hiddenReason ? `: ${opportunity.hiddenReason}` : "."} O
                            anúncio não aparece na lista pública nem recebe novas candidaturas; as
                            candidaturas já registradas continuam aqui.
                          </p>
                        ) : null}
                        {applied.length === 0 ? (
                          <p className="text-[12px] text-ink-faint">
                            Nenhuma candidatura registrada ainda.
                          </p>
                        ) : (
                          <ul className="divide-y divide-line">
                            {applied.map((application) => (
                              <li key={application.id} className="py-2.5 first:pt-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link
                                    href={`/pessoas/${application.user.id}`}
                                    className="text-[12.5px] font-medium text-ink hover:text-primary"
                                  >
                                    {application.user.displayName}
                                  </Link>
                                  <Badge variant="success">
                                    {APPLICATION_STATUS_LABELS[
                                      application.status as ApplicationStatus
                                    ] ?? application.status}
                                  </Badge>
                                  <span className="text-[11px] text-ink-faint">
                                    {formatDate(application.createdAt)}
                                  </span>
                                </div>
                                {application.message ? (
                                  <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-ink-soft">
                                    “{application.message}”
                                  </p>
                                ) : null}
                              </li>
                            ))}
                          </ul>
                        )}
                        <p className="mt-3 border-t border-line pt-2 text-[11px] leading-relaxed text-ink-faint">
                          A NEXA mostra apenas nome público e a mensagem da candidatura. Não há
                          envio de currículo, e-mail ou telefone.
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <Building2 className="size-4 text-primary" aria-hidden />
              <div>
                <CardTitle>Sobre a verificação</CardTitle>
                <CardDescription>Decisão manual, registrada em auditoria.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-[12px] leading-relaxed text-ink-soft">
              <p>
                A equipe NEXA confere o nome oficial, a descrição e o site antes de aprovar. Uma
                organização não aprovada pode corrigir os dados e reenviar.
              </p>
              <p className="text-ink-faint">
                A verificação não é uma avaliação do programa e não garante vaga. Contas de
                empresa e universidade não recebem o selo automaticamente.
              </p>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          {status === "APPROVED" ? (
            <>
              <Card>
                <CardHeader className="flex-row items-center gap-2 space-y-0">
                  <Building2 className="size-4 text-primary" aria-hidden />
                  <div>
                    <CardTitle>{organization?.legalName}</CardTitle>
                    <CardDescription className="flex items-center gap-1.5">
                      <BadgeCheck className="size-3.5 text-success" aria-hidden />
                      Organização verificada
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-[12px] leading-relaxed text-ink-soft">
                  <p>{organization?.description}</p>
                  {organization?.website ? (
                    <a
                      href={organization.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex font-medium text-primary hover:text-primary-hover"
                    >
                      {organization.website}
                    </a>
                  ) : null}
                  <p className="text-ink-faint">
                    Os dados da organização são mantidos pela equipe NEXA depois da aprovação.
                  </p>
                </CardContent>
              </Card>
              <OpportunityForm />
            </>
          ) : (
            <>
              <OrganizationForm
                organization={
                  organization
                    ? {
                        legalName: organization.legalName,
                        description: organization.description,
                        website: organization.website ?? "",
                        city: organization.city ?? "",
                        state: organization.state ?? "",
                        status: organization.status,
                        reviewNote: organization.reviewNote,
                      }
                    : null
                }
              />

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BadgeCheck className="size-4 text-ink-faint" aria-hidden />
                    Publicação bloqueada
                  </CardTitle>
                  <CardDescription>Disponível após a aprovação.</CardDescription>
                </CardHeader>
                <CardContent className="text-[12px] leading-relaxed text-ink-soft">
                  O formulário de publicação aparece aqui quando a organização estiver verificada.
                  Nenhuma oportunidade é publicada sem aprovação.
                </CardContent>
              </Card>
            </>
          )}

          {organization ? (
            <OrganizationDocuments
              documents={organization.documents}
              mode="owner"
              canUpload={status !== "APPROVED"}
            />
          ) : null}

          <div className="rounded-card border border-line bg-surface-muted/50 p-4">
            <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink">
              <Users className="size-3.5 text-primary" aria-hidden />
              Candidaturas
            </p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-ink-faint">
              Cada candidatura registra o prazo no calendário da pessoa. Retirar a candidatura
              remove o item do calendário, mas o registro permanece no seu histórico.
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-ink-faint">
              <CalendarClock className="size-3.5" aria-hidden />
              Encerrar uma oportunidade impede novas candidaturas.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
