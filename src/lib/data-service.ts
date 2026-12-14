import crypto from "node:crypto";
import { hashPassword, verifyPassword } from "./auth";
import { getPrisma, isDatabaseConfigured } from "./prisma";
import { SEED_COMMENTS, SEED_USERS, SEED_VIDEOS } from "./seed-data";
import type { ChannelSummary, CommentDTO, UserSession, VideoDTO } from "./types";

type FeedType = "home" | "trending" | "subscriptions" | "history" | "liked";

interface ListVideosParams {
  category?: string;
  q?: string;
  feed?: FeedType;
  channelId?: string;
  currentUserId?: string | null;
  limit?: number;
}

interface CreateVideoInput {
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  category: string;
  tags: string[];
}

// ---------------------------------------------------------------------------
// In-Memory Demo Store (used only when DATABASE_URL is not configured)
// ---------------------------------------------------------------------------
interface DemoUser extends UserSession {
  passwordHash: string;
  bannerUrl: string | null;
  bio: string | null;
  createdAt: string;
}

interface DemoVideo {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  category: string;
  tags: string[];
  views: number;
  isPublished: boolean;
  channelId: string;
  createdAt: string;
}

interface DemoComment {
  id: string;
  content: string;
  videoId: string;
  authorId: string;
  parentId: string | null;
  createdAt: string;
}

interface DemoStore {
  version: number;
  users: DemoUser[];
  videos: DemoVideo[];
  comments: DemoComment[];
  subscriptions: Array<{ subscriberId: string; channelId: string }>;
  reactions: Array<{ userId: string; videoId: string; type: "LIKE" | "DISLIKE" }>;
  history: Array<{ userId: string; videoId: string; progressSeconds: number; watchedAt: string }>;
}

const DEMO_STORE_VERSION = 7;

const globalForDemo = globalThis as unknown as { __ytDemoStore?: DemoStore };

function getDemoStore(): DemoStore {
  if (!globalForDemo.__ytDemoStore || globalForDemo.__ytDemoStore.version !== DEMO_STORE_VERSION) {
    // Pre-computed bcrypt hash for "password123" is generated lazily on login if empty,
    // or we use a deterministic placeholder that verifies via plain check in demo mode when needed.
    const users: DemoUser[] = SEED_USERS.map((u) => ({
      id: u.id,
      name: u.name,
      handle: u.handle,
      email: u.email,
      avatarUrl: u.avatarUrl,
      bannerUrl: u.bannerUrl,
      bio: u.bio,
      passwordHash: "__DEMO_DEFAULT_PASSWORD__",
      createdAt: new Date(Date.now() - 60 * 86400_000).toISOString(),
    }));

    const videos: DemoVideo[] = SEED_VIDEOS.map((v) => ({
      id: v.id,
      title: v.title,
      description: v.description,
      videoUrl: v.videoUrl,
      thumbnailUrl: v.thumbnailUrl,
      duration: v.duration,
      category: v.category,
      tags: v.tags,
      views: v.views,
      isPublished: true,
      channelId: v.channelId,
      createdAt: new Date(Date.now() - v.daysAgo * 86400_000).toISOString(),
    }));

    const comments: DemoComment[] = SEED_COMMENTS.map((c) => ({
      id: c.id,
      content: c.content,
      videoId: c.videoId,
      authorId: c.authorId,
      parentId: c.parentId ?? null,
      createdAt: new Date(Date.now() - c.hoursAgo * 3600_000).toISOString(),
    }));

    globalForDemo.__ytDemoStore = {
      version: DEMO_STORE_VERSION,
      users,
      videos,
      comments,
      subscriptions: [
        { subscriberId: "user_cloudscale", channelId: "user_devforge" },
        { subscriberId: "user_quantum", channelId: "user_devforge" },
        { subscriberId: "user_synthwave", channelId: "user_devforge" },
        { subscriberId: "user_devforge", channelId: "user_blender" },
        { subscriberId: "user_cloudscale", channelId: "user_blender" },
        { subscriberId: "user_devforge", channelId: "user_cloudscale" },
        { subscriberId: "user_quantum", channelId: "user_synthwave" },
      ],
      reactions: [
        { userId: "user_cloudscale", videoId: "vid_sys_design", type: "LIKE" },
        { userId: "user_quantum", videoId: "vid_sys_design", type: "LIKE" },
        { userId: "user_synthwave", videoId: "vid_nextjs_arch", type: "LIKE" },
        { userId: "user_devforge", videoId: "vid_bunny_4k", type: "LIKE" },
      ],
      history: [],
    };
  }
  return globalForDemo.__ytDemoStore;
}

