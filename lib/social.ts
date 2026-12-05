import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { toProfileData, type ProfileData } from "@/lib/profile";
import type { PrivacyField } from "@/lib/validation/profile";
import { parseStringArray } from "@/lib/utils";

/** Shared selection for rendering a post in a feed, detail page or profile. */
export const postInclude = {
  author: {
    select: {
      id: true,
      displayName: true,
      accountType: true,
      profile: { select: { headline: true, privacy: true } },
    },
  },
  community: { select: { id: true, slug: true, name: true } },
  _count: { select: { likes: true, comments: { where: { deletedAt: null } } } },
} satisfies Prisma.PostInclude;

export type PostCard = Prisma.PostGetPayload<{ include: typeof postInclude }>;

export type DecoratedPost = PostCard & {
  likedByMe: boolean;
  savedByMe: boolean;
};

/**
 * Add the viewer's like/save state in two batch queries instead of one query
 * per post. Never infer this from client state.
 */
export async function decoratePosts(
  posts: PostCard[],
  viewerId: string,
): Promise<DecoratedPost[]> {
  if (posts.length === 0) return [];
  const ids = posts.map((post) => post.id);

  const [likes, saves] = await Promise.all([
    prisma.postLike.findMany({
      where: { userId: viewerId, postId: { in: ids } },
      select: { postId: true },
    }),
    prisma.savedPost.findMany({
      where: { userId: viewerId, postId: { in: ids } },
      select: { postId: true },
    }),
  ]);

  const liked = new Set(likes.map((like) => like.postId));
  const saved = new Set(saves.map((save) => save.postId));

  return posts.map((post) => ({
    ...post,
    likedByMe: liked.has(post.id),
    savedByMe: saved.has(post.id),
  }));
}

/**
 * Feed ranking. Signals, in order of weight: people you follow, knowledge
 * areas you chose, communities you belong to, recency and your own posts.
 * Community posts only enter the candidate set for members; the visibility
 * rule runs in the query, not in the UI.
 */
