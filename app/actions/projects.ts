"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import { can } from "@/lib/rbac";
import { PROJECT_FILE_MAX_PER_PROJECT } from "@/lib/constants/projects";
import {
  ProjectFileError,
  removeProjectFile,
  saveProjectFile,
} from "@/lib/storage/project-files";
import {
  projectMilestoneSchema,
  projectSchema,
  projectTaskSchema,
} from "@/lib/validation/projects";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

async function membership(projectId: string, userId: string) {
  return prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: { id: true, role: true },
  });
}

export async function createProjectAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!can(user, "project.create")) {
    return { ok: false, message: "Seu tipo de conta não pode criar projetos." };
  }

  const parsed = projectSchema.safeParse({
    title: text(formData, "title"),
    description: text(formData, "description"),
    area: text(formData, "area"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Confira o título, a área e a descrição do projeto.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const project = await prisma.project.create({
    data: {
      ownerId: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      area: parsed.data.area || null,
      members: { create: { userId: user.id, role: "OWNER" } },
    },
    select: { id: true },
  });

  revalidatePath("/projetos");
  redirect(`/projetos/${project.id}`);
}

export async function joinProjectAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!can(user, "project.join")) return;

  const projectId = text(formData, "projectId");
  if (!projectId) return;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, ownerId: true, title: true, status: true },
  });
  if (!project || project.status === "COMPLETED") return;

  const existing = await membership(project.id, user.id);
  if (existing) return;

  await prisma.projectMember.create({
    data: { projectId: project.id, userId: user.id },
  });

  if (project.status === "OPEN") {
    await prisma.project.update({
      where: { id: project.id },
      data: { status: "IN_PROGRESS" },
    });
  }

  await notifyUser({
    userId: project.ownerId,
    actorId: user.id,
    type: "PROJECT_JOIN",
    href: `/projetos/${project.id}`,
    preview: project.title,
  });

  revalidatePath(`/projetos/${project.id}`);
  revalidatePath("/projetos");
}

export async function leaveProjectAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const projectId = text(formData, "projectId");
  if (!projectId) return;

  const member = await membership(projectId, user.id);
  if (!member || member.role === "OWNER") return;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { status: true },
  });
  if (!project || project.status === "COMPLETED") return;

  await prisma.projectMember.deleteMany({
    where: { projectId, userId: user.id },
  });

  const remaining = await prisma.projectMember.count({ where: { projectId } });
  if (remaining <= 1) {
    await prisma.project.updateMany({
      where: { id: projectId, status: "IN_PROGRESS" },
      data: { status: "OPEN" },
    });
  }

  revalidatePath(`/projetos/${projectId}`);
  revalidatePath("/projetos");
}

export async function completeProjectAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const projectId = text(formData, "projectId");
  if (!projectId) return;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      ownerId: true,
      title: true,
      status: true,
      members: { select: { userId: true } },
    },
  });
  if (!project || project.ownerId !== user.id || project.status === "COMPLETED") return;

  const completedAt = new Date();
  await prisma.project.update({
    where: { id: project.id },
    data: { status: "COMPLETED", completedAt },
  });

  for (const member of project.members) {
    if (member.userId === user.id) continue;
    await notifyUser({
      userId: member.userId,
      actorId: user.id,
      type: "PROJECT_COMPLETED",
      href: `/projetos/${project.id}`,
      preview: project.title,
    });
  }

  revalidatePath(`/projetos/${project.id}`);
  revalidatePath("/projetos");
  revalidatePath("/perfil");
  revalidatePath(`/pessoas/${project.ownerId}`);
  for (const member of project.members) {
    revalidatePath(`/pessoas/${member.userId}`);
  }
}

export async function deleteProjectAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const projectId = text(formData, "projectId");
  if (!projectId) return;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true, files: { select: { storedName: true } } },
  });
  if (!project || project.ownerId !== user.id) return;

  await prisma.project.delete({ where: { id: projectId } });
  // Rows are gone with the cascade; bytes are removed separately.
  for (const file of project.files) {
    await removeProjectFile(file.storedName);
  }
  revalidatePath("/projetos");
  redirect("/projetos");
}

