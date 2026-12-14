"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Flame, History, ThumbsUp, Tv, VideoOff } from "lucide-react";
import { CATEGORIES, type VideoDTO } from "@/lib/types";
import { useApp } from "./AppProvider";
import { VideoCard } from "./VideoCard";

export function HomeFeedClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, openAuthModal } = useApp();

  const feed = searchParams.get("feed") ?? "home";
  const category = searchParams.get("category") ?? "All";
  const q = searchParams.get("q") ?? "";

  const queryKey = `${feed}|${category}|${q}|${user?.id ?? "anon"}`;
  const [feedState, setFeedState] = useState<{ key: string; videos: VideoDTO[] }>({
    key: "",
    videos: [],
  });
  const loading = feedState.key !== queryKey;
  const videos = feedState.videos;

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (feed && feed !== "home") params.set("feed", feed);
    if (category && category !== "All") params.set("category", category);
    if (q) params.set("q", q);

    fetch(`/api/videos?${params.toString()}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { videos: [] }))
      .then((data: { videos?: VideoDTO[] }) => {
        if (active) {
          setFeedState({ key: queryKey, videos: data.videos ?? [] });
        }
      })
      .catch(() => {
        if (active) {
          setFeedState({ key: queryKey, videos: [] });
        }
      });

    return () => {
      active = false;
    };
  }, [feed, category, q, queryKey]);

  function selectCategory(cat: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (cat === "All") {
      params.delete("category");
    } else {
      params.set("category", cat);
    }
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/");
  }

  const feedMeta: Record<
    string,
    { title: string; subtitle: string; icon?: React.ReactNode; requiresAuth?: boolean }
  > = {
    trending: {
      title: "Trending Now",
      subtitle: "Most watched videos across StreamTube",
      icon: <Flame className="h-6 w-6 text-[var(--yt-red)]" />,
    },
    subscriptions: {
      title: "Subscriptions",
      subtitle: "Latest uploads from channels you follow",
      icon: <Tv className="h-6 w-6 text-blue-500" />,
      requiresAuth: true,
    },
    history: {
      title: "Watch History",
      subtitle: "Videos you recently watched",
      icon: <History className="h-6 w-6 text-emerald-500" />,
      requiresAuth: true,
    },
    liked: {
      title: "Liked Videos",
      subtitle: "Videos you gave a thumbs up",
      icon: <ThumbsUp className="h-6 w-6 text-amber-500" />,
      requiresAuth: true,
    },
  };

  const activeMeta = feedMeta[feed];

  return (
    <div className="px-4 sm:px-6 pb-12">
      {/* Category Chips Bar */}
      {feed === "home" && (
        <div className="sticky top-14 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-[var(--yt-bg)]/95 backdrop-blur-md flex items-center gap-2.5 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                onClick={() => selectCategory(cat)}
                className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--yt-chip-active-bg)] text-[var(--yt-chip-active-text)]"
                    : "bg-[var(--yt-chip-bg)] hover:bg-[var(--yt-chip-hover)] text-[var(--yt-text)]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Feed Header for Trending / Subscriptions / History / Liked */}
      {activeMeta && (
        <div className="py-5 mb-2 border-b border-[var(--yt-border)] flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-[var(--yt-surface)]">{activeMeta.icon}</div>
          <div>
            <h1 className="text-xl font-bold">{activeMeta.title}</h1>
            <p className="text-xs text-[var(--yt-text-muted)]">{activeMeta.subtitle}</p>
          </div>
        </div>
      )}

      {/* Auth Gate for Personal Feeds */}
      {activeMeta?.requiresAuth && !user ? (
        <div className="mt-16 flex flex-col items-center justify-center text-center max-w-md mx-auto">
          <div className="h-16 w-16 rounded-full bg-[var(--yt-surface)] flex items-center justify-center mb-4">
            {activeMeta.icon}
          </div>
          <h2 className="text-lg font-semibold">Sign in to view {activeMeta.title}</h2>
          <p className="text-sm text-[var(--yt-text-muted)] mt-1">
            Sign in with your account or try the one-click Demo Creator login to access personalized feeds.
          </p>
          <button
            onClick={() => openAuthModal("login")}
            className="mt-5 rounded-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 text-sm font-semibold cursor-pointer"
          >
            Sign in
          </button>
        </div>
      ) : loading ? (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="animate-pulse">
              <div className="aspect-video w-full rounded-xl bg-[var(--yt-surface)]" />
              <div className="mt-3 flex gap-3">
                <div className="h-9 w-9 rounded-full bg-[var(--yt-surface)] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-5/6 rounded bg-[var(--yt-surface)]" />
                  <div className="h-3 w-1/2 rounded bg-[var(--yt-surface)]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="mt-16 flex flex-col items-center justify-center text-center">
          <VideoOff className="h-12 w-12 text-[var(--yt-text-muted)] mb-3" />
          <h2 className="text-base font-semibold">No videos found</h2>
          <p className="text-sm text-[var(--yt-text-muted)] mt-1">
            {feed === "subscriptions"
              ? "Subscribe to channels to see their latest uploads here."
              : "Try selecting another category or uploading a new video in Creator Studio."}
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {videos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </div>
  );
}