export async function getFeed(
  viewerId: string,
  options: { limit?: number; authorId?: string; communityId?: string } = {},
): Promise<DecoratedPost[]> {
  const [profile, following, memberships] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: viewerId }, select: { interests: true } }),
    prisma.follow.findMany({ where: { followerId: viewerId }, select: { followingId: true } }),
    prisma.communityMember.findMany({
      where: { userId: viewerId },
      select: { communityId: true },
    }),
  ]);

  const interests = parseStringArray(profile?.interests);
  const followingIds = new Set(following.map((row) => row.followingId));
  const communityIds = new Set(memberships.map((row) => row.communityId));

  const where: Prisma.PostWhereInput = {
    deletedAt: null,
    ...(options.authorId ? { authorId: options.authorId } : {}),
    ...(options.communityId ? { communityId: options.communityId } : {}),
  };

  const candidates = await prisma.post.findMany({
    where,
    include: postInclude,
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const now = Date.now();
  const visible = candidates.filter(
    (post) => !post.communityId || communityIds.has(post.communityId),
  );

  const scored = visible.map((post) => {
    const hoursOld = (now - post.createdAt.getTime()) / 3_600_000;
    let score = Math.max(0, 30 - hoursOld / 8);
    if (followingIds.has(post.authorId)) score += 40;
    if (post.communityId && communityIds.has(post.communityId)) score += 15;
    if (post.area && interests.includes(post.area)) score += 18;
    if (post.authorId === viewerId) score += 3;
    return { post, score };
  });

  scored.sort(
    (a, b) => b.score - a.score || b.post.createdAt.getTime() - a.post.createdAt.getTime(),
  );

  const limit = options.limit ?? 20;
  return decoratePosts(
    scored.slice(0, limit).map((entry) => entry.post),
    viewerId,
  );
}

export async function getVisiblePost(postId: string, viewerId: string) {
  const post = await prisma.post.findFirst({
    where: { id: postId, deletedAt: null },
    include: postInclude,
  });
  if (!post) return null;

  if (post.communityId) {
    const membership = await prisma.communityMember.findUnique({
      where: { communityId_userId: { communityId: post.communityId, userId: viewerId } },
      select: { id: true },
    });
    if (!membership) return null;
  }

  const [decorated] = await decoratePosts([post], viewerId);
  return decorated ?? null;
}

/** Field-level visibility: PRIVATE hides from everyone but the owner. */
export function canSeeField(
  privacy: ProfileData["privacy"],
  field: PrivacyField,
  isOwner: boolean,
): boolean {
  return isOwner || privacy[field] !== "PRIVATE";
}

export type ProfileView = {
  isOwner: boolean;
  restricted: boolean;
  user: {
    id: string;
    displayName: string;
    accountType: string;
    createdAt: Date;
  };
  profile: ProfileData;
  skills: {
    id: string;
    skillKey: string;
    level: string;
    status: string;
    description: string | null;
    validatedAt: Date | null;
    validatedBy: { id: string; displayName: string } | null;
    evidences: { id: string; title: string; url: string; kind: string }[];
  }[];
  portfolio: {
    id: string;
    kind: string;
    title: string;
    issuer: string | null;
    completedAt: Date | null;
    url: string | null;
    description: string | null;
  }[];
  projects: {
    id: string;
    title: string;
    area: string | null;
    completedAt: Date | null;
  }[];
  isFollowing: boolean;
  followers: number;
  following: number;
};

/**
 * Public profile projection. The privacy map is applied here, once, so pages
 * cannot accidentally render a hidden field. Returns `restricted` (instead of
 * pretending the account does not exist) when the whole profile is private.
 */
export async function getProfileView(
  viewerId: string,
  targetId: string,
): Promise<ProfileView | null> {
  const user = await prisma.user.findFirst({
    where: { id: targetId, status: "ACTIVE" },
    select: {
      id: true,
      displayName: true,
      accountType: true,
      createdAt: true,
      profile: true,
      skills: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          skillKey: true,
          level: true,
          status: true,
          description: true,
          validatedAt: true,
          validatedBy: { select: { id: true, displayName: true } },
          evidences: {
            orderBy: { createdAt: "desc" },
            select: { id: true, title: true, url: true, kind: true },
          },
        },
      },
      portfolioItems: {
        orderBy: [{ completedAt: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          kind: true,
          title: true,
          issuer: true,
          completedAt: true,
          url: true,
          description: true,
        },
      },
      projectMemberships: {
        where: { project: { status: "COMPLETED" } },
        select: {
          project: {
            select: { id: true, title: true, area: true, completedAt: true },
          },
        },
      },
      _count: { select: { followers: true, following: true } },
    },
  });

  if (!user) return null;

  const profile = toProfileData(user.profile);
  const isOwner = viewerId === user.id;
  const restricted = !isOwner && profile.privacy.profile === "PRIVATE";

  const isFollowing = isOwner
    ? false
    : Boolean(
        await prisma.follow.findUnique({
          where: {
            followerId_followingId: { followerId: viewerId, followingId: user.id },
          },
          select: { id: true },
        }),
      );

  return {
    isOwner,
    restricted,
    user: {
      id: user.id,
      displayName: user.displayName,
      accountType: user.accountType,
      createdAt: user.createdAt,
    },
    profile,
    skills: user.skills,
    portfolio: user.portfolioItems,
    projects: user.projectMemberships
      .map((membership) => membership.project)
      .sort((a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0))
      .slice(0, 12),
    isFollowing,
    followers: user._count.followers,
    following: user._count.following,
  };
}

export type SuggestedPerson = {
  id: string;
  displayName: string;
  accountType: string;
  headline: string | null;
  sharedInterests: number;
};

export async function suggestedPeople(
  viewerId: string,
  limit = 3,
): Promise<SuggestedPerson[]> {
  const [profile, follows] = await Promise.all([
    prisma.profile.findUnique({ where: { userId: viewerId }, select: { interests: true } }),
    prisma.follow.findMany({ where: { followerId: viewerId }, select: { followingId: true } }),
  ]);

  const interests = new Set(parseStringArray(profile?.interests));
  const excluded = new Set(follows.map((row) => row.followingId));
  excluded.add(viewerId);

  const users = await prisma.user.findMany({
    where: {
      id: { notIn: [...excluded] },
      status: "ACTIVE",
      onboardingCompletedAt: { not: null },
    },
    select: {
      id: true,
      displayName: true,
      accountType: true,
      profile: true,
    },
    orderBy: { createdAt: "asc" },
    take: 100,
  });

  return users
    .map((user) => {
      const data = toProfileData(user.profile);
      const shared = data.interests.filter((interest) => interests.has(interest)).length;
      return {
        id: user.id,
        displayName: user.displayName,
        accountType: user.accountType,
        headline: data.headline,
        sharedInterests: shared,
        visible: data.privacy.profile !== "PRIVATE",
      };
    })
    .filter((person) => person.visible)
    .sort((a, b) => b.sharedInterests - a.sharedInterests || a.displayName.localeCompare(b.displayName))
    .slice(0, limit)
    .map(({ visible: _visible, ...person }) => person);
}

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export async function uniqueCommunitySlug(name: string): Promise<string> {
  const base = slugify(name) || "comunidade";
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const exists = await prisma.community.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}
