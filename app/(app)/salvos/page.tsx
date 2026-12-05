import { Bookmark } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/app/page-header";
import { PostCard } from "@/components/social/post-card";
import { buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { decoratePosts, postInclude } from "@/lib/social";

export const metadata: Metadata = { title: "Publicações salvas" };

export default async function SavedPage() {
  const user = await requireUser();

  const [saved, memberships] = await Promise.all([
    prisma.savedPost.findMany({
      where: { userId: user.id },
      include: { post: { include: postInclude } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.communityMember.findMany({ where: { userId: user.id }, select: { communityId: true } }),
  ]);

  const communityIds = new Set(memberships.map((row) => row.communityId));
  const posts = await decoratePosts(
    saved
      .map((entry) => entry.post)
      .filter(
        (post) =>
          !post.deletedAt && (!post.communityId || communityIds.has(post.communityId)),
      ),
    user.id,
  );

  return (
    <div>
      <PageHeader
        eyebrow="Sua biblioteca"
        title="Publicações salvas"
        description="Conteúdos que você guardou para ler depois. Salvar é privado: só você vê esta lista."
        actions={
          <Link href="/inicio" className={buttonStyles({ variant: "secondary", size: "sm" })}>
            Voltar ao feed
          </Link>
        }
      />

      {posts.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nada salvo ainda"
          description="Use o botão Salvar em qualquer publicação para guardá-la aqui. Se a publicação for removida ou a comunidade deixar de ser acessível, ela sai desta lista."
          action={
            <Link href="/explorar" className={buttonStyles({ size: "sm" })}>
              Explorar conteúdo
            </Link>
          }
        />
      ) : (
        <div className="max-w-3xl space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} viewerId={user.id} />
          ))}
        </div>
      )}
    </div>
  );
}