function hydrateDemoVideo(
  store: DemoStore,
  v: DemoVideo,
  currentUserId?: string | null
): VideoDTO {
  const channelUser = store.users.find((u) => u.id === v.channelId) ?? store.users[0];
  const subscriberCount = store.subscriptions.filter((s) => s.channelId === channelUser.id).length;
  const isSubscribed = currentUserId
    ? store.subscriptions.some(
        (s) => s.channelId === channelUser.id && s.subscriberId === currentUserId
      )
    : false;
  const likesCount = store.reactions.filter(
    (r) => r.videoId === v.id && r.type === "LIKE"
  ).length;
  const dislikesCount = store.reactions.filter(
    (r) => r.videoId === v.id && r.type === "DISLIKE"
  ).length;
  const userReaction = currentUserId
    ? store.reactions.find((r) => r.videoId === v.id && r.userId === currentUserId)?.type ?? null
    : null;
  const commentsCount = store.comments.filter((c) => c.videoId === v.id).length;

  return {
    id: v.id,
    title: v.title,
    description: v.description,
    videoUrl: v.videoUrl,
    thumbnailUrl: v.thumbnailUrl,
    duration: v.duration,
    category: v.category,
    tags: v.tags,
    views: v.views,
    likesCount,
    dislikesCount,
    commentsCount,
    userReaction,
    isPublished: v.isPublished,
    createdAt: v.createdAt,
    channel: {
      id: channelUser.id,
      name: channelUser.name,
      handle: channelUser.handle,
      avatarUrl: channelUser.avatarUrl,
      bannerUrl: channelUser.bannerUrl,
      bio: channelUser.bio,
      subscriberCount,
      isSubscribed,
    },
  };
}

// ---------------------------------------------------------------------------
// Public Service API
// ---------------------------------------------------------------------------

