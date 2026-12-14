import React, { Suspense } from "react";
import { HomeFeedClient } from "@/components/HomeFeedClient";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-video rounded-xl bg-[var(--yt-surface)] animate-pulse" />
          ))}
        </div>
      }
    >
      <HomeFeedClient />
    </Suspense>
  );
}
