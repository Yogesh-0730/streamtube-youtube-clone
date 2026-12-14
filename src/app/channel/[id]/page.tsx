"use client";

import React, { Suspense, use, useEffect, useState } from "react";
import { Bell, Check, Film } from "lucide-react";
import { formatViews, type ChannelSummary, type VideoDTO } from "@/lib/types";
import { useApp } from "@/components/AppProvider";
import { VideoCard } from "@/components/VideoCard";

function ChannelContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { user, openAuthModal, refreshAuth, showToast } = useApp();

  const queryKey = `${id}|${user?.id ?? "anon"}`;
  const [channelState, setChannelState] = useState<{
    key: string;
    channel: ChannelSummary | null;
    videos: VideoDTO[];
  }>({ key: "", channel: null, videos: [] });

  const loading = channelState.key !== queryKey;
  const channel = channelState.channel;
  const videos = channelState.videos;

  const setChannel = (
    updater: (prev: ChannelSummary | null) => ChannelSummary | null
  ) => {
    setChannelState((prev) => ({ ...prev, channel: updater(prev.channel) }));
  };

  useEffect(() => {
    let active = true;
    fetch(`/api/channels/${encodeURIComponent(id)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { channel: ChannelSummary; videos: VideoDTO[] } | null) => {
        if (!active) return;
        setChannelState({
          key: queryKey,
          channel: data?.channel ?? null,
          videos: data?.videos ?? [],
        });
      })
      .catch(() => {
        if (active) setChannelState({ key: queryKey, channel: null, videos: [] });
      });
    return () => {
      active = false;
    };
  }, [id, queryKey]);

  async function handleSubscribe() {
    if (!user) {
      openAuthModal("login");
      return;
    }
    if (!channel) return;
    const res = await fetch(`/api/channels/${channel.id}/subscribe`, {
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
    setChannel((prev) =>
      prev
        ? {
            ...prev,
            isSubscribed: Boolean(data.isSubscribed),
            subscriberCount: data.subscriberCount ?? prev.subscriberCount,
          }
        : prev
    );
    await refreshAuth();
    showToast(
      data.isSubscribed ? `Subscribed to ${channel.name}` : `Unsubscribed from ${channel.name}`
    );
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 animate-pulse space-y-6">
        <div className="h-44 rounded-2xl bg-[var(--yt-surface)]" />
        <div className="h-20 w-72 rounded-xl bg-[var(--yt-surface)]" />
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="max-w-xl mx-auto px-6 py-20 text-center">
        <h1 className="text-2xl font-bold">Channel not found</h1>
        <p className="text-sm text-[var(--yt-text-muted)] mt-2">
          We couldn&apos;t find a channel matching {decodeURIComponent(id)}.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
      {/* Banner */}
      <div className="mt-4 h-36 sm:h-52 w-full rounded-2xl overflow-hidden bg-[var(--yt-surface)] relative">
        <img
          src={channel.bannerUrl || "/thumbnails/sys-design.svg"}
          alt={`${channel.name} banner`}
          className="h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
      </div>

      {/* Channel Header */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--yt-border)]">
        <div className="flex items-center gap-4 sm:gap-5">
          <img
            src={channel.avatarUrl || "/avatars/devforge.svg"}
            alt={channel.name}
            className="h-20 w-20 sm:h-28 sm:w-28 rounded-full object-cover border-2 border-[var(--yt-border)] shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold truncate">{channel.name}</h1>
            <p className="text-sm text-[var(--yt-text-muted)] mt-0.5">
              {channel.handle} • {formatViews(channel.subscriberCount)} subscribers •{" "}
              {videos.length} video{videos.length === 1 ? "" : "s"}
            </p>
            {channel.bio && (
              <p className="text-sm text-[var(--yt-text-muted)] mt-2 max-w-2xl line-clamp-2">
                {channel.bio}
              </p>
            )}
          </div>
        </div>

        {user?.id !== channel.id && (
          <button
            onClick={handleSubscribe}
            className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold w-fit transition-colors cursor-pointer ${
              channel.isSubscribed
                ? "bg-[var(--yt-surface)] hover:bg-[var(--yt-surface-hover)]"
                : "bg-[var(--yt-chip-active-bg)] text-[var(--yt-chip-active-text)] hover:opacity-90"
            }`}
          >
            {channel.isSubscribed ? (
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

      {/* Videos Grid */}
      <div className="mt-6">
        <h2 className="text-base font-bold mb-4 flex items-center gap-2">
          <Film className="h-4 w-4" />
          Uploads
        </h2>
        {videos.length === 0 ? (
          <p className="text-sm text-[var(--yt-text-muted)] py-10">
            This channel hasn&apos;t published any videos yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
            {videos.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChannelPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 animate-pulse space-y-6">
          <div className="h-44 rounded-2xl bg-[var(--yt-surface)]" />
          <div className="h-20 w-72 rounded-xl bg-[var(--yt-surface)]" />
        </div>
      }
    >
      <ChannelContent params={params} />
    </Suspense>
  );
}
