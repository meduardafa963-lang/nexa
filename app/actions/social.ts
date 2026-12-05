"use server";

import { revalidatePath } from "next/cache";

import { emptyActionState, fieldErrorsFrom, type ActionState } from "@/lib/actions/shared";
import { recordAudit } from "@/lib/auth/audit";
import { rateLimit } from "@/lib/auth/rate-limit";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import { postInclude } from "@/lib/social";
import { commentSchema, postSchema, reportSchema } from "@/lib/validation/social";
import { isMinor } from "@/lib/utils";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function revalidatePostSurfaces(postId: string, communitySlug?: string | null) {
  revalidatePath("/inicio");
  revalidatePath("/explorar");
  revalidatePath("/perfil");
  revalidatePath(`/publicacao/${postId}`);
  if (communitySlug) revalidatePath(`/comunidades/${communitySlug}`);
}

export async function createPostAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const limit = rateLimit(`post.create:${user.id}`, 8, 60_000);
  if (!limit.allowed) {
    return {
      ok: false,
      message: `Muitas publicações em pouco tempo. Tente novamente em ${limit.retryAfterSeconds}s.`,
    };
  }

  const parsed = postSchema.safeParse({
    kind: text(formData, "kind"),
    title: text(formData, "title"),
    body: text(formData, "body"),
    area: text(formData, "area"),
    visibility: text(formData, "visibility") || "MEMBERS",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise os campos destacados.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const communityId = text(formData, "communityId") || null;
  let communitySlug: string | null = null;

  if (communityId) {
    const membership = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId, userId: user.id } },
      select: { community: { select: { slug: true } } },
    });
    if (!membership) {
      return { ok: false, message: "Entre na comunidade para publicar nela." };
    }
    communitySlug = membership.community.slug;
  }

  const data = parsed.data;
  const post = await prisma.post.create({
    data: {
      authorId: user.id,
      communityId,
      kind: data.kind,
      title: data.title,
      body: data.body,
      area: data.area || null,
      // Community posts stay inside the community. Accounts under 18 never
      // publish with link-accessible visibility.
      visibility: communityId || isMinor(user.birthDate) ? "MEMBERS" : data.visibility,
    },
  });

  revalidatePostSurfaces(post.id, communitySlug);
  return { ok: true, message: communityId ? "Publicado na comunidade." : "Publicação criada." };
}

export async function addCommentAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const postId = text(formData, "postId");

  const limit = rateLimit(`comment.create:${user.id}`, 15, 60_000);
  if (!limit.allowed) {
    return {
      ok: false,
      message: `Muitos comentários em pouco tempo. Tente novamente em ${limit.retryAfterSeconds}s.`,
    };
  }

  const parsed = commentSchema.safeParse({ body: text(formData, "body") });
  if (!parsed.success) {
    return {
      ok: false,
      message: "Revise o comentário.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    select: { id: true, authorId: true, communityId: true, body: true },
  });
  if (!post) return { ok: false, message: "Esta publicação não está mais disponível." };

  if (post.communityId) {
    const membership = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId: post.communityId, userId: user.id } },
      select: { id: true },
    });
    if (!membership) return { ok: false, message: "Esta publicação não está mais disponível." };
  }

  await prisma.comment.create({
    data: { postId: post.id, authorId: user.id, body: parsed.data.body },
  });

  await notifyUser({
    userId: post.authorId,
    actorId: user.id,
    type: "COMMENT",
    href: `/publicacao/${post.id}`,
    preview: parsed.data.body,
  });

  revalidatePostSurfaces(post.id);
  return { ok: true, message: "Comentário publicado." };
}

export async function toggleLikeAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const postId = text(formData, "postId");

  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    select: { id: true, authorId: true, communityId: true, body: true },
  });
  if (!post) return;

  if (post.communityId) {
    const membership = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId: post.communityId, userId: user.id } },
      select: { id: true },
    });
    if (!membership) return;
  }

  const key = { postId_userId: { postId: post.id, userId: user.id } };
  const existing = await prisma.postLike.findUnique({ where: key, select: { id: true } });

  if (existing) {
    await prisma.postLike.delete({ where: key });
  } else {
    await prisma.postLike.create({ data: { postId: post.id, userId: user.id } });
    await notifyUser({
      userId: post.authorId,
      actorId: user.id,
      type: "LIKE",
      href: `/publicacao/${post.id}`,
      preview: post.body,
    });
  }

  revalidatePostSurfaces(post.id);
}

export async function toggleSaveAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const postId = text(formData, "postId");

  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    select: { id: true, communityId: true },
  });
  if (!post) return;

  if (post.communityId) {
    const membership = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId: post.communityId, userId: user.id } },
      select: { id: true },
    });
    if (!membership) return;
  }

  const key = { postId_userId: { postId: post.id, userId: user.id } };
  const existing = await prisma.savedPost.findUnique({ where: key, select: { id: true } });

  if (existing) {
    await prisma.savedPost.delete({ where: key });
  } else {
    await prisma.savedPost.create({ data: { postId: post.id, userId: user.id } });
  }

  revalidatePostSurfaces(post.id);
  revalidatePath("/salvos");
}