export async function listVideos(params: ListVideosParams): Promise<VideoDTO[]> {
  const { category, q, feed = "home", channelId, currentUserId, limit = 40 } = params;
  const query = q?.trim().toLowerCase() ?? "";
  const cat = category?.trim() ?? "";

  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    let videos = store.videos.filter((v) => v.isPublished);

    if (channelId) {
      videos = videos.filter((v) => v.channelId === channelId);
    }

    if (cat && cat !== "All") {
      videos = videos.filter((v) => v.category.toLowerCase() === cat.toLowerCase());
    }

    if (query) {
      videos = videos.filter((v) => {
        const ch = store.users.find((u) => u.id === v.channelId);
        return (
          v.title.toLowerCase().includes(query) ||
          v.description.toLowerCase().includes(query) ||
          v.category.toLowerCase().includes(query) ||
          v.tags.some((t) => t.toLowerCase().includes(query)) ||
          (ch?.name.toLowerCase().includes(query) ?? false)
        );
      });
    }

    if (feed === "subscriptions") {
      if (!currentUserId) return [];
      const subChannelIds = new Set(
        store.subscriptions
          .filter((s) => s.subscriberId === currentUserId)
          .map((s) => s.channelId)
      );
      videos = videos.filter((v) => subChannelIds.has(v.channelId));
    } else if (feed === "history") {
      if (!currentUserId) return [];
      const historyOrdered = store.history
        .filter((h) => h.userId === currentUserId)
        .sort((a, b) => b.watchedAt.localeCompare(a.watchedAt));
      const vidMap = new Map(videos.map((v) => [v.id, v]));
      return historyOrdered
        .map((h) => vidMap.get(h.videoId))
        .filter((v): v is DemoVideo => Boolean(v))
        .slice(0, limit)
        .map((v) => hydrateDemoVideo(store, v, currentUserId));
    } else if (feed === "liked") {
      if (!currentUserId) return [];
      const likedIds = new Set(
        store.reactions
          .filter((r) => r.userId === currentUserId && r.type === "LIKE")
          .map((r) => r.videoId)
      );
      videos = videos.filter((v) => likedIds.has(v.id));
    }

    if (feed === "trending") {
      videos = [...videos].sort((a, b) => b.views - a.views);
    } else {
      videos = [...videos].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    return videos.slice(0, limit).map((v) => hydrateDemoVideo(store, v, currentUserId));
  }

  // PostgreSQL via Prisma
  const prisma = getPrisma();

  if (feed === "history") {
    if (!currentUserId) return [];
    const historyRows = await prisma.watchHistory.findMany({
      where: { userId: currentUserId },
      orderBy: { watchedAt: "desc" },
      take: limit,
      include: {
        video: {
          include: {
            channel: { include: { _count: { select: { subscribers: true } } } },
            reactions: true,
            _count: { select: { comments: true } },
          },
        },
      },
    });
    const subSet = await getUserSubscribedSet(currentUserId);
    return historyRows.map((h) => mapPrismaVideo(h.video, currentUserId, subSet));
  }

  if (feed === "subscriptions" && !currentUserId) return [];
  if (feed === "liked" && !currentUserId) return [];

  const subSet = currentUserId ? await getUserSubscribedSet(currentUserId) : new Set<string>();

  const where: Record<string, unknown> = { isPublished: true };
  if (channelId) where.channelId = channelId;
  if (cat && cat !== "All") where.category = cat;
  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { description: { contains: query, mode: "insensitive" } },
      { category: { contains: query, mode: "insensitive" } },
      { channel: { name: { contains: query, mode: "insensitive" } } },
    ];
  }
  if (feed === "subscriptions" && currentUserId) {
    where.channelId = { in: Array.from(subSet) };
  }
  if (feed === "liked" && currentUserId) {
    where.reactions = { some: { userId: currentUserId, type: "LIKE" } };
  }

  const rows = await prisma.video.findMany({
    where,
    orderBy: feed === "trending" ? { views: "desc" } : { createdAt: "desc" },
    take: limit,
    include: {
      channel: { include: { _count: { select: { subscribers: true } } } },
      reactions: true,
      _count: { select: { comments: true } },
    },
  });

  return rows.map((row) => mapPrismaVideo(row, currentUserId ?? null, subSet));
}

async function getUserSubscribedSet(userId: string): Promise<Set<string>> {
  const prisma = getPrisma();
  const subs = await prisma.subscription.findMany({
    where: { subscriberId: userId },
    select: { channelId: true },
  });
  return new Set(subs.map((s) => s.channelId));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapPrismaVideo(row: any, currentUserId: string | null, subSet: Set<string>): VideoDTO {
  const likesCount = row.reactions.filter((r: { type: string }) => r.type === "LIKE").length;
  const dislikesCount = row.reactions.filter((r: { type: string }) => r.type === "DISLIKE").length;
  const userReaction = currentUserId
    ? row.reactions.find((r: { userId: string }) => r.userId === currentUserId)?.type ?? null
    : null;

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    videoUrl: row.videoUrl,
    thumbnailUrl: row.thumbnailUrl,
    duration: row.duration,
    category: row.category,
    tags: row.tags,
    views: row.views,
    likesCount,
    dislikesCount,
    commentsCount: row._count.comments,
    userReaction,
    isPublished: row.isPublished,
    createdAt: row.createdAt.toISOString(),
    channel: {
      id: row.channel.id,
      name: row.channel.name,
      handle: row.channel.handle,
      avatarUrl: row.channel.avatarUrl,
      bannerUrl: row.channel.bannerUrl,
      bio: row.channel.bio,
      subscriberCount: row.channel._count.subscribers,
      isSubscribed: subSet.has(row.channel.id),
    },
  };
}

