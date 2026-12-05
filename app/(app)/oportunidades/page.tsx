import { BadgeCheck, Briefcase, Building2, Filter, Search, ShieldCheck, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { OpportunityCard } from "@/components/opportunities/opportunity-card";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EDUCATION_LEVELS, EDUCATION_LEVEL_LABELS } from "@/lib/constants/domain";
import {
  OPPORTUNITY_CATEGORIES,
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_MODALITIES,
  OPPORTUNITY_MODALITY_LABELS,
} from "@/lib/constants/opportunities";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { evaluateOpportunityEligibility } from "@/lib/opportunities";
import { recommendOpportunities } from "@/lib/opportunities-recommendations";
import { can } from "@/lib/rbac";
import { parseStringArray } from "@/lib/utils";

export const metadata: Metadata = { title: "Oportunidades" };

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    categoria?: string;
    modalidade?: string;
    nivel?: string;
    instituicao?: string;
  }>;
}) {
  const user = await requireUser();
  const params = await searchParams;

  const query = (params.q ?? "").trim().slice(0, 80);
  const category = OPPORTUNITY_CATEGORIES.includes(
    params.categoria as (typeof OPPORTUNITY_CATEGORIES)[number],
  )
    ? (params.categoria as string)
    : "";
  const modality = OPPORTUNITY_MODALITIES.includes(
    params.modalidade as (typeof OPPORTUNITY_MODALITIES)[number],
  )
    ? (params.modalidade as string)
    : "";
  const level = EDUCATION_LEVELS.includes(params.nivel as (typeof EDUCATION_LEVELS)[number])
    ? (params.nivel as string)
    : "";
  const institutionId = (params.instituicao ?? "").trim().slice(0, 40);

  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  const [profile, institution, opportunities] = await Promise.all([
    prisma.profile.findUnique({
      where: { userId: user.id },
      select: { educationLevel: true, interests: true, knowledgeAreas: true },
    }),
    institutionId
      ? prisma.organization.findFirst({
          where: { id: institutionId, status: "APPROVED" },
          select: { legalName: true },
        })
      : Promise.resolve(null),
    prisma.opportunity.findMany({
      where: {
        status: "PUBLISHED",
        hiddenAt: null,
        deadline: { gte: startOfToday },
        ...(category ? { category } : {}),
        ...(modality ? { modality } : {}),
        ...(level ? { educationLevels: { contains: level } } : {}),
        ...(institutionId ? { organizationId: institutionId } : {}),
        ...(query
          ? {
              OR: [
                { title: { contains: query } },
                { description: { contains: query } },
                { organization: { legalName: { contains: query } } },
              ],
            }
          : {}),
      },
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
      orderBy: { deadline: "asc" },
      take: 60,
    }),
  ]);

  const ids = opportunities.map((opportunity) => opportunity.id);
  const [savedRows, appliedRows, savedCategoryRows, appliedCategoryRows] = await Promise.all([
    ids.length > 0
      ? prisma.savedOpportunity.findMany({
          where: { userId: user.id, opportunityId: { in: ids } },
          select: { opportunityId: true },
        })
      : Promise.resolve([]),
    ids.length > 0
      ? prisma.opportunityApplication.findMany({
          where: { userId: user.id, opportunityId: { in: ids }, status: "APPLIED" },
          select: { opportunityId: true },
        })
      : Promise.resolve([]),
    prisma.savedOpportunity.findMany({
      where: { userId: user.id },
      select: { opportunity: { select: { category: true } } },
      take: 100,
    }),
    prisma.opportunityApplication.findMany({
      where: { userId: user.id, status: "APPLIED" },
      select: { opportunity: { select: { category: true } } },
      take: 100,
    }),
  ]);
  const savedIds = new Set(savedRows.map((row) => row.opportunityId));
  const appliedIds = new Set(appliedRows.map((row) => row.opportunityId));

  const eligibilityProfile = {
    birthDate: user.birthDate,
    educationLevel: profile?.educationLevel ?? null,
  };
  const canPublish = can(user, "opportunity.publish");

  const hasFilters = Boolean(query || category || modality || level || institutionId);
  const followedCategories = [
    ...new Set(
      [...savedCategoryRows, ...appliedCategoryRows].map(
        (row) => row.opportunity.category,
      ),
    ),
  ];
  const recommendations = hasFilters
    ? []
    : recommendOpportunities(
        {
          birthDate: user.birthDate,
          educationLevel: profile?.educationLevel ?? null,
          interests: parseStringArray(profile?.interests),
          knowledgeAreas: parseStringArray(profile?.knowledgeAreas),
          followedCategories,
        },
        opportunities,
        { limit: 3 },
      );

  return (
    <div>
      <PageHeader
        eyebrow="Conexões reais"
        title="Oportunidades"
        description="Estágios, bolsas, olimpíadas, cursos, eventos e programas publicados por organizações verificadas."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/instituicoes"
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              <Building2 className="size-3.5" aria-hidden />
              Instituições
            </Link>
            <Link
              href="/oportunidades/acompanhar"
              className={buttonStyles({ variant: "secondary", size: "sm" })}
            >
              Acompanhar
            </Link>
            {canPublish ? (
              <Link href="/oportunidades/gerenciar" className={buttonStyles({ size: "sm" })}>
                <Briefcase className="size-3.5" aria-hidden />
                Gerenciar
              </Link>
            ) : null}
          </div>
        }
      />

      <Card className="mb-5">
        <CardContent className="py-4 sm:py-5">
          <form action="/oportunidades" method="get" className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-faint"
                aria-hidden
              />
              <Input
                name="q"
                defaultValue={query}
                placeholder="Buscar por título, descrição ou organização"
                aria-label="Buscar oportunidades"
                className="pl-10"
                maxLength={80}
              />
            </div>
            <div className="sm:w-44">
              <Select name="categoria" defaultValue={category} aria-label="Filtrar por categoria">
                <option value="">Todas as categorias</option>
                {OPPORTUNITY_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {OPPORTUNITY_CATEGORY_LABELS[value]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:w-40">
              <Select name="modalidade" defaultValue={modality} aria-label="Filtrar por modalidade">
                <option value="">Todas as modalidades</option>
                {OPPORTUNITY_MODALITIES.map((value) => (
                  <option key={value} value={value}>
                    {OPPORTUNITY_MODALITY_LABELS[value]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="sm:w-52">
              <Select name="nivel" defaultValue={level} aria-label="Filtrar por escolaridade">
                <option value="">Toda escolaridade</option>
                {EDUCATION_LEVELS.map((value) => (
                  <option key={value} value={value}>
                    {EDUCATION_LEVEL_LABELS[value]}
                  </option>
                ))}
              </Select>
            </div>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[0.625rem] bg-primary px-5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
            >
              <Filter className="size-4" aria-hidden />
              Filtrar
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px] text-ink-faint">
            <Badge variant="neutral">{opportunities.length} publicada(s)</Badge>
            {institution ? (
              <Link
                href="/oportunidades"
                className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 font-medium text-primary transition-colors hover:bg-primary/15"
              >
                <Building2 className="size-3" aria-hidden />
                {institution.legalName} · limpar filtro
              </Link>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="size-3.5 text-primary" aria-hidden />
              Somente organizações aprovadas publicam.
            </span>
            <span className="inline-flex items-center gap-1">
              <BadgeCheck className="size-3.5 text-primary" aria-hidden />
              Elegibilidade por idade e escolaridade é conferida no servidor.
            </span>
          </div>
        </CardContent>
      </Card>

      {!hasFilters ? (
        <section className="mb-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[13px] font-semibold tracking-[0.08em] text-ink-faint uppercase">
              <Sparkles className="size-3.5 text-primary" aria-hidden />
              Recomendadas para você
            </h2>
            <span className="text-[11.5px] text-ink-faint">
              A partir dos seus interesses, escolaridade e histórico
            </span>
          </div>

          {recommendations.length === 0 ? (
            <p className="rounded-card border border-dashed border-line px-4 py-4 text-[12px] leading-relaxed text-ink-soft">
              Ainda não há recomendações com base no seu perfil. Complete os{" "}
              <Link href="/configuracoes" className="font-medium text-primary hover:text-primary-hover">
                interesses e a escolaridade
              </Link>{" "}
              para que a NEXA consiga comparar seu perfil com as oportunidades abertas. Nada é
              sugerido por sorteio.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-3">
              {recommendations.map(({ opportunity, reasons }) => (
                <div key={opportunity.id} className="space-y-2">
                  <OpportunityCard
                    opportunity={opportunity}
                    saved={savedIds.has(opportunity.id)}
                  />
                  <p className="rounded-[0.5rem] bg-surface-muted/70 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-ink-soft">
                    {reasons.join(" ")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          {opportunities.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={hasFilters ? "Nada encontrado com esses filtros" : "Nenhuma oportunidade publicada ainda"}
              description={
                hasFilters
                  ? "Tente outro termo ou remova um dos filtros."
                  : "Quando uma organização verificada publicar uma oportunidade com prazo em aberto, ela aparece aqui. Nada é exibido como exemplo."
              }
              action={
                canPublish ? (
                  <Link href="/oportunidades/gerenciar" className={buttonStyles({ size: "sm" })}>
                    Verificar organização
                  </Link>
                ) : undefined
              }
            />
          ) : (
            opportunities.map((opportunity) => {
              const eligibility = evaluateOpportunityEligibility(
                eligibilityProfile,
                opportunity,
              );
              return (
                <OpportunityCard
                  key={opportunity.id}
                  opportunity={opportunity}
                  saved={savedIds.has(opportunity.id)}
                  reasons={appliedIds.has(opportunity.id) ? [] : eligibility.reasons}
                />
              );
            })
          )}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardContent className="space-y-3 py-5 text-[12px] leading-relaxed text-ink-soft">
              <p className="text-[13px] font-semibold text-ink">Como funcionam as oportunidades</p>
              <p>
                Empresas e universidades enviam os dados da organização para análise. Só depois da
                aprovação da equipe NEXA elas publicam.
              </p>
              <p>
                A candidatura é registrada na NEXA e coloca o prazo no seu calendário. Não há envio
                automático de currículo ou de dados de contato.
              </p>
              <p className="text-ink-faint">
                A verificação confirma a origem da publicação, não avalia a qualidade do programa.
              </p>
            </CardContent>
          </Card>

          {canPublish ? (
            <Card>
              <CardContent className="space-y-3 py-5">
                <p className="text-[13px] font-semibold text-ink">Sua organização</p>
                <p className="text-[12px] leading-relaxed text-ink-soft">
                  Envie ou acompanhe a verificação e publique oportunidades.
                </p>
                <Link
                  href="/oportunidades/gerenciar"
                  className={buttonStyles({ variant: "secondary", size: "sm" })}
                >
                  Abrir painel da organização
                </Link>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-5 text-[12px] leading-relaxed text-ink-soft">
                Sua conta acompanha oportunidades. Publicar é restrito a empresas e universidades
                verificadas.
              </CardContent>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
