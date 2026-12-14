"use client";

import React from "react";
import Link from "next/link";
import { formatDuration, formatTimeAgo, formatViews, type VideoDTO } from "@/lib/types";

interface VideoCardProps {
  video: VideoDTO;
  variant?: "grid" | "compact" | "search";
}

export function VideoCard({ video, variant = "grid" }: VideoCardProps) {
  if (variant === "compact") {
    return (
      <div className="group flex gap-2.5">
        <Link
          href={`/watch/${video.id}`}
          className="relative w-40 sm:w-44 aspect-video rounded-lg overflow-hidden bg-[var(--yt-surface)] shrink-0"
        >
          <img
            src={video.thumbnailUrl}
            alt={video.title}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold text-white">
            {formatDuration(video.duration)}
          </span>
        </Link>
        <div className="min-w-0 flex-1 py-0.5">
          <Link
            href={`/watch/${video.id}`}
            className="text-sm font-semibold leading-snug line-clamp-2 hover:text-blue-500 transition-colors"
          >
            {video.title}
          </Link>
          <Link
            href={`/channel/${encodeURIComponent(video.channel.handle)}`}
            className="mt-1 block text-xs text-[var(--yt-text-muted)] hover:text-[var(--yt-text)] truncate"
          >
            {video.channel.name}
          </Link>
          <p className="text-xs text-[var(--yt-text-muted)]">
            {formatViews(video.views)} views • {formatTimeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    );
  }

  if (variant === "search") {
    return (
      <div className="group flex flex-col sm:flex-row gap-4">
        <Link
          href={`/watch/${video.id}`}
          className="relative w-full sm:w-80 md:w-96 aspect-video rounded-xl overflow-hidden bg-[var(--yt-surface)] shrink-0"
        >
          <img
            src={video.thumbnailUrl}
            alt={video.title}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
          <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-1.5 py-0.5 text-xs font-semibold text-white">
            {formatDuration(video.duration)}
          </span>
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/watch/${video.id}`}
            className="text-lg font-semibold leading-snug line-clamp-2 hover:text-blue-500 transition-colors"
          >
            {video.title}
          </Link>
          <p className="mt-1 text-xs text-[var(--yt-text-muted)]">
            {formatViews(video.views)} views • {formatTimeAgo(video.createdAt)}
          </p>
          <Link
            href={`/channel/${encodeURIComponent(video.channel.handle)}`}
            className="mt-3 flex items-center gap-2.5 w-fit group/ch"
          >
            <img
              src={video.channel.avatarUrl || "/avatars/devforge.svg"}
              alt={video.channel.name}
              className="h-6 w-6 rounded-full object-cover"
            />
            <span className="text-xs font-medium text-[var(--yt-text-muted)] group-hover/ch:text-[var(--yt-text)]">
              {video.channel.name}
            </span>
          </Link>
          <p className="mt-2.5 text-xs text-[var(--yt-text-muted)] line-clamp-2 leading-relaxed">
            {video.description}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <span className="rounded-md bg-[var(--yt-chip-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--yt-text-muted)]">
              {video.category}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Default: Home Grid Card
  return (
    <div className="group flex flex-col">
      <Link
        href={`/watch/${video.id}`}
        className="relative w-full aspect-video rounded-xl overflow-hidden bg-[var(--yt-surface)]"
      >
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
        <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-1.5 py-0.5 text-xs font-semibold text-white">
          {formatDuration(video.duration)}
        </span>
      </Link>

      <div className="mt-3 flex gap-3 items-start">
        <Link
          href={`/channel/${encodeURIComponent(video.channel.handle)}`}
          className="shrink-0 mt-0.5"
        >
          <img
            src={video.channel.avatarUrl || "/avatars/devforge.svg"}
            alt={video.channel.name}
            className="h-9 w-9 rounded-full object-cover hover:opacity-90"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/watch/${video.id}`}
            className="text-sm font-semibold leading-snug line-clamp-2 group-hover:text-blue-500 transition-colors"
          >
            {video.title}
          </Link>
          <Link
            href={`/channel/${encodeURIComponent(video.channel.handle)}`}
            className="mt-1 block text-xs text-[var(--yt-text-muted)] hover:text-[var(--yt-text)] truncate"
          >
            {video.channel.name}
          </Link>
          <p className="text-xs text-[var(--yt-text-muted)]">
            {formatViews(video.views)} views • {formatTimeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    </div>
  );
}
