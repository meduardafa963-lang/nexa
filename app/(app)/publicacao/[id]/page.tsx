import { ArrowLeft, MessageCircle, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { deleteCommentAction } from "@/app/actions/social";
import { PostCard } from "@/components/social/post-card";
import { CommentForm } from "@/components/social/comment-form";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { ReportMenu } from "@/components/social/report-menu";
import { Avatar } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { POST_KIND_LABELS, type PostKind } from "@/lib/constants/social";
import { prisma } from "@/lib/db";
import { getVisiblePost } from "@/lib/social";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Publicação" };

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const post = await getVisiblePost(id, user.id);
  if (!post) notFound();

  const [comments, membership] = await Promise.all([
    prisma.comment.findMany({
      where: { postId: post.id, deletedAt: null },
      include: {
        author: { select: { id: true, displayName: true, accountType: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    post.communityId
      ? prisma.communityMember.findUnique({
          where: { communityId_userId: { communityId: post.communityId, userId: user.id } },
          select: { role: true },
        })
      : Promise.resolve(null),
  ]);

  const canModerate =
    user.isPlatformAdmin || membership?.role === "OWNER" || membership?.role === "MODERATOR";

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={post.community ? `/comunidades/${post.community.slug}` : "/inicio"}
        className="mb-4 inline-flex items-center gap-1.5 text-[12.5px] text-ink-soft transition-colors hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {post.community ? `Voltar para ${post.community.name}` : "Voltar ao feed"}
      </Link>

      <h1 className="mb-4 font-display text-[1.75rem] leading-tight tracking-[-0.015em] text-ink">
        {post.title ?? POST_KIND_LABELS[post.kind as PostKind] ?? "Publicação"}
      </h1>

      <PostCard post={post} viewerId={user.id} canModerate={canModerate} />

      <section id="comentarios" className="mt-5 scroll-mt-24">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="size-4 text-ink-faint" aria-hidden />
              Comentários
              <span className="text-[12px] font-normal text-ink-faint">{comments.length}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <CommentForm postId={post.id} />

            {comments.length > 0 ? (
              <ul className="space-y-4 border-t border-line pt-5">
                {comments.map((comment) => {
                  const canDeleteComment =
                    comment.authorId === user.id || post.authorId === user.id || canModerate;

                  return (
                    <li key={comment.id} className="flex gap-3">
                      <Link href={`/pessoas/${comment.author.id}`}>
                        <Avatar name={comment.author.displayName} size="sm" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link
                            href={`/pessoas/${comment.author.id}`}
                            className="text-[12.5px] font-medium text-ink hover:text-primary"
                          >
                            {comment.author.displayName}
                          </Link>
                          <time
                            dateTime={comment.createdAt.toISOString()}
                            className="text-[11px] text-ink-faint"
                          >
                            {timeAgo(comment.createdAt)}
                          </time>
                        </div>
                        <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-soft">
                          {comment.body}
                        </p>
                        <div className="mt-1 flex items-center gap-1">
                          <ReportMenu targetType="COMMENT" targetId={comment.id} label="Denunciar" />
                          {canDeleteComment ? (
                            <ConfirmSubmit
                              action={deleteCommentAction}
                              hidden={{ commentId: comment.id }}
                              message="Excluir este comentário?"
                            >
                              <Trash2 className="size-3.5" aria-hidden />
                              <span>Excluir</span>
                            </ConfirmSubmit>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-[12.5px] text-ink-faint">
                Nenhum comentário ainda. Seja a primeira pessoa a contribuir.
              </p>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