export async function getVideoById(
  id: string,
  currentUserId?: string | null
): Promise<VideoDTO | null> {
  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const video = store.videos.find((v) => v.id === id);
    if (!video) return null;
    return hydrateDemoVideo(store, video, currentUserId);
  }

  const prisma = getPrisma();
  const row = await prisma.video.findUnique({
    where: { id },
    include: {
      channel: { include: { _count: { select: { subscribers: true } } } },
      reactions: true,
      _count: { select: { comments: true } },
    },
  });
  if (!row) return null;
  const subSet = currentUserId ? await getUserSubscribedSet(currentUserId) : new Set<string>();
  return mapPrismaVideo(row, currentUserId ?? null, subSet);
}

export async function recordView(
  videoId: string,
  userId?: string | null,
  progressSeconds = 0
): Promise<{ views: number } | null> {
  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const video = store.videos.find((v) => v.id === videoId);
    if (!video) return null;
    video.views += 1;
    if (userId) {
      const existing = store.history.find(
        (h) => h.userId === userId && h.videoId === videoId
      );
      const now = new Date().toISOString();
      if (existing) {
        existing.progressSeconds = Math.max(existing.progressSeconds, progressSeconds);
        existing.watchedAt = now;
      } else {
        store.history.push({ userId, videoId, progressSeconds, watchedAt: now });
      }
    }
    return { views: video.views };
  }

  const prisma = getPrisma();
  const updated = await prisma.video.update({
    where: { id: videoId },
    data: { views: { increment: 1 } },
    select: { views: true },
  });
  if (userId) {
    await prisma.watchHistory.upsert({
      where: { userId_videoId: { userId, videoId } },
      update: { progressSeconds },
      create: { userId, videoId, progressSeconds },
    });
  }
  return updated;
}

export async function toggleReaction(
  videoId: string,
  userId: string,
  type: "LIKE" | "DISLIKE"
): Promise<{ likesCount: number; dislikesCount: number; userReaction: "LIKE" | "DISLIKE" | null }> {
  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const idx = store.reactions.findIndex(
      (r) => r.videoId === videoId && r.userId === userId
    );
    let userReaction: "LIKE" | "DISLIKE" | null = type;
    if (idx >= 0) {
      if (store.reactions[idx].type === type) {
        store.reactions.splice(idx, 1);
        userReaction = null;
      } else {
        store.reactions[idx].type = type;
      }
    } else {
      store.reactions.push({ userId, videoId, type });
    }
    const likesCount = store.reactions.filter(
      (r) => r.videoId === videoId && r.type === "LIKE"
    ).length;
    const dislikesCount = store.reactions.filter(
      (r) => r.videoId === videoId && r.type === "DISLIKE"
    ).length;
    return { likesCount, dislikesCount, userReaction };
  }

  const prisma = getPrisma();
  const existing = await prisma.videoReaction.findUnique({
    where: { userId_videoId: { userId, videoId } },
  });

  let userReaction: "LIKE" | "DISLIKE" | null = type;
  if (existing) {
    if (existing.type === type) {
      await prisma.videoReaction.delete({ where: { id: existing.id } });
      userReaction = null;
    } else {
      await prisma.videoReaction.update({
        where: { id: existing.id },
        data: { type },
      });
    }
  } else {
    await prisma.videoReaction.create({
      data: { userId, videoId, type },
    });
  }

  const [likesCount, dislikesCount] = await Promise.all([
    prisma.videoReaction.count({ where: { videoId, type: "LIKE" } }),
    prisma.videoReaction.count({ where: { videoId, type: "DISLIKE" } }),
  ]);

  return { likesCount, dislikesCount, userReaction };
}

export async function listComments(videoId: string): Promise<CommentDTO[]> {
  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const all = store.comments
      .filter((c) => c.videoId === videoId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const mapComment = (c: DemoComment): CommentDTO => {
      const author = store.users.find((u) => u.id === c.authorId) ?? store.users[0];
      return {
        id: c.id,
        content: c.content,
        videoId: c.videoId,
        parentId: c.parentId,
        createdAt: c.createdAt,
        author: {
          id: author.id,
          name: author.name,
          handle: author.handle,
          avatarUrl: author.avatarUrl,
        },
      };
    };

    const topLevel = all.filter((c) => !c.parentId).map(mapComment);
    for (const parent of topLevel) {
      parent.replies = all
        .filter((c) => c.parentId === parent.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map(mapComment);
    }
    return topLevel;
  }

  const prisma = getPrisma();
  const rows = await prisma.comment.findMany({
    where: { videoId, parentId: null },
    orderBy: { createdAt: "desc" },
    include: {
      author: { select: { id: true, name: true, handle: true, avatarUrl: true } },
      replies: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { id: true, name: true, handle: true, avatarUrl: true } },
        },
      },
    },
  });

  return rows.map((r) => ({
    id: r.id,
    content: r.content,
    videoId: r.videoId,
    parentId: r.parentId,
    createdAt: r.createdAt.toISOString(),
    author: r.author,
    replies: r.replies.map((rep) => ({
      id: rep.id,
      content: rep.content,
      videoId: rep.videoId,
      parentId: rep.parentId,
      createdAt: rep.createdAt.toISOString(),
      author: rep.author,
    })),
  }));
}

