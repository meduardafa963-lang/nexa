import { FolderKanban, LockKeyhole, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { ProjectForm } from "@/components/projects/project-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import {
  PROJECT_STATUS_LABELS,
  type ProjectStatus,
} from "@/lib/constants/projects";
import { prisma } from "@/lib/db";
import { can } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Projetos" };

const statusVariant: Record<ProjectStatus, "neutral" | "brand" | "success"> = {
  OPEN: "neutral",
  IN_PROGRESS: "brand",
  COMPLETED: "success",
};

type ProjectListItem = {
  id: string;
  title: string;
  description: string;
  area: string | null;
  status: string;
  completedAt: Date | null;
  createdAt: Date;
  owner: { id: string; displayName: string };
  members: { userId: string }[];
  tasks: { done: boolean }[];
};

function ProjectCard({ project, isMine }: { project: ProjectListItem; isMine: boolean }) {
  const done = project.tasks.filter((task) => task.done).length;
  const status = project.status as ProjectStatus;

  return (
    <Card>
      <CardContent className="py-4 sm:py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/projetos/${project.id}`}
              className="text-[14.5px] font-semibold text-ink transition-colors hover:text-primary"
            >
              {project.title}
            </Link>
            <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-ink-soft">
              {project.description}
            </p>
          </div>
          <Badge variant={statusVariant[status]}>{PROJECT_STATUS_LABELS[status]}</Badge>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11.5px] text-ink-faint">
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" aria-hidden />
            {project.members.length} participante(s)
          </span>
          {project.tasks.length > 0 ? (
            <span>
              {done}/{project.tasks.length} tarefa(s) concluída(s)
            </span>
          ) : (
            <span>Sem tarefas ainda</span>
          )}
          {project.area ? <Badge variant="neutral">{project.area}</Badge> : null}
          {isMine ? <Badge variant="brand">Você participa</Badge> : null}
        </div>

        <p className="mt-2 text-[11px] text-ink-faint">
          Criado por {project.owner.displayName}
          {project.completedAt
            ? ` · concluído em ${formatDate(project.completedAt)}`
            : ` · ${formatDate(project.createdAt)}`}
        </p>
      </CardContent>
    </Card>
  );
}

export default async function ProjectsPage() {
  const user = await requireUser();
  const canCreate = can(user, "project.create");

  const projects = await prisma.project.findMany({
    select: {
      id: true,
      title: true,
      description: true,
      area: true,
      status: true,
      completedAt: true,
      createdAt: true,
      owner: { select: { id: true, displayName: true } },
      members: { select: { userId: true } },
      tasks: { select: { done: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 60,
  });

  const mine = projects.filter((project) =>
    project.members.some((member) => member.userId === user.id),
  );
  const others = projects.filter(
    (project) => !project.members.some((member) => member.userId === user.id),
  );

  return (
    <div>
      <PageHeader
        eyebrow="Colaboração"
        title="Projetos"
        description="Junte pessoas em torno de um objetivo, organize tarefas e marcos, compartilhe arquivos privados e registre a conclusão no perfil de quem participou."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[13px] font-semibold tracking-[0.08em] text-ink-faint uppercase">
                Seus projetos
              </h2>
              <span className="text-[11.5px] text-ink-faint">{mine.length}</span>
            </div>
            {mine.length === 0 ? (
              <EmptyState
                icon={FolderKanban}
                title="Você ainda não participa de projetos"
                description="Crie um projeto ou entre em um projeto aberto para acompanhar tarefas e prazos junto com outras pessoas."
              />
            ) : (
              <div className="space-y-3">
                {mine.map((project) => (
                  <ProjectCard key={project.id} project={project} isMine />
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-[13px] font-semibold tracking-[0.08em] text-ink-faint uppercase">
                Descobrir projetos
              </h2>
              <span className="text-[11.5px] text-ink-faint">{others.length}</span>
            </div>
            {others.length === 0 ? (
              <p className="rounded-card border border-dashed border-line px-4 py-5 text-[12.5px] text-ink-faint">
                Nenhum outro projeto por aqui ainda. Projetos concluídos continuam listados para
                consulta.
              </p>
            ) : (
              <div className="space-y-3">
                {others.map((project) => (
                  <ProjectCard key={project.id} project={project} isMine={false} />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          {canCreate ? (
            <ProjectForm />
          ) : (
            <Card>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-surface-muted text-ink-faint">
                  <LockKeyhole className="size-4" aria-hidden />
                </span>
                <div>
                  <CardTitle>Criação restrita</CardTitle>
                  <CardDescription>Estudantes e professores criam projetos.</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-[12.5px] leading-relaxed text-ink-soft">
                  Seu tipo de conta pode acompanhar projetos e receber pessoas, mas a criação é
                  feita por estudantes e professores na NEXA.
                </p>
              </CardContent>
            </Card>
          )}

          <div className="rounded-card border border-line bg-surface-muted/50 p-4">
            <p className="text-[12px] font-medium text-ink">Como funcionam os projetos</p>
            <ul className="mt-2 space-y-1.5 text-[11.5px] leading-relaxed text-ink-faint">
              <li>Qualquer pessoa autenticada vê a descrição e pode entrar enquanto o projeto não termina.</li>
              <li>Tarefas, marcos, prazos e arquivos ficam visíveis apenas para participantes.</li>
              <li>Arquivos são privados: o download exige participação e não há link público.</li>
              <li>Só quem criou o projeto pode concluí-lo; a conclusão aparece no perfil de todos os participantes.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
