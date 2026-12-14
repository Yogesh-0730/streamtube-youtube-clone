"use client";

import React, { Suspense, use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ThumbsUp,
  ThumbsDown,
  Share2,
  Bell,
  Check,
  MessageSquare,
  CornerDownRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  formatTimeAgo,
  formatViews,
  type CommentDTO,
  type VideoDTO,
} from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { VideoPlayer } from "@/components/VideoPlayer";
import { VideoCard } from "@/components/VideoCard";

function WatchContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, openAuthModal, refreshAuth, showToast } = useApp();

  const watchKey = `${id}|${user?.id ?? "anon"}`;
  const [loadedKey, setLoadedKey] = useState("");
  const [video, setVideo] = useState<VideoDTO | null>(null);
  const [related, setRelated] = useState<VideoDTO[]>([]);
  const [comments, setComments] = useState<CommentDTO[]>([]);
  const loading = loadedKey !== watchKey;
  const [theaterMode, setTheaterMode] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [descExpanded, setDescExpanded] = useState(false);

  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/videos/${id}`, { cache: "no-store" }),
      fetch(`/api/videos/${id}/comments`, { cache: "no-store" }),
    ])
      .then(async ([vidRes, cmtRes]) => {
        if (!active) return;
        if (vidRes.ok) {
          const vidData = (await vidRes.json()) as {
            video: VideoDTO;
            related: VideoDTO[];
          };
          setVideo(vidData.video);
          setRelated(vidData.related);
        } else {
          setVideo(null);
        }
        if (cmtRes.ok) {
          const cmtData = (await cmtRes.json()) as { comments: CommentDTO[] };
          setComments(cmtData.comments);
        }
        setLoadedKey(watchKey);
      })
      .catch(() => {
        if (active) setLoadedKey(watchKey);
      });
    return () => {
      active = false;
    };
  }, [id, watchKey]);

  const handleViewRecorded = useCallback(async () => {
    try {
      const res = await fetch(`/api/videos/${id}/view`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ progressSeconds: 2 }),
      });
      if (res.ok) {
        const data = (await res.json()) as { views: number };
        setVideo((prev) => (prev ? { ...prev, views: data.views } : prev));
      }
    } catch {
      // ignore
    }
  }, [id]);

  async function handleReaction(type: "LIKE" | "DISLIKE") {
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!video) return;
    const res = await fetch(`/api/videos/${video.id}/react`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
    if (res.ok) {
      const data = (await res.json()) as {
        likesCount: number;
        dislikesCount: number;
        userReaction: "LIKE" | "DISLIKE" | null;
      };
      setVideo((prev) => (prev ? { ...prev, ...data } : prev));
    }
  }

  async function handleSubscribe() {
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!video) return;
    const res = await fetch(`/api/channels/${video.channel.id}/subscribe`, {
      method: "POST",
    });
    const data = (await res.json()) as {
      isSubscribed?: boolean;
      subscriberCount?: number;
      error?: string;
    };
    if (!res.ok) {
      showToast(data.error ?? "Unable to update subscription");
      return;
    }
    setVideo((prev) =>
      prev
        ? {
            ...prev,
            channel: {
              ...prev.channel,
              isSubscribed: Boolean(data.isSubscribed),
              subscriberCount: data.subscriberCount ?? prev.channel.subscriberCount,
            },
          }
        : prev
    );
    await refreshAuth();
    showToast(
      data.isSubscribed
        ? `Subscribed to ${video.channel.name}`
        : `Unsubscribed from ${video.channel.name}`
    );
  }

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Video link copied to clipboard");
    } catch {
      showToast("Share URL: " + window.location.href);
    }
  }

  async function handleAddComment(e: React.FormEvent, parentId?: string | null) {
    e.preventDefault();
    if (!user) {
      openAuthModal("login");
      return;
    }
    const text = parentId ? replyText : commentText;
    if (!text.trim() || !video) return;

    setPostingComment(true);
    try {
      const res = await fetch(`/api/videos/${video.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text, parentId: parentId ?? null }),
      });
      if (res.ok) {
        const data = (await res.json()) as { comment: CommentDTO };
        if (parentId) {
          setComments((prev) =>
            prev.map((c) =>
              c.id === parentId
                ? { ...c, replies: [...(c.replies ?? []), data.comment] }
                : c
            )
          );
          setReplyText("");
          setReplyTargetId(null);
        } else {
          setComments((prev) => [data.comment, ...prev]);
          setCommentText("");
        }
        setVideo((prev) =>
          prev ? { ...prev, commentsCount: prev.commentsCount + 1 } : prev
        );
      }
    } finally {
      setPostingComment(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
        <div className="lg:col-span-2 space-y-4">
          <div className="aspect-video w-full rounded-2xl bg-[var(--yt-surface)]" />
          <div className="h-7 w-3/4 rounded bg-[var(--yt-surface)]" />
          <div className="h-12 w-full rounded-xl bg-[var(--yt-surface)]" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-[var(--yt-surface)]" />
          ))}
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <h1 className="text-2xl font-bold">Video not found</h1>
        <p className="text-sm text-[var(--yt-text-muted)] mt-2">
          This video may have been deleted or the URL is incorrect.
        </p>
        <Link
          href="/"
          className="inline-block mt-6 rounded-full bg-blue-600 text-white px-5 py-2 text-sm font-semibold"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const playerNode = (
    <VideoPlayer
      key={video.id}
      src={video.videoUrl}
      poster={video.thumbnailUrl}
      title={video.title}
      theaterMode={theaterMode}
      onToggleTheater={() => setTheaterMode((p) => !p)}
      onViewRecorded={handleViewRecorded}
      onEnded={() => {
        if (autoplay && related.length > 0) {
          router.push(`/watch/${related[0].id}`);
        }
      }}
    />
  );

  return (
    <div className="pb-16">
      {/* Theater Mode Full-Width Player Slot */}
      {theaterMode && <div className="w-full bg-black mb-4">{playerNode}</div>}

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 pt-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Column */}
        <div className="lg:col-span-8 min-w-0">
          {!theaterMode && playerNode}

          {/* Video Title */}
          <h1 className="mt-4 text-xl sm:text-2xl font-bold leading-snug">
            {video.title}
          </h1>

          {/* Channel & Action Bar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href={`/channel/${encodeURIComponent(video.channel.handle)}`}>
                <img
                  src={video.channel.avatarUrl || "/avatars/devforge.svg"}
                  alt={video.channel.name}
                  className="h-10 w-10 rounded-full object-cover"
                />
              </Link>
              <div>
                <Link
                  href={`/channel/${encodeURIComponent(video.channel.handle)}`}
                  className="text-sm sm:text-base font-semibold hover:text-blue-500 transition-colors"
                >
                  {video.channel.name}
                </Link>
                <p className="text-xs text-[var(--yt-text-muted)]">
                  {formatViews(video.channel.subscriberCount)} subscribers
                </p>
              </div>
              {user?.id !== video.channel.id && (
                <button
                  onClick={handleSubscribe}
                  className={`ml-2 flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                    video.channel.isSubscribed
                      ? "bg-[var(--yt-surface)] hover:bg-[var(--yt-surface-hover)] text-[var(--yt-text)]"
                      : "bg-[var(--yt-chip-active-bg)] text-[var(--yt-chip-active-text)] hover:opacity-90"
                  }`}
                >
                  {video.channel.isSubscribed ? (
                    <>
                      <Check className="h-4 w-4" />
                      Subscribed
                    </>
                  ) : (
                    <>
                      <Bell className="h-4 w-4" />
                      Subscribe
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Like / Dislike / Share */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center rounded-full bg-[var(--yt-surface)] overflow-hidden">
                <button
                  onClick={() => handleReaction("LIKE")}
                  className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium hover:bg-[var(--yt-surface-hover)] transition-colors cursor-pointer ${
                    video.userReaction === "LIKE" ? "text-blue-500 font-semibold" : ""
                  }`}
                >
                  <ThumbsUp
                    className={`h-4 w-4 ${video.userReaction === "LIKE" ? "fill-blue-500" : ""}`}
                  />
                  <span>{formatViews(video.likesCount)}</span>
                </button>
                <div className="h-5 w-px bg-[var(--yt-border)]" />
                <button
                  onClick={() => handleReaction("DISLIKE")}
                  aria-label="Dislike"
                  className={`flex items-center gap-1 px-3.5 py-2 text-sm font-medium hover:bg-[var(--yt-surface-hover)] transition-colors cursor-pointer ${
                    video.userReaction === "DISLIKE" ? "text-red-500 font-semibold" : ""
                  }`}
                >
                  <ThumbsDown
                    className={`h-4 w-4 ${video.userReaction === "DISLIKE" ? "fill-red-500" : ""}`}
                  />
                  {video.dislikesCount > 0 && (
                    <span className="text-xs">{video.dislikesCount}</span>
                  )}
                </button>
              </div>

              <button
                onClick={handleShare}
                className="flex items-center gap-1.5 rounded-full bg-[var(--yt-surface)] hover:bg-[var(--yt-surface-hover)] px-4 py-2 text-sm font-medium transition-colors cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                <span>Share</span>
              </button>
            </div>
          </div>

          {/* Description Card */}
          <div className="mt-4 rounded-2xl bg-[var(--yt-surface)] p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2 font-semibold mb-2">
              <span>{video.views.toLocaleString()} views</span>
              <span>•</span>
              <span>{formatTimeAgo(video.createdAt)}</span>
              <span className="rounded-md bg-[var(--yt-chip-hover)] px-2 py-0.5 text-xs font-medium">
                {video.category}
              </span>
            </div>
            <p
              className={`whitespace-pre-line leading-relaxed text-[var(--yt-text)] ${
                descExpanded ? "" : "line-clamp-3"
              }`}
            >
              {video.description || "No description provided."}
            </p>
            {video.tags.length > 0 && descExpanded && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {video.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/results?search_query=${encodeURIComponent(tag)}`}
                    className="text-xs text-blue-500 hover:underline"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
            <button
              onClick={() => setDescExpanded((p) => !p)}
              className="mt-2 flex items-center gap-1 text-xs font-bold hover:underline cursor-pointer"
            >
              {descExpanded ? (
                <>
                  Show less <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Show more <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>

          {/* Comments Section */}
          <section className="mt-6">
            <div className="flex items-center gap-2 mb-4">
              <MessageSquare className="h-5 w-5" />
              <h2 className="text-lg font-bold">
                {comments.reduce((sum, c) => sum + 1 + (c.replies?.length ?? 0), 0)} Comments
              </h2>
            </div>

            {/* Add Comment Box */}
            <form onSubmit={(e) => handleAddComment(e, null)} className="flex gap-3 mb-6">
              <img
                src={user?.avatarUrl || "/avatars/devforge.svg"}
                alt="Your avatar"
                className="h-9 w-9 rounded-full object-cover shrink-0"
              />
              <div className="flex-1">
                <input
                  type="text"
                  value={commentText}
                  onFocus={() => {
                    if (!user) openAuthModal("login");
                  }}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={user ? "Add a comment..." : "Sign in to add a comment..."}
                  className="w-full border-b border-[var(--yt-border)] focus:border-blue-500 bg-transparent pb-2 text-sm focus:outline-none"
                />
                {commentText.trim() && (
                  <div className="mt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCommentText("")}
                      className="rounded-full px-3.5 py-1.5 text-xs font-semibold hover:bg-[var(--yt-surface)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={postingComment}
                      className="rounded-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      Comment
                    </button>
                  </div>
                )}
              </div>
            </form>

            {/* Comment List */}
            <div className="space-y-5">
              {comments.map((c) => (
                <div key={c.id} className="space-y-3">
                  <div className="flex gap-3 items-start">
                    <Link href={`/channel/${encodeURIComponent(c.author.handle)}`}>
                      <img
                        src={c.author.avatarUrl || "/avatars/devforge.svg"}
                        alt={c.author.name}
                        className="h-9 w-9 rounded-full object-cover shrink-0"
                      />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <Link
                          href={`/channel/${encodeURIComponent(c.author.handle)}`}
                          className="font-semibold hover:underline"
                        >
                          {c.author.handle}
                        </Link>
                        <span className="text-[var(--yt-text-muted)]">
                          {formatTimeAgo(c.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed">{c.content}</p>
                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            openAuthModal("login");
                            return;
                          }
                          setReplyTargetId((prev) => (prev === c.id ? null : c.id));
                        }}
                        className="mt-1.5 text-xs font-semibold text-[var(--yt-text-muted)] hover:text-[var(--yt-text)] cursor-pointer"
                      >
                        Reply
                      </button>

                      {replyTargetId === c.id && (
                        <form
                          onSubmit={(e) => handleAddComment(e, c.id)}
                          className="mt-2.5 flex gap-2"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={`Reply to ${c.author.handle}...`}
                            className="flex-1 border-b border-[var(--yt-border)] focus:border-blue-500 bg-transparent pb-1.5 text-sm focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setReplyTargetId(null);
                              setReplyText("");
                            }}
                            className="rounded-full px-3 py-1 text-xs hover:bg-[var(--yt-surface)] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={postingComment || !replyText.trim()}
                            className="rounded-full bg-blue-600 text-white px-3.5 py-1 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                          >
                            Reply
                          </button>
                        </form>
                      )}
                    </div>
                  </div>

                  {/* Nested Replies */}
                  {c.replies && c.replies.length > 0 && (
                    <div className="ml-12 space-y-3 border-l-2 border-[var(--yt-border)] pl-4">
                      {c.replies.map((rep) => (
                        <div key={rep.id} className="flex gap-2.5 items-start">
                          <CornerDownRight className="h-3.5 w-3.5 text-[var(--yt-text-muted)] mt-1 shrink-0" />
                          <img
                            src={rep.author.avatarUrl || "/avatars/devforge.svg"}
                            alt={rep.author.name}
                            className="h-7 w-7 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-semibold">{rep.author.handle}</span>
                              <span className="text-[var(--yt-text-muted)]">
                                {formatTimeAgo(rep.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-sm">{rep.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Up Next Sidebar */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--yt-border)]">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--yt-text-muted)]">
              Up Next
            </h2>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <span>Autoplay</span>
              <input
                type="checkbox"
                checked={autoplay}
                onChange={(e) => setAutoplay(e.target.checked)}
                className="accent-blue-600 h-4 w-4 cursor-pointer"
              />
            </label>
          </div>

          <div className="space-y-3">
            {related.map((item) => (
              <VideoCard key={item.id} video={item} variant="compact" />
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function WatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
          <div className="lg:col-span-2 space-y-4">
            <div className="aspect-video w-full rounded-2xl bg-[var(--yt-surface)]" />
            <div className="h-7 w-3/4 rounded bg-[var(--yt-surface)]" />
          </div>
          <div className="space-y-3">
            <div className="h-24 rounded-xl bg-[var(--yt-surface)]" />
            <div className="h-24 rounded-xl bg-[var(--yt-surface)]" />
          </div>
        </div>
      }
    >
      <WatchContent params={params} />
    </Suspense>
  );
}
