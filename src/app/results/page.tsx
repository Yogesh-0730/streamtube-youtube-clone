"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SearchX } from "lucide-react";
import type { VideoDTO } from "@/lib/types";
import { VideoCard } from "@/components/VideoCard";

function ResultsContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get("search_query") ?? searchParams.get("q") ?? "";
  const [resultState, setResultState] = useState<{ key: string; videos: VideoDTO[] }>({
    key: "",
    videos: [],
  });
  const loading = resultState.key !== query;
  const videos = resultState.videos;

  useEffect(() => {
    let active = true;
    fetch(`/api/videos?q=${encodeURIComponent(query)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { videos: [] }))
      .then((data: { videos?: VideoDTO[] }) => {
        if (active) setResultState({ key: query, videos: data.videos ?? [] });
      })
      .catch(() => {
        if (active) setResultState({ key: query, videos: [] });
      });
    return () => {
      active = false;
    };
  }, [query]);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6">
      <div className="mb-5 pb-3 border-b border-[var(--yt-border)] flex items-center justify-between">
        <p className="text-sm text-[var(--yt-text-muted)]">
          Search results for{" "}
          <span className="font-semibold text-[var(--yt-text)]">&ldquo;{query}&rdquo;</span>
        </p>
        {!loading && (
          <span className="text-xs text-[var(--yt-text-muted)]">
            {videos.length} result{videos.length === 1 ? "" : "s"}
          </span>
        )}
      </div>

      {loading ? (
        <div className="space-y-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col sm:flex-row gap-4 animate-pulse">
              <div className="w-full sm:w-80 aspect-video rounded-xl bg-[var(--yt-surface)]" />
              <div className="flex-1 space-y-2.5 py-2">
                <div className="h-5 w-3/4 rounded bg-[var(--yt-surface)]" />
                <div className="h-3 w-1/3 rounded bg-[var(--yt-surface)]" />
                <div className="h-3 w-2/3 rounded bg-[var(--yt-surface)]" />
              </div>
            </div>
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="py-16 flex flex-col items-center text-center">
          <SearchX className="h-12 w-12 text-[var(--yt-text-muted)] mb-3" />
          <h2 className="text-lg font-semibold">No matching videos</h2>
          <p className="text-sm text-[var(--yt-text-muted)] mt-1">
            Try different keywords like &ldquo;System Design&rdquo;, &ldquo;Next.js&rdquo;, &ldquo;Blender&rdquo;, or &ldquo;PostgreSQL&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {videos.map((v) => (
            <VideoCard key={v.id} video={v} variant="search" />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense
      fallback={<div className="max-w-5xl mx-auto px-6 py-8 text-sm">Loading search...</div>}
    >
      <ResultsContent />
    </Suspense>
  );
}