export async function createComment(
  videoId: string,
  authorId: string,
  content: string,
  parentId?: string | null
): Promise<CommentDTO> {
  const clean = content.trim();
  if (!clean) throw new Error("Comment cannot be empty");

  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const author = store.users.find((u) => u.id === authorId);
    if (!author) throw new Error("User not found");
    const comment: DemoComment = {
      id: `cmt_${crypto.randomUUID().slice(0, 8)}`,
      content: clean,
      videoId,
      authorId,
      parentId: parentId ?? null,
      createdAt: new Date().toISOString(),
    };
    store.comments.unshift(comment);
    return {
      id: comment.id,
      content: comment.content,
      videoId: comment.videoId,
      parentId: comment.parentId,
      createdAt: comment.createdAt,
      author: {
        id: author.id,
        name: author.name,
        handle: author.handle,
        avatarUrl: author.avatarUrl,
      },
      replies: [],
    };
  }

  const prisma = getPrisma();
  const created = await prisma.comment.create({
    data: {
      content: clean,
      videoId,
      authorId,
      parentId: parentId ?? null,
    },
    include: {
      author: { select: { id: true, name: true, handle: true, avatarUrl: true } },
    },
  });

  return {
    id: created.id,
    content: created.content,
    videoId: created.videoId,
    parentId: created.parentId,
    createdAt: created.createdAt.toISOString(),
    author: created.author,
    replies: [],
  };
}

export async function toggleSubscription(
  channelId: string,
  subscriberId: string
): Promise<{ isSubscribed: boolean; subscriberCount: number }> {
  if (channelId === subscriberId) {
    throw new Error("You cannot subscribe to your own channel");
  }

  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const idx = store.subscriptions.findIndex(
      (s) => s.channelId === channelId && s.subscriberId === subscriberId
    );
    let isSubscribed = true;
    if (idx >= 0) {
      store.subscriptions.splice(idx, 1);
      isSubscribed = false;
    } else {
      store.subscriptions.push({ channelId, subscriberId });
    }
    const subscriberCount = store.subscriptions.filter(
      (s) => s.channelId === channelId
    ).length;
    return { isSubscribed, subscriberCount };
  }

  const prisma = getPrisma();
  const existing = await prisma.subscription.findUnique({
    where: { subscriberId_channelId: { subscriberId, channelId } },
  });

  let isSubscribed = true;
  if (existing) {
    await prisma.subscription.delete({ where: { id: existing.id } });
    isSubscribed = false;
  } else {
    await prisma.subscription.create({ data: { subscriberId, channelId } });
  }

  const subscriberCount = await prisma.subscription.count({
    where: { channelId },
  });
  return { isSubscribed, subscriberCount };
}

