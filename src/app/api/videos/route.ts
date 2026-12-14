import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createVideo, listVideos } from "@/lib/data-service";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = request.nextUrl;
    const category = searchParams.get("category") ?? undefined;
    const q = searchParams.get("q") ?? undefined;
    const channelId = searchParams.get("channelId") ?? undefined;
    const feedParam = searchParams.get("feed") ?? "home";
    const feed = (
      ["home", "trending", "subscriptions", "history", "liked"].includes(feedParam)
        ? feedParam
        : "home"
    ) as "home" | "trending" | "subscriptions" | "history" | "liked";

    const videos = await listVideos({
      category,
      q,
      feed,
      channelId,
      currentUserId: user?.id ?? null,
    });

    return NextResponse.json({ videos });
  } catch (err) {
    console.error("GET /api/videos error:", err);
    return NextResponse.json({ error: "Failed to load videos" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const body = (await request.json()) as {
      title?: string;
      description?: string;
      videoUrl?: string;
      thumbnailUrl?: string;
      duration?: number;
      category?: string;
      tags?: string[];
    };

    if (!body.title?.trim() || !body.videoUrl?.trim()) {
      return NextResponse.json(
        { error: "Title and video URL are required" },
        { status: 400 }
      );
    }

    const video = await createVideo(
      {
        title: body.title,
        description: body.description ?? "",
        videoUrl: body.videoUrl.trim(),
        thumbnailUrl: body.thumbnailUrl?.trim() || "/thumbnails/nextjs-arch.svg",
        duration: typeof body.duration === "number" ? body.duration : 180,
        category: body.category || "Technology",
        tags: Array.isArray(body.tags) ? body.tags : [],
      },
      user.id
    );

    return NextResponse.json({ video }, { status: 201 });
  } catch (err) {
    console.error("POST /api/videos error:", err);
    return NextResponse.json({ error: "Failed to publish video" }, { status: 500 });
  }
}