export async function removeProjectMemberAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const projectId = text(formData, "projectId");
  const memberId = text(formData, "memberId");
  if (!projectId || !memberId) return;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true, status: true },
  });
  if (!project || project.ownerId !== user.id || project.status === "COMPLETED") return;

  await prisma.projectMember.deleteMany({
    where: { id: memberId, projectId, role: { not: "OWNER" } },
  });

  const remaining = await prisma.projectMember.count({ where: { projectId } });
  if (remaining <= 1) {
    await prisma.project.updateMany({
      where: { id: projectId, status: "IN_PROGRESS" },
      data: { status: "OPEN" },
    });
  }

  revalidatePath(`/projetos/${projectId}`);
  revalidatePath("/projetos");
}

export async function addProjectTaskAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const projectId = text(formData, "projectId");
  if (!projectId) return { ok: false, message: "Projeto não encontrado." };

  const member = await membership(projectId, user.id);
  if (!member) return { ok: false, message: "Só participantes podem adicionar tarefas." };

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { status: true },
  });
  if (!project) return { ok: false, message: "Projeto não encontrado." };
  if (project.status === "COMPLETED") {
    return { ok: false, message: "O projeto já foi concluído." };
  }

  const parsed = projectTaskSchema.safeParse({
    title: text(formData, "title"),
    dueAt: text(formData, "dueAt"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Confira a tarefa e o prazo.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  await prisma.projectTask.create({
    data: {
      projectId,
      title: parsed.data.title,
      dueAt: parsed.data.dueAt ? new Date(`${parsed.data.dueAt}T00:00:00.000Z`) : null,
    },
  });

  revalidatePath(`/projetos/${projectId}`);
  return { ok: true, message: "Tarefa adicionada." };
}

export async function toggleProjectTaskAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const taskId = text(formData, "taskId");
  if (!taskId) return;

  const task = await prisma.projectTask.findUnique({
    where: { id: taskId },
    select: { id: true, projectId: true, done: true, project: { select: { status: true } } },
  });
  if (!task || task.project.status === "COMPLETED") return;

  const member = await membership(task.projectId, user.id);
  if (!member) return;

  await prisma.projectTask.update({
    where: { id: task.id },
    data: { done: !task.done },
  });

  revalidatePath(`/projetos/${task.projectId}`);
}

export async function addProjectMilestoneAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const projectId = text(formData, "projectId");
  if (!projectId) return { ok: false, message: "Projeto não encontrado." };

  const member = await membership(projectId, user.id);
  if (!member) return { ok: false, message: "Só participantes podem adicionar marcos." };

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { status: true },
  });
  if (!project) return { ok: false, message: "Projeto não encontrado." };
  if (project.status === "COMPLETED") {
    return { ok: false, message: "O projeto já foi concluído." };
  }

  const parsed = projectMilestoneSchema.safeParse({
    title: text(formData, "title"),
    description: text(formData, "description"),
    dueAt: text(formData, "dueAt"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Confira o marco e o prazo.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  await prisma.projectMilestone.create({
    data: {
      projectId,
      title: parsed.data.title,
      description: parsed.data.description,
      dueAt: parsed.data.dueAt ? new Date(`${parsed.data.dueAt}T00:00:00.000Z`) : null,
    },
  });

  revalidatePath(`/projetos/${projectId}`);
  return { ok: true, message: "Marco adicionado." };
}

export async function toggleProjectMilestoneAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const milestoneId = text(formData, "milestoneId");
  if (!milestoneId) return;

  const milestone = await prisma.projectMilestone.findUnique({
    where: { id: milestoneId },
    select: {
      id: true,
      projectId: true,
      done: true,
      project: { select: { status: true } },
    },
  });
  if (!milestone || milestone.project.status === "COMPLETED") return;

  const member = await membership(milestone.projectId, user.id);
  if (!member) return;

  const done = !milestone.done;
  await prisma.projectMilestone.update({
    where: { id: milestone.id },
    data: { done, completedAt: done ? new Date() : null },
  });

  revalidatePath(`/projetos/${milestone.projectId}`);
}

export async function removeProjectMilestoneAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const milestoneId = text(formData, "milestoneId");
  if (!milestoneId) return;

  const milestone = await prisma.projectMilestone.findUnique({
    where: { id: milestoneId },
    select: { id: true, projectId: true, project: { select: { status: true } } },
  });
  if (!milestone || milestone.project.status === "COMPLETED") return;

  const member = await membership(milestone.projectId, user.id);
  if (!member) return;

  await prisma.projectMilestone.delete({ where: { id: milestone.id } });
  revalidatePath(`/projetos/${milestone.projectId}`);
}

