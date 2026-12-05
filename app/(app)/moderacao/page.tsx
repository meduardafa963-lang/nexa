import { ExternalLink, ShieldAlert, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { deleteCommunityMessageAction } from "@/app/actions/communities";
import { deleteCommentAction, deletePostAction } from "@/app/actions/social";
import { PageHeader } from "@/components/app/page-header";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { OpportunityModerationForm } from "@/components/moderation/opportunity-moderation-form";
import { ReportDecisionForm } from "@/components/moderation/report-decision-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import {
  REPORT_REASON_LABELS,
  REPORT_TARGET_LABELS,
  type ReportReason,
  type ReportTargetType,
} from "@/lib/constants/social";
import { prisma } from "@/lib/db";
import { can } from "@/lib/rbac";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Moderação" };

type TargetInfo = {
  label: string;
  text: string;
  href: string | null;
  remove: {
    action:
      | typeof deletePostAction
      | typeof deleteCommentAction
      | typeof deleteCommunityMessageAction;
    type: "POST" | "COMMENT" | "COMMUNITY_MESSAGE";
    id: string;
  } | null;
  moderate: { id: string; hidden: boolean } | null;
};

async function describeTarget(targetType: string, targetId: string): Promise<TargetInfo> {
  if (targetType === "POST") {
    const post = await prisma.post.findUnique({
      where: { id: targetId },
      include: {
        author: { select: { displayName: true } },
        community: { select: { slug: true, name: true } },
      },
    });
    if (!post)
      return {
        label: "Publicação removida",
        text: "O conteúdo já não existe.",
        href: null,
        remove: null,
        moderate: null,
      };
    return {
      label: `Publicação de ${post.author.displayName}`,
      text: post.title ? `${post.title} — ${post.body}` : post.body,
      href: `/publicacao/${post.id}`,
      remove: post.deletedAt ? null : { action: deletePostAction, type: "POST", id: post.id },
      moderate: null,
    };
  }

  if (targetType === "COMMENT") {
    const comment = await prisma.comment.findUnique({
      where: { id: targetId },
      include: { author: { select: { displayName: true } }, post: { select: { id: true } } },
    });
    if (!comment)
      return {
        label: "Comentário removido",
        text: "O conteúdo já não existe.",
        href: null,
        remove: null,
        moderate: null,
      };
    return {
      label: `Comentário de ${comment.author.displayName}`,
      text: comment.body,
      href: `/publicacao/${comment.post.id}#comentarios`,
      remove: comment.deletedAt
        ? null
        : { action: deleteCommentAction, type: "COMMENT", id: comment.id },
      moderate: null,
    };
  }

  if (targetType === "COMMUNITY_MESSAGE") {
    const message = await prisma.communityMessage.findUnique({
      where: { id: targetId },
      include: {
        author: { select: { displayName: true } },
        community: { select: { slug: true, name: true } },
      },
    });
    if (!message) {
      return {
        label: "Mensagem removida",
        text: "O conteúdo já não existe.",
        href: null,
        remove: null,
        moderate: null,
      };
    }
    return {
      label: `Mensagem de ${message.author.displayName} em ${message.community.name}`,
      text: message.body,
      href: `/comunidades/${message.community.slug}#mensagem-${message.id}`,
      remove: message.deletedAt
        ? null
        : {
            action: deleteCommunityMessageAction,
            type: "COMMUNITY_MESSAGE" as const,
            id: message.id,
          },
      moderate: null,
    };
  }

  if (targetType === "PROFILE") {
    const user = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, displayName: true },
    });
    return user
      ? {
          label: `Perfil de ${user.displayName}`,
          text: "Denúncia sobre comportamento no perfil ou nas interações.",
          href: `/pessoas/${user.id}`,
          remove: null,
          moderate: null,
        }
      : {
          label: "Perfil não encontrado",
          text: "A conta já não existe.",
          href: null,
          remove: null,
          moderate: null,
        };
  }

  if (targetType === "OPPORTUNITY") {
    const opportunity = await prisma.opportunity.findUnique({
      where: { id: targetId },
      select: {
        id: true,
        title: true,
        description: true,
        hiddenAt: true,
        hiddenReason: true,
        organization: { select: { legalName: true } },
      },
    });
    if (!opportunity)
      return {
        label: "Oportunidade removida",
        text: "O anúncio já não existe.",
        href: null,
        remove: null,
        moderate: null,
      };
    return {
      label: `Oportunidade de ${opportunity.organization.legalName}`,
      text: opportunity.hiddenAt
        ? `${opportunity.title} — oculta desde a decisão de moderação.${
            opportunity.hiddenReason ? ` Motivo: ${opportunity.hiddenReason}` : ""
          }`
        : opportunity.title,
      href: `/oportunidades/${opportunity.id}`,
      remove: null,
      moderate: { id: opportunity.id, hidden: Boolean(opportunity.hiddenAt) },
    };
  }

  const community = await prisma.community.findUnique({
    where: { id: targetId },
    select: { name: true, slug: true, description: true },
  });
  return community
    ? {
        label: `Comunidade ${community.name}`,
        text: community.description,
        href: `/comunidades/${community.slug}`,
        remove: null,
        moderate: null,
      }
    : {
        label: "Comunidade não encontrada",
        text: "O espaço já não existe.",
        href: null,
        remove: null,
        moderate: null,
      };
}

