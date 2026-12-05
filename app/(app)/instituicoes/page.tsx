import { Building2, ExternalLink, MapPin, Search, Briefcase } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Instituições" };

/**
 * Institution directory. Only organizations the platform team approved are
 * listed; each entry links to the opportunities it has open right now.
 */
export default async function InstitutionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireUser();
  const params = await searchParams;
  const query = (params.q ?? "").trim().slice(0, 80);

  const now = new Date();
  const startOfToday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );

  const institutions = await prisma.organization.findMany({
    where: {
      status: "APPROVED",
      ...(query
        ? {
            OR: [
              { legalName: { contains: query } },
              { description: { contains: query } },
              { city: { contains: query } },
              { state: { contains: query } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      legalName: true,
      description: true,
      website: true,
      city: true,
      state: true,
      updatedAt: true,
      _count: {
        select: {
          opportunities: {
            where: { status: "PUBLISHED", hiddenAt: null, deadline: { gte: startOfToday } },
          },
        },
      },
    },
    orderBy: { legalName: "asc" },
    take: 60,
  });

  return (
    <div>
      <PageHeader
        eyebrow="Quem publica na NEXA"
        title="Instituições"
        description="Empresas e universidades verificadas pela equipe NEXA. A verificação confirma a origem da publicação, não avalia a qualidade dos programas."
        actions={<Badge variant="neutral">{institutions.length} verificada(s)</Badge>}
      />

      <Card className="mb-5">
        <CardContent className="py-4 sm:py-5">
          <form action="/instituicoes" method="get" className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-faint"
                aria-hidden
              />
              <Input
                name="q"
                defaultValue={query}
                placeholder="Buscar por nome, descrição, cidade ou estado"
                aria-label="Buscar instituições"
                className="pl-10"
                maxLength={80}
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-[0.625rem] bg-primary px-5 text-sm font-medium text-on-primary transition-colors hover:bg-primary-hover"
            >
              <Search className="size-4" aria-hidden />
              Buscar
            </button>
          </form>
        </CardContent>
      </Card>

      {institutions.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={query ? "Nenhuma instituição encontrada" : "Nenhuma instituição verificada ainda"}
          description={
            query
              ? "Tente outro termo ou busque apenas por parte do nome."
              : "Quando a equipe NEXA aprovar a verificação de uma empresa ou universidade, ela aparece aqui com as oportunidades em aberto."
          }
          action={
            <Link href="/oportunidades" className={buttonStyles({ size: "sm" })}>
              Ver oportunidades
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {institutions.map((institution) => {
            const location = [institution.city, institution.state].filter(Boolean).join(" · ");
            return (
              <Card key={institution.id}>
                <CardHeader className="space-y-1">
                  <CardTitle className="flex items-start gap-2">
                    <Building2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span>{institution.legalName}</span>
                  </CardTitle>
                  <CardDescription>
                    Verificada em {formatDate(institution.updatedAt)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="line-clamp-4 text-[12.5px] leading-relaxed text-ink-soft">
                    {institution.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-ink-faint">
                    {location ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3" aria-hidden />
                        {location}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="size-3" aria-hidden />
                      {institution._count.opportunities} oportunidade(s) em aberto
                    </span>
                    {institution.website ? (
                      <Link
                        href={institution.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:text-primary-hover"
                      >
                        <ExternalLink className="size-3" aria-hidden />
                        Site
                      </Link>
                    ) : null}
                  </div>

                  <Link
                    href={`/oportunidades?instituicao=${institution.id}`}
                    className={buttonStyles({ variant: "secondary", size: "sm" })}
                  >
                    Ver oportunidades desta instituição
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