export async function uploadProjectFileAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const projectId = text(formData, "projectId");
  if (!projectId) return { ok: false, message: "Projeto não encontrado." };

  const member = await membership(projectId, user.id);
  if (!member) return { ok: false, message: "Só participantes podem enviar arquivos." };

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { status: true },
  });
  if (!project) return { ok: false, message: "Projeto não encontrado." };
  if (project.status === "COMPLETED") {
    return { ok: false, message: "O projeto já foi concluído." };
  }

  const fileCount = await prisma.projectFile.count({ where: { projectId } });
  if (fileCount >= PROJECT_FILE_MAX_PER_PROJECT) {
    return {
      ok: false,
      message: `O projeto já tem ${PROJECT_FILE_MAX_PER_PROJECT} arquivos. Remova algum antes de enviar outro.`,
    };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, message: "Selecione um arquivo para enviar." };
  }

  let stored;
  try {
    stored = await saveProjectFile(file);
  } catch (error) {
    if (error instanceof ProjectFileError) {
      return { ok: false, message: error.message };
    }
    console.error("[projects] failed to store file", error);
    return { ok: false, message: "Não foi possível armazenar o arquivo. Tente novamente." };
  }

  try {
    await prisma.projectFile.create({
      data: {
        projectId,
        uploaderId: user.id,
        name: stored.name,
        storedName: stored.storedName,
        mimeType: stored.mimeType,
        size: stored.size,
      },
    });
  } catch (error) {
    await removeProjectFile(stored.storedName);
    console.error("[projects] failed to record file", error);
    return { ok: false, message: "Não foi possível salvar o arquivo. Tente novamente." };
  }

  revalidatePath(`/projetos/${projectId}`);
  return { ok: true, message: "Arquivo enviado." };
}

export async function removeProjectFileAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const fileId = text(formData, "fileId");
  if (!fileId) return;

  const file = await prisma.projectFile.findUnique({
    where: { id: fileId },
    select: {
      id: true,
      projectId: true,
      uploaderId: true,
      storedName: true,
      project: { select: { ownerId: true } },
    },
  });
  if (!file) return;

  // The uploader or the project creator can delete. Allowed after completion:
  // removing an attachment is a privacy action, not a project change.
  if (file.uploaderId !== user.id && file.project.ownerId !== user.id) return;

  await prisma.projectFile.deleteMany({ where: { id: file.id, projectId: file.projectId } });
  await removeProjectFile(file.storedName);

  revalidatePath(`/projetos/${file.projectId}`);
}

export async function removeProjectTaskAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const taskId = text(formData, "taskId");
  if (!taskId) return;

  const task = await prisma.projectTask.findUnique({
    where: { id: taskId },
    select: { id: true, projectId: true, project: { select: { status: true } } },
  });
  if (!task || task.project.status === "COMPLETED") return;

  const member = await membership(task.projectId, user.id);
  if (!member) return;

  await prisma.projectTask.delete({ where: { id: task.id } });
  revalidatePath(`/projetos/${task.projectId}`);
}
