import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Circle,
  Download,
  Flag,
  FolderCheck,
  ListTodo,
  LockKeyhole,
  LogOut,
  Paperclip,
  Trash2,
  UserMinus,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  completeProjectAction,
  deleteProjectAction,
  joinProjectAction,
  leaveProjectAction,
  removeProjectFileAction,
  removeProjectMemberAction,
  removeProjectMilestoneAction,
  removeProjectTaskAction,
  toggleProjectMilestoneAction,
  toggleProjectTaskAction,
} from "@/app/actions/projects";
import { PageHeader } from "@/components/app/page-header";
import { ProjectFileForm } from "@/components/projects/project-file-form";
import { ProjectMilestoneForm } from "@/components/projects/project-milestone-form";
import { ProjectTaskForm } from "@/components/projects/project-task-form";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import {
  PROJECT_MEMBER_ROLE_LABELS,
  PROJECT_STATUS_LABELS,
  type ProjectMemberRole,
  type ProjectStatus,
} from "@/lib/constants/projects";
import { prisma } from "@/lib/db";
import { can } from "@/lib/rbac";
import { formatFileSize } from "@/lib/storage/project-files";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Projeto" };

const statusVariant: Record<ProjectStatus, "neutral" | "brand" | "success"> = {
  OPEN: "neutral",
  IN_PROGRESS: "brand",
  COMPLETED: "success",
};

const dueDateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatDueDate(date: Date | null): string {
  return date ? dueDateFormatter.format(date) : "Sem prazo";
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    select: {
      id: true,
      ownerId: true,
      title: true,
      description: true,
      area: true,
      status: true,
      completedAt: true,
      createdAt: true,
      owner: { select: { id: true, displayName: true, accountType: true } },
      members: {
        select: {
          id: true,
          userId: true,
          role: true,
          joinedAt: true,
          user: { select: { id: true, displayName: true, accountType: true } },
        },
        orderBy: { joinedAt: "asc" },
      },
      tasks: {
        select: { id: true, title: true, done: true, dueAt: true, createdAt: true },
        orderBy: [{ done: "asc" }, { createdAt: "asc" }],
      },
      milestones: {
        select: {
          id: true,
          title: true,
          description: true,
          done: true,
          dueAt: true,
          createdAt: true,
        },
        orderBy: [{ done: "asc" }, { createdAt: "asc" }],
      },
      files: {
        select: {
          id: true,
          name: true,
          mimeType: true,
          size: true,
          createdAt: true,
          uploader: { select: { id: true, displayName: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!project) notFound();

  const status = project.status as ProjectStatus;
  const currentMember = project.members.find((member) => member.userId === user.id);
  const isOwner = project.ownerId === user.id;
  const canJoin =
    !currentMember && status !== "COMPLETED" && can(user, "project.join");
  const canSeeTasks = Boolean(currentMember);
  const canManageTasks = Boolean(currentMember) && status !== "COMPLETED";
  const doneTasks = project.tasks.filter((task) => task.done).length;
  const progress = project.tasks.length > 0 ? (doneTasks / project.tasks.length) * 100 : 0;
  const doneMilestones = project.milestones.filter((milestone) => milestone.done).length;

  return (
    <div>
      <Link
        href="/projetos"
        className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] text-ink-soft transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Voltar para projetos
      </Link>

      <PageHeader
        eyebrow={project.area ?? "Projeto colaborativo"}
        title={project.title}
        description={`Criado por ${project.owner.displayName} em ${formatDate(project.createdAt)}`}
        actions={<Badge variant={statusVariant[status]}>{PROJECT_STATUS_LABELS[status]}</Badge>}
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Sobre o projeto</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-[13px] leading-relaxed text-ink-soft">
                {project.description}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3 text-[11.5px] text-ink-faint">
                <span className="inline-flex items-center gap-1">
                  <Users className="size-3.5" aria-hidden />
                  {project.members.length} participante(s)
                </span>
                <span className="inline-flex items-center gap-1">
                  <ListTodo className="size-3.5" aria-hidden />
                  {doneTasks}/{project.tasks.length} tarefa(s) concluída(s)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Flag className="size-3.5" aria-hidden />
                  {doneMilestones}/{project.milestones.length} marco(s) alcançado(s)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Paperclip className="size-3.5" aria-hidden />
                  {project.files.length} arquivo(s)
                </span>
                {project.completedAt ? (
                  <span className="inline-flex items-center gap-1">
                    <FolderCheck className="size-3.5" aria-hidden />
                    Concluído em {formatDate(project.completedAt)}
                  </span>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tarefas e prazos</CardTitle>
              <CardDescription>
                {canSeeTasks
                  ? "Participantes podem adicionar tarefas, marcar como concluídas e remover."
                  : "Tarefas e prazos são visíveis apenas para participantes do projeto."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!canSeeTasks ? (
                <div className="flex items-center gap-2 rounded-[0.625rem] border border-dashed border-line px-4 py-5 text-[12.5px] text-ink-faint">
                  <LockKeyhole className="size-4 shrink-0" aria-hidden />
                  Entre no projeto para acompanhar as tarefas.
                </div>
              ) : project.tasks.length === 0 ? (
                <p className="rounded-[0.625rem] border border-dashed border-line px-4 py-5 text-[12.5px] text-ink-faint">
                  Nenhuma tarefa ainda. {canManageTasks ? "Use o formulário ao lado para começar." : ""}
                </p>
              ) : (
                <>
                  <div className="mb-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-ink-faint">
                      <span>Progresso</span>
                      <span>
                        {doneTasks} de {project.tasks.length}
                      </span>
                    </div>
                    <div
                      className="h-1.5 overflow-hidden rounded-full bg-surface-muted"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={project.tasks.length}
                      aria-valuenow={doneTasks}
                      aria-label="Tarefas concluídas"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-[width]"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  <ul className="divide-y divide-line">
                    {project.tasks.map((task) => (
                      <li key={task.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                        <form action={toggleProjectTaskAction} className="mt-0.5 shrink-0">
                          <input type="hidden" name="taskId" value={task.id} />
                          <button
                            type="submit"
                            disabled={status === "COMPLETED"}
                            aria-label={
                              task.done
                                ? `Reabrir tarefa: ${task.title}`
                                : `Concluir tarefa: ${task.title}`
                            }
                            className={cn(
                              "inline-flex size-6 items-center justify-center rounded-full border transition-colors disabled:opacity-60",
                              task.done
                                ? "border-primary bg-primary text-on-primary"
                                : "border-line-strong text-ink-faint hover:border-primary hover:text-primary",
                            )}
                          >
                            {task.done ? (
                              <CheckCircle2 className="size-4" aria-hidden />
                            ) : (
                              <Circle className="size-4" aria-hidden />
                            )}
                          </button>
                        </form>

                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              "text-[13px] leading-snug",
                              task.done ? "text-ink-faint line-through" : "text-ink",
                            )}
                          >
                            {task.title}
                          </p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-faint">
                            <CalendarDays className="size-3" aria-hidden />
                            {formatDueDate(task.dueAt)}
                          </p>
                        </div>

                        {canManageTasks ? (
                          <ConfirmSubmit
                            action={removeProjectTaskAction}
                            hidden={{ taskId: task.id }}
                            message={`Remover a tarefa "${task.title}"?`}
                            className="shrink-0"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                            <span className="sr-only">Remover tarefa: {task.title}</span>
                          </ConfirmSubmit>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {canSeeTasks && status === "COMPLETED" ? (
                <p className="mt-4 text-[11.5px] text-ink-faint">
                  O projeto foi concluído. As tarefas ficam como registro e não podem mais ser
                  alteradas.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Marcos do projeto</CardTitle>
              <CardDescription>
                {canSeeTasks
                  ? "Etapas que mostram o avanço do projeto. Visíveis apenas para participantes."
                  : "Marcos são visíveis apenas para participantes do projeto."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!canSeeTasks ? (
                <div className="flex items-center gap-2 rounded-[0.625rem] border border-dashed border-line px-4 py-5 text-[12.5px] text-ink-faint">
                  <LockKeyhole className="size-4 shrink-0" aria-hidden />
                  Entre no projeto para acompanhar os marcos.
                </div>
              ) : project.milestones.length === 0 ? (
                <p className="rounded-[0.625rem] border border-dashed border-line px-4 py-5 text-[12.5px] text-ink-faint">
                  Nenhum marco ainda.{" "}
                  {canManageTasks ? "Use o formulário ao lado para registrar a primeira etapa." : ""}
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {project.milestones.map((milestone) => (
                    <li
                      key={milestone.id}
                      className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <form action={toggleProjectMilestoneAction} className="mt-0.5 shrink-0">
                        <input type="hidden" name="milestoneId" value={milestone.id} />
                        <button
                          type="submit"
                          disabled={status === "COMPLETED"}
                          aria-label={
                            milestone.done
                              ? `Reabrir marco: ${milestone.title}`
                              : `Concluir marco: ${milestone.title}`
                          }
                          className={cn(
                            "inline-flex size-6 items-center justify-center rounded-full border transition-colors disabled:opacity-60",
                            milestone.done
                              ? "border-primary bg-primary text-on-primary"
                              : "border-line-strong text-ink-faint hover:border-primary hover:text-primary",
                          )}
                        >
                          {milestone.done ? (
                            <CheckCircle2 className="size-4" aria-hidden />
                          ) : (
                            <Flag className="size-3.5" aria-hidden />
                          )}
                        </button>
                      </form>

                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "text-[13px] leading-snug",
                            milestone.done ? "text-ink-faint line-through" : "text-ink",
                          )}
                        >
                          {milestone.title}
                        </p>
                        {milestone.description ? (
                          <p className="mt-0.5 whitespace-pre-line text-[12px] leading-relaxed text-ink-soft">
                            {milestone.description}
                          </p>
                        ) : null}
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-ink-faint">
                          <CalendarDays className="size-3" aria-hidden />
                          {formatDueDate(milestone.dueAt)}
                        </p>
                      </div>

                      {canManageTasks ? (
                        <ConfirmSubmit
                          action={removeProjectMilestoneAction}
                          hidden={{ milestoneId: milestone.id }}
                          message={`Remover o marco "${milestone.title}"?`}
                          className="shrink-0"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                          <span className="sr-only">Remover marco: {milestone.title}</span>
                        </ConfirmSubmit>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}

              {canSeeTasks && status === "COMPLETED" ? (
                <p className="mt-4 text-[11.5px] text-ink-faint">
                  O projeto foi concluído. Os marcos ficam como registro e não podem mais ser
                  alterados.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Arquivos</CardTitle>
              <CardDescription>
                {canSeeTasks
                  ? "Anexos privados do projeto. Só participantes podem listar e baixar."
                  : "Arquivos são visíveis apenas para participantes do projeto."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!canSeeTasks ? (
                <div className="flex items-center gap-2 rounded-[0.625rem] border border-dashed border-line px-4 py-5 text-[12.5px] text-ink-faint">
                  <LockKeyhole className="size-4 shrink-0" aria-hidden />
                  Entre no projeto para ver os arquivos.
                </div>
              ) : project.files.length === 0 ? (
                <p className="rounded-[0.625rem] border border-dashed border-line px-4 py-5 text-[12.5px] text-ink-faint">
                  Nenhum arquivo enviado.{" "}
                  {canManageTasks ? "Use o formulário ao lado para anexar o primeiro." : ""}
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {project.files.map((file) => (
                    <li key={file.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-faint">
                        <Paperclip className="size-3.5" aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <a
                          href={`/api/projetos/${project.id}/arquivos/${file.id}`}
                          className="inline-flex max-w-full items-center gap-1.5 text-[13px] font-medium text-ink hover:text-primary"
                        >
                          <span className="truncate">{file.name}</span>
                          <Download className="size-3.5 shrink-0" aria-hidden />
                        </a>
                        <p className="mt-0.5 text-[11px] text-ink-faint">
                          {formatFileSize(file.size)} · enviado por {file.uploader.displayName} em{" "}
                          {formatDate(file.createdAt)}
                        </p>
                      </div>
                      {isOwner || file.uploader.id === user.id ? (
                        <ConfirmSubmit
                          action={removeProjectFileAction}
                          hidden={{ fileId: file.id }}
                          message={`Remover o arquivo "${file.name}"?`}
                          className="shrink-0"
                        >
                          <Trash2 className="size-3.5" aria-hidden />
                          <span className="sr-only">Remover arquivo: {file.name}</span>
                        </ConfirmSubmit>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Participação</CardTitle>
              <CardDescription>
                {currentMember
                  ? currentMember.role === "OWNER"
                    ? "Você criou este projeto."
                    : "Você participa deste projeto."
                  : status === "COMPLETED"
                    ? "Este projeto já foi concluído."
                    : "Entre para colaborar nas tarefas."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {canJoin ? (
                <form action={joinProjectAction}>
                  <input type="hidden" name="projectId" value={project.id} />
                  <Button type="submit" size="sm" className="w-full">
                    <Users className="size-3.5" aria-hidden />
                    Participar do projeto
                  </Button>
                </form>
              ) : null}

              {currentMember && !isOwner && status !== "COMPLETED" ? (
                <form action={leaveProjectAction}>
                  <input type="hidden" name="projectId" value={project.id} />
                  <Button type="submit" size="sm" variant="secondary" className="w-full">
                    <LogOut className="size-3.5" aria-hidden />
                    Sair do projeto
                  </Button>
                </form>
              ) : null}

              {isOwner && status !== "COMPLETED" ? (
                <>
                  <form action={completeProjectAction}>
                    <input type="hidden" name="projectId" value={project.id} />
                    <Button type="submit" size="sm" className="w-full">
                      <FolderCheck className="size-3.5" aria-hidden />
                      Concluir projeto
                    </Button>
                  </form>
                  <p className="text-[11px] leading-relaxed text-ink-faint">
                    Ao concluir, o projeto passa a aparecer no perfil de todos os participantes e
                    deixa de aceitar novas pessoas.
                  </p>
                </>
              ) : null}

              {isOwner ? (
                <ConfirmSubmit
                  action={deleteProjectAction}
                  hidden={{ projectId: project.id }}
                  message={`Excluir o projeto "${project.title}"? Tarefas, marcos, arquivos e participações serão removidos.`}
                  className="w-full justify-center border border-line px-3 py-2 text-[12px]"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  Excluir projeto
                </ConfirmSubmit>
              ) : null}

              {!canJoin && !currentMember && status === "COMPLETED" ? (
                <p className="text-[11.5px] leading-relaxed text-ink-faint">
                  Projetos concluídos não aceitam novas participações.
                </p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Participantes</CardTitle>
              <CardDescription>{project.members.length} pessoa(s) no projeto.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3">
                {project.members.map((member) => (
                  <li key={member.id} className="flex items-center gap-2.5">
                    <Avatar name={member.user.displayName} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/pessoas/${member.user.id}`}
                        className="block truncate text-[12.5px] font-medium text-ink hover:text-primary"
                      >
                        {member.user.displayName}
                      </Link>
                      <p className="text-[10.5px] text-ink-faint">
                        {PROJECT_MEMBER_ROLE_LABELS[member.role as ProjectMemberRole] ??
                          "Participante"}
                      </p>
                    </div>
                    {isOwner && member.role !== "OWNER" && status !== "COMPLETED" ? (
                      <ConfirmSubmit
                        action={removeProjectMemberAction}
                        hidden={{ projectId: project.id, memberId: member.id }}
                        message={`Remover ${member.user.displayName} do projeto?`}
                        className="shrink-0"
                      >
                        <UserMinus className="size-3.5" aria-hidden />
                        <span className="sr-only">Remover {member.user.displayName}</span>
                      </ConfirmSubmit>
                    ) : null}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {canManageTasks ? (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Adicionar tarefa</CardTitle>
                  <CardDescription>Prazos são opcionais.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ProjectTaskForm projectId={project.id} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Adicionar marco</CardTitle>
                  <CardDescription>Registre uma etapa importante do projeto.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ProjectMilestoneForm projectId={project.id} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Enviar arquivo</CardTitle>
                  <CardDescription>Anexos ficam privados para o projeto.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ProjectFileForm projectId={project.id} />
                </CardContent>
              </Card>
            </>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
