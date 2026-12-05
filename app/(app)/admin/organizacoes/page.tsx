import { Building2, ExternalLink, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { OrganizationDocuments } from "@/components/opportunities/organization-documents";
import { OrganizationReviewForm } from "@/components/opportunities/organization-review-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { can } from "@/lib/rbac";
import { formatDate, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Organizações" };

export default async function AdminOrganizationsPage() {
  const user = await requireUser();
  if (!can(user, "admin.review")) notFound();

  const [pending, reviewed] = await Promise.all([
    prisma.organization.findMany({
      where: { status: "PENDING" },
      include: {
        owner: { select: { id: true, displayName: true, email: true } },
        documents: { orderBy: { createdAt: "desc" } },
      },
      orderBy: { updatedAt: "asc" },
      take: 100,
    }),
    prisma.organization.findMany({
      where: { status: { not: "PENDING" } },
      include: {
        owner: { select: { displayName: true } },
        reviewedBy: { select: { displayName: true } },
      },
      orderBy: { reviewedAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="Equipe NEXA"
        title="Organizações"
        description="Fila de verificação de empresas e universidades. Só organizações aprovadas publicam oportunidades."
        actions={
          <Badge variant={pending.length > 0 ? "warning" : "success"}>
            {pending.length} em análise
          </Badge>
        }
      />

      <div className="space-y-5">
        {pending.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="Nenhuma organização aguardando análise"
            description="Quando uma conta de empresa ou universidade enviar os dados para verificação, ela aparece aqui. A decisão gera notificação e registro de auditoria."
          />
        ) : (
          pending.map((organization) => (
            <Card key={organization.id}>
              <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                <div>
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    <Building2 className="size-4 text-primary" aria-hidden />
                    {organization.legalName}
                  </CardTitle>
                  <CardDescription>
                    {organization.owner.displayName} · {organization.owner.email} · enviada{" "}
                    {timeAgo(organization.updatedAt)}
                  </CardDescription>
                </div>
                <Badge variant="neutral">Em análise</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-[0.625rem] border border-line bg-surface-muted/50 p-3.5 text-[12.5px] leading-relaxed text-ink-soft">
                  <p className="whitespace-pre-line">{organization.description}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-3 text-[11.5px] text-ink-faint">
                    <span>
                      {[organization.city, organization.state].filter(Boolean).join(" · ") ||
                        "Local não informado"}
                    </span>
                    {organization.website ? (
                      <Link
                        href={organization.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:text-primary-hover"
                      >
                        <ExternalLink className="size-3" aria-hidden />
                        {organization.website}
                      </Link>
                    ) : (
                      <span>Sem site informado</span>
                    )}
                  </p>
                </div>

                <OrganizationDocuments documents={organization.documents} mode="staff" />

                <OrganizationReviewForm organizationId={organization.id} />
              </CardContent>
            </Card>
          ))
        )}

        {reviewed.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Últimas decisões</CardTitle>
              <CardDescription>Histórico recente de verificação.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-line">
                {reviewed.map((organization) => (
                  <li
                    key={organization.id}
                    className="flex flex-wrap items-center gap-2 py-2.5 text-[12px]"
                  >
                    <Badge variant={organization.status === "APPROVED" ? "success" : "danger"}>
                      {organization.status === "APPROVED" ? "Aprovada" : "Não aprovada"}
                    </Badge>
                    <span className="font-medium text-ink">{organization.legalName}</span>
                    <span className="text-ink-faint">
                      por {organization.reviewedBy?.displayName ?? "conta removida"} ·{" "}
                      {organization.reviewedAt
                        ? formatDate(organization.reviewedAt)
                        : "—"}
                    </span>
                    {organization.reviewNote ? (
                      <span className="w-full text-[11.5px] text-ink-faint">
                        “{organization.reviewNote}”
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