export default async function ModerationPage() {
  const user = await requireUser();
  if (!can(user, "admin.review")) notFound();

  const [openReports, reviewedReports] = await Promise.all([
    prisma.report.findMany({
      where: { status: "OPEN" },
      include: { reporter: { select: { id: true, displayName: true } } },
      orderBy: { createdAt: "asc" },
      take: 100,
    }),
    prisma.report.findMany({
      where: { status: { not: "OPEN" } },
      include: {
        reporter: { select: { displayName: true } },
        resolvedBy: { select: { displayName: true } },
      },
      orderBy: { resolvedAt: "desc" },
      take: 10,
    }),
  ]);

  const withTargets = await Promise.all(
    openReports.map(async (report) => ({
      report,
      target: await describeTarget(report.targetType, report.targetId),
    })),
  );

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="Equipe NEXA"
        title="Moderação"
        description="Fila de denúncias registradas por pessoas usuárias. Decisões ficam registradas na auditoria."
        actions={<Badge variant={openReports.length > 0 ? "warning" : "success"}>{openReports.length} aberta(s)</Badge>}
      />

      <div className="space-y-5">
        {withTargets.length === 0 ? (
          <EmptyState
            icon={ShieldAlert}
            title="Nenhuma denúncia em aberto"
            description="Quando alguém denunciar uma publicação, comentário, perfil ou comunidade, ela aparece aqui para análise."
          />
        ) : (
          withTargets.map(({ report, target }) => (
            <Card key={report.id}>
              <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                <div>
                  <CardTitle className="flex flex-wrap items-center gap-2">
                    {REPORT_REASON_LABELS[report.reason as ReportReason] ?? report.reason}
                    <Badge variant="danger">
                      {REPORT_TARGET_LABELS[report.targetType as ReportTargetType] ??
                        report.targetType}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Denúncia de {report.reporter?.displayName ?? "conta removida"} ·{" "}
                    {timeAgo(report.createdAt)}
                  </CardDescription>
                </div>
                {target.href ? (
                  <Link
                    href={target.href}
                    className="inline-flex shrink-0 items-center gap-1.5 text-[12px] text-primary hover:text-primary-hover"
                  >
                    Abrir
                    <ExternalLink className="size-3.5" aria-hidden />
                  </Link>
                ) : null}
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-[0.625rem] border border-line bg-surface-muted/50 p-3.5">
                  <p className="text-[11px] font-semibold tracking-[0.06em] text-ink-faint uppercase">
                    {target.label}
                  </p>
                  <p className="mt-1 line-clamp-4 whitespace-pre-line text-[12.5px] leading-relaxed text-ink-soft">
                    {target.text}
                  </p>
                  {report.details ? (
                    <p className="mt-2 border-t border-line pt-2 text-[12px] leading-relaxed text-ink-soft">
                      <span className="font-medium text-ink">Detalhes enviados:</span>{" "}
                      {report.details}
                    </p>
                  ) : null}
                </div>

                {target.moderate ? (
                  <OpportunityModerationForm
                    opportunityId={target.moderate.id}
                    hidden={target.moderate.hidden}
                  />
                ) : null}

                {target.remove ? (
                  <ConfirmSubmit
                    action={target.remove.action}
                    hidden={
                      target.remove.type === "POST"
                        ? { postId: target.remove.id }
                        : target.remove.type === "COMMENT"
                          ? { commentId: target.remove.id }
                          : { messageId: target.remove.id }
                    }
                    message="Remover o conteúdo denunciado? A pessoa autora será notificada."
                    className="border border-line px-3 py-1.5 text-[12px] text-danger hover:bg-danger/10"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    Remover conteúdo
                  </ConfirmSubmit>
                ) : null}

                <ReportDecisionForm reportId={report.id} />
              </CardContent>
            </Card>
          ))
        )}

        {reviewedReports.length > 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Últimas decisões</CardTitle>
              <CardDescription>Histórico recente da fila.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-line">
                {reviewedReports.map((report) => (
                  <li key={report.id} className="flex flex-wrap items-center gap-2 py-2.5 text-[12px]">
                    <Badge variant={report.status === "RESOLVED" ? "success" : "neutral"}>
                      {report.status === "RESOLVED" ? "Resolvida" : "Arquivada"}
                    </Badge>
                    <span className="text-ink-soft">
                      {REPORT_REASON_LABELS[report.reason as ReportReason] ?? report.reason} ·{" "}
                      {REPORT_TARGET_LABELS[report.targetType as ReportTargetType] ??
                        report.targetType}
                    </span>
                    <span className="text-ink-faint">
                      por {report.resolvedBy?.displayName ?? "conta removida"} ·{" "}
                      {report.resolvedAt ? timeAgo(report.resolvedAt) : "—"}
                    </span>
                    {report.resolutionNote ? (
                      <span className="w-full text-[11.5px] text-ink-faint">
                        “{report.resolutionNote}”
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
