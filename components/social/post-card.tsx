import { Bookmark, Heart, MessageCircle, Trash2 } from "lucide-react";
import Link from "next/link";

import { deletePostAction, toggleLikeAction, toggleSaveAction } from "@/app/actions/social";
import { ConfirmSubmit } from "@/components/social/confirm-submit";
import { ReportMenu } from "@/components/social/report-menu";
import { ShareButton } from "@/components/social/share-button";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  ACCOUNT_TYPE_LABELS,
  type AccountType,
} from "@/lib/constants/domain";
import {
  POST_KIND_LABELS,
  type PostKind,
} from "@/lib/constants/social";
import type { DecoratedPost } from "@/lib/social";
import { cn, timeAgo } from "@/lib/utils";

const actionClass =
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] transition-colors";

export function PostCard({
  post,
  viewerId,
  canModerate = false,
}: {
  post: DecoratedPost;
  viewerId: string;
  canModerate?: boolean;
}) {
  const kind = post.kind as PostKind;
  const canDelete = post.authorId === viewerId || canModerate;
  const roleLabel =
    ACCOUNT_TYPE_LABELS[post.author.accountType as AccountType] ?? "Conta NEXA";

  return (
    <article className="rounded-card border border-line bg-surface">
      <div className="p-5 sm:p-6">
        <header className="flex items-start gap-3">
          <Link href={`/pessoas/${post.author.id}`} aria-label={`Perfil de ${post.author.displayName}`}>
            <Avatar name={post.author.displayName} />
          </Link>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link
                href={`/pessoas/${post.author.id}`}
                className="text-[13.5px] font-semibold text-ink transition-colors hover:text-primary"
              >
                {post.author.displayName}
              </Link>
              <span className="text-[11.5px] text-ink-faint">{roleLabel}</span>
              <span aria-hidden className="text-ink-faint">
                ·
              </span>
              <time dateTime={post.createdAt.toISOString()} className="text-[11.5px] text-ink-faint">
                {timeAgo(post.createdAt)}
              </time>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge variant={kind === "QUESTION" ? "accent" : "neutral"}>
                {POST_KIND_LABELS[kind] ?? "Publicação"}
              </Badge>
              {post.community ? (
                <Link
                  href={`/comunidades/${post.community.slug}`}
                  className="text-[11.5px] text-primary hover:text-primary-hover"
                >
                  em {post.community.name}
                </Link>
              ) : null}
              {post.area ? <Badge variant="neutral">{post.area}</Badge> : null}
            </div>
          </div>
        </header>

        <div className="mt-4 space-y-1.5">
          {post.title ? (
            <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{post.title}</h3>
          ) : null}
          <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
            {post.body}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-0.5 border-t border-line px-3 py-2 sm:px-4">
        <form action={toggleLikeAction} className="inline">
          <input type="hidden" name="postId" value={post.id} />
          <button
            type="submit"
            aria-pressed={post.likedByMe}
            className={cn(
              actionClass,
              post.likedByMe
                ? "text-primary hover:bg-primary-soft"
                : "text-ink-soft hover:bg-surface-muted hover:text-ink",
            )}
          >
            <Heart className={cn("size-4", post.likedByMe && "fill-current")} aria-hidden />
            <span>
              {post._count.likes > 0 ? post._count.likes : "Curtir"}
              <span className="sr-only"> curtidas</span>
            </span>
          </button>
        </form>

        <Link
          href={`/publicacao/${post.id}#comentarios`}
          className={cn(actionClass, "text-ink-soft hover:bg-surface-muted hover:text-ink")}
        >
          <MessageCircle className="size-4" aria-hidden />
          <span>
            {post._count.comments > 0 ? post._count.comments : "Comentar"}
            <span className="sr-only"> comentários</span>
          </span>
        </Link>

        <form action={toggleSaveAction} className="inline">
          <input type="hidden" name="postId" value={post.id} />
          <button
            type="submit"
            aria-pressed={post.savedByMe}
            className={cn(
              actionClass,
              post.savedByMe
                ? "text-primary hover:bg-primary-soft"
                : "text-ink-soft hover:bg-surface-muted hover:text-ink",
            )}
          >
            <Bookmark className={cn("size-4", post.savedByMe && "fill-current")} aria-hidden />
            <span>{post.savedByMe ? "Salvo" : "Salvar"}</span>
          </button>
        </form>

        <ShareButton postId={post.id} />

        <div className="ml-auto flex items-center gap-0.5">
          <ReportMenu targetType="POST" targetId={post.id} />
          {canDelete ? (
            <ConfirmSubmit
              action={deletePostAction}
              hidden={{ postId: post.id }}
              message="Excluir esta publicação? Ela deixa de aparecer para todas as pessoas."
            >
              <Trash2 className="size-4" aria-hidden />
              <span>Excluir</span>
            </ConfirmSubmit>
          ) : null}
        </div>
      </div>
    </article>
  );
}
