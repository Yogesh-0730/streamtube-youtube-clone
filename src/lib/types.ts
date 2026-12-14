export const CATEGORIES = [
  "All",
  "Technology",
  "Web Development",
  "System Design",
  "AI & ML",
  "Gaming",
  "Music",
  "Cinematography",
  "Podcasts",
  "Science",
] as const;

export type CategoryName = (typeof CATEGORIES)[number];

export interface ChannelSummary {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
  bannerUrl?: string | null;
  bio?: string | null;
  subscriberCount: number;
  isSubscribed?: boolean;
}

export interface VideoDTO {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  category: string;
  tags: string[];
  views: number;
  likesCount: number;
  dislikesCount: number;
  commentsCount: number;
  userReaction: "LIKE" | "DISLIKE" | null;
  isPublished: boolean;
  createdAt: string;
  channel: ChannelSummary;
}

export interface CommentDTO {
  id: string;
  content: string;
  videoId: string;
  parentId: string | null;
  createdAt: string;
  author: {
    id: string;
    name: string;
    handle: string;
    avatarUrl: string | null;
  };
  replies?: CommentDTO[];
}

export interface UserSession {
  id: string;
  name: string;
  handle: string;
  email: string;
  avatarUrl: string | null;
}

export function formatViews(views: number): string {
  if (views >= 1_000_000) {
    return `${(views / 1_000_000).toFixed(views >= 10_000_000 ? 0 : 1)}M`;
  }
  if (views >= 1_000) {
    return `${(views / 1_000).toFixed(views >= 10_000 ? 0 : 1)}K`;
  }
  return `${views}`;
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${minutes}:${pad(seconds)}`;
}

export function formatTimeAgo(isoDate: string): string {
  const date = new Date(isoDate);
  const seconds = Math.max(1, Math.floor((Date.now() - date.getTime()) / 1000));
  const intervals: [number, string][] = [
    [31536000, "year"],
    [2592000, "month"],
    [604800, "week"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ];
  for (const [divisor, label] of intervals) {
    const count = Math.floor(seconds / divisor);
    if (count >= 1) {
      return `${count} ${label}${count > 1 ? "s" : ""} ago`;
    }
  }
  return "Just now";
}
