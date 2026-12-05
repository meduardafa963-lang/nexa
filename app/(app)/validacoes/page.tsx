import { BadgeCheck, ClipboardCheck, History } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/app/page-header";
import { ValidationDecisionForm } from "@/components/skills/validation-decision-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import {
  SKILL_LEVEL_LABELS,
  skillArea,
  skillLabel,
  type SkillLevel,
} from "@/lib/constants/skills";
import { prisma } from "@/lib/db";
import { can } from "@/lib/rbac";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Validações de competências" };

export default async function ValidationsPage() {
  const user = await requireUser();
  if (!can(user, "competency.validate")) notFound();

  const [pending, recent] = await Promise.all([
    prisma.skillValidation.findMany({
      where: { teacherId: user.id, status: "PENDING" },
      include: {
        userSkill: {
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                profile: { select: { institution: true, headline: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
      take: 100,
    }),
    prisma.skillValidation.findMany({
      where: { teacherId: user.id, status: { not: "PENDING" } },
      include: {
        userSkill: {
          include: { user: { select: { id: true, displayName: true } } },
        },
      },
      orderBy: { respondedAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="Professor"
        title="Validações de competências"
        description="Convites de estudantes que pediram sua avaliação. A decisão registra seu nome e fica visível no passaporte da pessoa."
        actions={<Badge variant={pending.length > 0 ? "warning" : "success"}>{pending.length} pendente(s)</Badge>}
      />

      <div className="space-y-5">
        {pending.length === 0 ? (
          <EmptyState
            icon={ClipboardCheck}
            title="Nenhum convite pendente"
            description="Quando um estudante convidar você para validar uma competência, o pedido aparece aqui. Nenhum convite é criado sozinho."
          />
        ) : (
          pending.map((validation) => {
            const student = validation.userSkill.user;
            const area = skillArea(validation.userSkill.skillKey);
            return (
              <Card key={validation.id}>
                <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                  <div>
                    <CardTitle className="flex flex-wrap items-center gap-2">
                      {skillLabel(validation.userSkill.skillKey)}
                      <Badge variant="brand">
                        {SKILL_LEVEL_LABELS[validation.userSkill.level as SkillLevel] ??
                          validation.userSkill.level}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      {area} · convite de{" "}
                      <Link
                        href={`/pessoas/${student.id}`}
                        className="font-medium text-primary hover:text-primary-hover"
                      >
                        {student.displayName}
                      </Link>{" "}
                      · {timeAgo(validation.createdAt)}
                    </CardDescription>
                  </div>
                  <BadgeCheck className="size-5 shrink-0 text-primary" aria-hidden />
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-[0.625rem] border border-line bg-surface-muted/50 p-3.5 text-[12.5px] leading-relaxed text-ink-soft">
                    <p>
                      <span className="font-medium text-ink">Perfil: </span>
                      {student.profile?.institution ?? student.profile?.headline ?? "Sem formação informada."}
                    </p>
                    {validation.userSkill.description ? (
                      <p className="mt-2">
                        <span className="font-medium text-ink">Como desenvolveu: </span>
                        {validation.userSkill.description}
                      </p>
                    ) : null}
                    {validation.message ? (
                      <p className="mt-2 border-t border-line pt-2">
                        <span className="font-medium text-ink">Mensagem da pessoa: </span>
                        “{validation.message}”
                      </p>
                    ) : null}
                  </div>

                  <ValidationDecisionForm validationId={validation.id} />
                </CardContent>
              </Card>
            );
          })
        )}

        {recent.length > 0 ? (
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0">
              <History className="size-4 text-ink-faint" aria-hidden />
              <div>
                <CardTitle>Decisões recentes</CardTitle>
                <CardDescription>As últimas 10 respostas que você enviou.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-line">
                {recent.map((validation) => (
                  <li key={validation.id} className="flex flex-wrap items-center gap-2 py-2.5 text-[12px]">
                    <Badge variant={validation.status === "APPROVED" ? "success" : "neutral"}>
                      {validation.status === "APPROVED" ? "Validada" : "Recusada"}
                    </Badge>
                    <span className="text-ink-soft">
                      {skillLabel(validation.userSkill.skillKey)} ·{" "}
                      {validation.userSkill.user.displayName}
                    </span>
                    <span className="text-ink-faint">
                      {validation.respondedAt ? timeAgo(validation.respondedAt) : "—"}
                    </span>
                    {validation.note ? (
                      <span className="w-full text-[11.5px] text-ink-faint">“{validation.note}”</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        <div className="rounded-card border border-line bg-surface-muted/50 p-4">
          <p className="flex items-center gap-2 text-[12px] font-medium text-ink">
            <BadgeCheck className="size-4 text-primary" aria-hidden />
            O que muda ao validar
          </p>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-faint">
            A competência passa de “Autodeclarada” para “Validada” no passaporte e no perfil
            público, com seu nome como professor responsável. Você pode adicionar uma observação;
            ela fica visível para o estudante. Recusar não altera o nível nem remove a competência.
          </p>
        </div>
      </div>
    </div>
  );
}