export async function deletePostAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const postId = text(formData, "postId");

  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    include: postInclude,
  });
  if (!post) return;

  let allowed = post.authorId === user.id || user.isPlatformAdmin;

  if (!allowed && post.communityId) {
    const membership = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId: post.communityId, userId: user.id } },
      select: { role: true },
    });
    allowed = membership?.role === "OWNER" || membership?.role === "MODERATOR";
  }

  if (!allowed) return;

  await prisma.post.update({ where: { id: post.id }, data: { deletedAt: new Date() } });

  await recordAudit({
    actorId: user.id,
    action: "post.removed",
    targetType: "Post",
    targetId: post.id,
    metadata: { byAuthor: post.authorId === user.id },
  });

  if (post.authorId !== user.id) {
    await notifyUser({
      userId: post.authorId,
      actorId: user.id,
      type: "POST_REMOVED",
      href: post.community ? `/comunidades/${post.community.slug}` : null,
      preview: post.body,
    });
  }

  revalidatePostSurfaces(post.id, post.community?.slug);
  revalidatePath("/salvos");
}

export async function deleteCommentAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const commentId = text(formData, "commentId");

  const comment = await prisma.comment.findFirst({
    where: { id: commentId, deletedAt: null },
    include: {
      post: { select: { id: true, authorId: true, communityId: true } },
    },
  });
  if (!comment) return;

  let allowed =
    comment.authorId === user.id ||
    comment.post.authorId === user.id ||
    user.isPlatformAdmin;

  if (!allowed && comment.post.communityId) {
    const membership = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId: comment.post.communityId, userId: user.id } },
      select: { role: true },
    });
    allowed = membership?.role === "OWNER" || membership?.role === "MODERATOR";
  }

  if (!allowed) return;

  await prisma.comment.update({ where: { id: comment.id }, data: { deletedAt: new Date() } });
  await recordAudit({
    actorId: user.id,
    action: "comment.removed",
    targetType: "Comment",
    targetId: comment.id,
  });

  revalidatePostSurfaces(comment.post.id);
}

export async function toggleFollowAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const targetId = text(formData, "targetId");

  if (!targetId || targetId === user.id) return;

  const target = await prisma.user.findFirst({
    where: { id: targetId, status: "ACTIVE" },
    select: { id: true },
  });
  if (!target) return;

  const key = { followerId_followingId: { followerId: user.id, followingId: target.id } };
  const existing = await prisma.follow.findUnique({ where: key, select: { id: true } });

  if (existing) {
    await prisma.follow.delete({ where: key });
  } else {
    await prisma.follow.create({ data: { followerId: user.id, followingId: target.id } });
    await notifyUser({
      userId: target.id,
      actorId: user.id,
      type: "FOLLOW",
      href: `/pessoas/${user.id}`,
    });
  }

  revalidatePath("/inicio");
  revalidatePath("/explorar");
  revalidatePath(`/pessoas/${target.id}`);
  revalidatePath("/perfil");
}

export async function reportAction(
  _prevState: ActionState = emptyActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const limit = rateLimit(`report.create:${user.id}`, 5, 300_000);
  if (!limit.allowed) {
    return {
      ok: false,
      message: `Muitas denúncias em pouco tempo. Tente novamente em ${Math.ceil(limit.retryAfterSeconds / 60)} min.`,
    };
  }

  const parsed = reportSchema.safeParse({
    targetType: text(formData, "targetType"),
    targetId: text(formData, "targetId"),
    reason: text(formData, "reason"),
    details: text(formData, "details"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: "Escolha um motivo válido para a denúncia.",
      fieldErrors: fieldErrorsFrom(parsed.error.issues),
    };
  }

  const { targetType, targetId } = parsed.data;

  const exists =
    targetType === "POST"
      ? await prisma.post.count({ where: { id: targetId, deletedAt: null } })
      : targetType === "COMMENT"
        ? await prisma.comment.count({ where: { id: targetId, deletedAt: null } })
        : targetType === "PROFILE"
          ? await prisma.user.count({ where: { id: targetId } })
          : targetType === "COMMUNITY_MESSAGE"
            ? await prisma.communityMessage.count({ where: { id: targetId, deletedAt: null } })
            : targetType === "OPPORTUNITY"
              ? await prisma.opportunity.count({ where: { id: targetId, hiddenAt: null } })
              : await prisma.community.count({ where: { id: targetId } });

  if (exists === 0) {
    return { ok: false, message: "O conteúdo denunciado não está mais disponível." };
  }

  const duplicate = await prisma.report.findFirst({
    where: { reporterId: user.id, targetType, targetId, status: "OPEN" },
    select: { id: true },
  });
  if (duplicate) {
    return { ok: false, message: "Você já denunciou este conteúdo. Nossa equipe vai analisar." };
  }

  await prisma.report.create({
    data: {
      reporterId: user.id,
      targetType,
      targetId,
      reason: parsed.data.reason,
      details: parsed.data.details,
    },
  });

  await recordAudit({
    actorId: user.id,
    action: "report.created",
    targetType: parsed.data.targetType,
    targetId,
    metadata: { reason: parsed.data.reason },
  });

  return {
    ok: true,
    message:
      "Denúncia registrada. Nossa equipe de moderação vai analisar. O conteúdo permanece visível durante a análise.",
  };
}