export async function getChannelByHandleOrId(
  handleOrId: string,
  currentUserId?: string | null
): Promise<{ channel: ChannelSummary; videos: VideoDTO[] } | null> {
  const decoded = decodeURIComponent(handleOrId);
  const normalizedHandle = decoded.startsWith("@") ? decoded : `@${decoded}`;

  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const user = store.users.find(
      (u) =>
        u.id === decoded ||
        u.handle.toLowerCase() === decoded.toLowerCase() ||
        u.handle.toLowerCase() === normalizedHandle.toLowerCase()
    );
    if (!user) return null;

    const subscriberCount = store.subscriptions.filter((s) => s.channelId === user.id).length;
    const isSubscribed = currentUserId
      ? store.subscriptions.some(
          (s) => s.channelId === user.id && s.subscriberId === currentUserId
        )
      : false;

    const videos = store.videos
      .filter((v) => v.channelId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((v) => hydrateDemoVideo(store, v, currentUserId));

    return {
      channel: {
        id: user.id,
        name: user.name,
        handle: user.handle,
        avatarUrl: user.avatarUrl,
        bannerUrl: user.bannerUrl,
        bio: user.bio,
        subscriberCount,
        isSubscribed,
      },
      videos,
    };
  }

  const prisma = getPrisma();
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { id: decoded },
        { handle: { equals: decoded, mode: "insensitive" } },
        { handle: { equals: normalizedHandle, mode: "insensitive" } },
      ],
    },
    include: { _count: { select: { subscribers: true } } },
  });
  if (!user) return null;

  const isSubscribed = currentUserId
    ? Boolean(
        await prisma.subscription.findUnique({
          where: {
            subscriberId_channelId: { subscriberId: currentUserId, channelId: user.id },
          },
        })
      )
    : false;

  const videos = await listVideos({ channelId: user.id, currentUserId });

  return {
    channel: {
      id: user.id,
      name: user.name,
      handle: user.handle,
      avatarUrl: user.avatarUrl,
      bannerUrl: user.bannerUrl,
      bio: user.bio,
      subscriberCount: user._count.subscribers,
      isSubscribed,
    },
    videos,
  };
}

export async function listUserSubscriptions(userId: string): Promise<ChannelSummary[]> {
  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const channelIds = store.subscriptions
      .filter((s) => s.subscriberId === userId)
      .map((s) => s.channelId);
    return channelIds
      .map((cid) => store.users.find((u) => u.id === cid))
      .filter((u): u is DemoUser => Boolean(u))
      .map((u) => ({
        id: u.id,
        name: u.name,
        handle: u.handle,
        avatarUrl: u.avatarUrl,
        subscriberCount: store.subscriptions.filter((s) => s.channelId === u.id).length,
        isSubscribed: true,
      }));
  }

  const prisma = getPrisma();
  const subs = await prisma.subscription.findMany({
    where: { subscriberId: userId },
    include: {
      channel: { include: { _count: { select: { subscribers: true } } } },
    },
  });

  return subs.map((s) => ({
    id: s.channel.id,
    name: s.channel.name,
    handle: s.channel.handle,
    avatarUrl: s.channel.avatarUrl,
    subscriberCount: s.channel._count.subscribers,
    isSubscribed: true,
  }));
}

export async function createVideo(
  input: CreateVideoInput,
  channelId: string
): Promise<VideoDTO> {
  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const newVid: DemoVideo = {
      id: `vid_${crypto.randomUUID().slice(0, 8)}`,
      title: input.title.trim(),
      description: input.description.trim(),
      videoUrl: input.videoUrl,
      thumbnailUrl: input.thumbnailUrl,
      duration: Math.max(1, Math.round(input.duration)),
      category: input.category || "Technology",
      tags: input.tags,
      views: 0,
      isPublished: true,
      channelId,
      createdAt: new Date().toISOString(),
    };
    store.videos.unshift(newVid);
    return hydrateDemoVideo(store, newVid, channelId);
  }

  const prisma = getPrisma();
  const created = await prisma.video.create({
    data: {
      title: input.title.trim(),
      description: input.description.trim(),
      videoUrl: input.videoUrl,
      thumbnailUrl: input.thumbnailUrl,
      duration: Math.max(1, Math.round(input.duration)),
      category: input.category || "Technology",
      tags: input.tags,
      channelId,
    },
    include: {
      channel: { include: { _count: { select: { subscribers: true } } } },
      reactions: true,
      _count: { select: { comments: true } },
    },
  });
  return mapPrismaVideo(created, channelId, new Set());
}

export async function deleteVideo(videoId: string, channelId: string): Promise<boolean> {
  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const idx = store.videos.findIndex(
      (v) => v.id === videoId && v.channelId === channelId
    );
    if (idx < 0) return false;
    store.videos.splice(idx, 1);
    return true;
  }

  const prisma = getPrisma();
  const existing = await prisma.video.findUnique({
    where: { id: videoId },
    select: { channelId: true },
  });
  if (!existing || existing.channelId !== channelId) return false;
  await prisma.video.delete({ where: { id: videoId } });
  return true;
}

