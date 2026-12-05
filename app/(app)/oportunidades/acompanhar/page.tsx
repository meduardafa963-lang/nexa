import { ArrowLeft, Bookmark, Briefcase } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { withdrawApplicationAction } from "@/app/actions/opportunities";
import { PageHeader } from "@/components/app/page-header";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  evaluateOpportunityEligibility,
  isOpportunityOpen,
} from "@/lib/opportunities";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Acompanhar oportunidades" };

export default async function OpportunityTrackingPage() {
  const user = await requireUser();

  const [profile, applications, saved] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: user.id }, select: { educationLevel: true } }),
    prisma.opportunityApplication.findMany({
      where: { userId: user.id },
      include: { opportunity: { include: { organization: { select: { legalName: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.savedOpportunity.findMany({
      where: { userId: user.id, opportunity: { hiddenAt: null } },
      include: {
        opportunity: {
          select: {
            id: true,
            title: true,
            description: true,
            category: true,
            modality: true,
            location: true,
            educationLevels: true,
            minAge: true,
            maxAge: true,
            deadline: true,
            status: true,
            organization: { select: { legalName: true, status: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const eligibilityProfile = {
    birthDate: user.birthDate,
    educationLevel: profile?.educationLevel ?? null,
  };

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
        eyebrow="Seu acompanhamento"
        title="Candidaturas e oportunidades salvas"
        description="Registros privados: só você vê esta lista. Os prazos das candidaturas ativas ficam no seu calendário."
      />

      <div className="space-y-6">
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-semibold tracking-[0.08em] text-ink-faint uppercase">
              Suas candidaturas
            </h2>
            <span className="text-[11.5px] text-ink-faint">{applications.length}</span>
          </div>

          {applications.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="Nenhuma candidatura registrada"
              description="Abra uma oportunidade compatível com seu perfil e registre a candidatura. O prazo entra automaticamente no calendário."
              action={
                <Link href="/oportunidades" className={buttonStyles({ size: "sm" })}>
                  Ver oportunidades
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {applications.map((application) => {
                const active = application.status === "APPLIED";
                const open = isOpportunityOpen(application.opportunity);
                return (
                  <Card key={application.id}>
                    <CardContent className="py-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          {application.opportunity.hiddenAt ? (
                            <span className="text-[13.5px] font-semibold text-ink-soft">
                              {application.opportunity.title}
                            </span>
                          ) : (
                            <Link
                              href={`/oportunidades/${application.opportunity.id}`}
                              className="text-[13.5px] font-semibold text-ink transition-colors hover:text-primary"
                            >
                              {application.opportunity.title}
                            </Link>
                          )}
                          <p className="text-[11.5px] text-ink-faint">
                            {application.opportunity.organization.legalName} · prazo em{" "}
                            {formatDate(application.opportunity.deadline)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={active ? "success" : "neutral"}>
                            {active ? "Ativa" : "Retirada"}
                          </Badge>
                          {!open ? <Badge variant="warning">Fora do prazo</Badge> : null}
                          {application.opportunity.hiddenAt ? (
                            <Badge variant="danger">Oculta pela moderação</Badge>
                          ) : null}
                        </div>
                      </div>

                      {application.message ? (
                        <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
                          “{application.message}”
                        </p>
                      ) : null}

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <span className="text-[11px] text-ink-faint">
                          Registrada em {formatDate(application.createdAt)}
                        </span>
                        {active ? (
                          <ConfirmSubmit
                            action={withdrawApplicationAction}
                            hidden={{ opportunityId: application.opportunity.id }}
                            message="Retirar sua candidatura? O prazo sairá do seu calendário."
                            className="border border-line px-3 py-1 text-[11.5px] text-danger hover:bg-danger/10"
                          >
                            Retirar candidatura
                          </ConfirmSubmit>
                        ) : null}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-semibold tracking-[0.08em] text-ink-faint uppercase">
              Oportunidades salvas
            </h2>
            <span className="text-[11.5px] text-ink-faint">{saved.length}</span>
          </div>

          {saved.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="Nada salvo ainda"
              description="Use o botão Salvar em uma oportunidade para consultá-la depois. Salvar não registra candidatura."
            />
          ) : (
            <div className="space-y-3">
              {saved.map((entry) => {
                const eligibility = evaluateOpportunityEligibility(
                  eligibilityProfile,
                  entry.opportunity,
                );
                return (
                  <OpportunityCard
                    key={entry.id}
                    opportunity={entry.opportunity}
                    saved
                    reasons={eligibility.reasons}
                  />
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
