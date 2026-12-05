"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import { rateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import { can } from "@/lib/rbac";
import { uniqueCommunitySlug } from "@/lib/social";
import { communityMessageSchema, communitySchema } from "@/lib/validation/social";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function createCommunityAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  if (!can(user, "community.create")) {
    return {
      ok: false,
      message: "O seu tipo de conta não pode criar comunidades na NEXA.",
    };
  }

  const limit = rateLimit(`community.create:${user.id}`, 3, 600_000);
  if (!limit.allowed) {
    return { ok: false, message: "Limite de criação de comunidades atingido. Tente mais tarde." };
  }

  const parsed = communitySchema.safeParse({
    name: text(formData, "name"),
    description: text(formData, "description"),
    rules: text(formData, "rules"),
    area: text(formData, "area"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const slug = await uniqueCommunitySlug(parsed.data.name);

  const community = await prisma.community.create({
    data: {
      slug,
      name: parsed.data.name,
      description: parsed.data.description,
      rules: parsed.data.rules,
      area: parsed.data.area || null,
      ownerId: user.id,
      members: { create: { userId: user.id, role: "OWNER" } },
    },
  });

  await recordAudit({
    actorId: user.id,
    action: "community.created",
    targetType: "Community",
    targetId: community.id,
  });

  revalidatePath("/comunidades");
  revalidatePath("/inicio");
  redirect(`/comunidades/${community.slug}`);
}

export async function joinCommunityAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const communityId = text(formData, "communityId");

  const community = await prisma.community.findUnique({
    where: { id: communityId },
    select: { id: true, slug: true, ownerId: true, name: true },
  });
  if (!community) return;

  const key = { communityId_userId: { communityId: community.id, userId: user.id } };
  const existing = await prisma.communityMember.findUnique({ where: key, select: { id: true } });
  if (existing) return;

  await prisma.communityMember.create({
    data: { communityId: community.id, userId: user.id, role: "MEMBER" },
  });

  await notifyUser({
    userId: community.ownerId,
    actorId: user.id,
    type: "COMMUNITY_JOIN",
    href: `/comunidades/${community.slug}`,
    preview: community.name,
  });

  revalidatePath(`/comunidades/${community.slug}`);
  revalidatePath("/comunidades");
  revalidatePath("/inicio");
}

export async function leaveCommunityAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const communityId = text(formData, "communityId");

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId, userId: user.id } },
    include: { community: { select: { slug: true, ownerId: true } } },
  });
  if (!membership) return;

  // The owner cannot leave: that would leave the community without moderation.
  if (membership.role === "OWNER" || membership.community.ownerId === user.id) return;

  await prisma.communityMember.delete({ where: { id: membership.id } });

  revalidatePath(`/comunidades/${membership.community.slug}`);
  revalidatePath("/comunidades");
  revalidatePath("/inicio");
}

export async function postCommunityMessageAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const communityId = text(formData, "communityId");

  const parsed = communityMessageSchema.safeParse({ body: text(formData, "body") });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Escreva uma mensagem válida.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const membership = await prisma.communityMember.findUnique({
    where: { communityId_userId: { communityId, userId: user.id } },
    include: { community: { select: { id: true, slug: true } } },
  });
  if (!membership) {
    return { ok: false, message: "Entre na comunidade para participar da conversa." };
  }

  const limit = rateLimit(`community.message:${user.id}`, 20, 60_000);
  if (!limit.allowed) {
    return { ok: false, message: "Muitas mensagens em pouco tempo. Aguarde um instante." };
  }

  await prisma.communityMessage.create({
    data: {
      communityId: membership.community.id,
      authorId: user.id,
      body: parsed.data.body,
    },
  });

  revalidatePath(`/comunidades/${membership.community.slug}`);
  return { ok: true, message: "Mensagem enviada." };
}

export async function deleteCommunityMessageAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const messageId = text(formData, "messageId");
  if (!messageId) return;

  const message = await prisma.communityMessage.findUnique({
    where: { id: messageId },
    include: {
      community: { select: { id: true, slug: true, ownerId: true } },
    },
  });
  if (!message || message.deletedAt) return;

  const isAuthor = message.authorId === user.id;
  let canModerate = user.isPlatformAdmin || message.community.ownerId === user.id;

  if (!canModerate) {
    const membership = await prisma.communityMember.findUnique({
      where: {
        communityId_userId: { communityId: message.community.id, userId: user.id },
      },
      select: { role: true },
    });
    canModerate = membership?.role === "MODERATOR";
  }

  if (!isAuthor && !canModerate) return;

  // Soft delete keeps the moderation trail and any report history intact.
  await prisma.communityMessage.update({
    where: { id: message.id },
    data: { deletedAt: new Date() },
  });

  await recordAudit({
    actorId: user.id,
    action: "community_message.removed",
    targetType: "CommunityMessage",
    targetId: message.id,
    metadata: { communityId: message.community.id },
  });

  await notifyUser({
    userId: message.authorId,
    actorId: user.id,
    type: "MESSAGE_REMOVED",
    href: `/comunidades/${message.community.slug}`,
    preview: message.body,
  });

  revalidatePath(`/comunidades/${message.community.slug}`);
  revalidatePath("/moderacao");
}