export async function updateVideo(
  videoId: string,
  channelId: string,
  patch: { title?: string; description?: string; category?: string }
): Promise<VideoDTO | null> {
  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const vid = store.videos.find(
      (v) => v.id === videoId && v.channelId === channelId
    );
    if (!vid) return null;
    if (patch.title !== undefined) vid.title = patch.title.trim();
    if (patch.description !== undefined) vid.description = patch.description.trim();
    if (patch.category !== undefined) vid.category = patch.category;
    return hydrateDemoVideo(store, vid, channelId);
  }

  const prisma = getPrisma();
  const existing = await prisma.video.findUnique({
    where: { id: videoId },
    select: { channelId: true },
  });
  if (!existing || existing.channelId !== channelId) return null;

  const updated = await prisma.video.update({
    where: { id: videoId },
    data: {
      ...(patch.title !== undefined ? { title: patch.title.trim() } : {}),
      ...(patch.description !== undefined ? { description: patch.description.trim() } : {}),
      ...(patch.category !== undefined ? { category: patch.category } : {}),
    },
    include: {
      channel: { include: { _count: { select: { subscribers: true } } } },
      reactions: true,
      _count: { select: { comments: true } },
    },
  });
  return mapPrismaVideo(updated, channelId, new Set());
}

export async function registerUser(input: {
  name: string;
  handle: string;
  email: string;
  password: string;
}): Promise<UserSession> {
  const cleanEmail = input.email.trim().toLowerCase();
  const rawHandle = input.handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
  const cleanHandle = `@${rawHandle || "creator"}`;
  const passwordHash = await hashPassword(input.password);

  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    if (store.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error("An account with this email already exists");
    }
    if (store.users.some((u) => u.handle.toLowerCase() === cleanHandle)) {
      throw new Error("This channel handle is already taken");
    }
    const newUser: DemoUser = {
      id: `user_${crypto.randomUUID().slice(0, 8)}`,
      name: input.name.trim(),
      handle: cleanHandle,
      email: cleanEmail,
      avatarUrl: "/avatars/devforge.svg",
      bannerUrl: "/thumbnails/nextjs-arch.svg",
      bio: "Creator on StreamTube",
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    return {
      id: newUser.id,
      name: newUser.name,
      handle: newUser.handle,
      email: newUser.email,
      avatarUrl: newUser.avatarUrl,
    };
  }

  const prisma = getPrisma();
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: cleanEmail }, { handle: cleanHandle }] },
  });
  if (existing) {
    throw new Error(
      existing.email === cleanEmail
        ? "An account with this email already exists"
        : "This channel handle is already taken"
    );
  }

  const created = await prisma.user.create({
    data: {
      name: input.name.trim(),
      handle: cleanHandle,
      email: cleanEmail,
      passwordHash,
      avatarUrl: "/avatars/devforge.svg",
      bannerUrl: "/thumbnails/nextjs-arch.svg",
      bio: "Creator on StreamTube",
    },
  });

  return {
    id: created.id,
    name: created.name,
    handle: created.handle,
    email: created.email,
    avatarUrl: created.avatarUrl,
  };
}

export async function authenticateUser(
  email: string,
  password: string
): Promise<UserSession | null> {
  const cleanEmail = email.trim().toLowerCase();

  if (!isDatabaseConfigured()) {
    const store = getDemoStore();
    const user = store.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) return null;
    const valid =
      user.passwordHash === "__DEMO_DEFAULT_PASSWORD__"
        ? password === "password123"
        : await verifyPassword(password, user.passwordHash);
    if (!valid) return null;
    return {
      id: user.id,
      name: user.name,
      handle: user.handle,
      email: user.email,
      avatarUrl: user.avatarUrl,
    };
  }

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (!user) return null;
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return null;
  return {
    id: user.id,
    name: user.name,
    handle: user.handle,
    email: user.email,
    avatarUrl: user.avatarUrl,
  };
}
