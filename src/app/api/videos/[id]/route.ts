import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteVideo, getVideoById, listVideos, updateVideo } from "@/lib/data-service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const video = await getVideoById(id, user?.id ?? null);
    if (!video) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }
    const all = await listVideos({ currentUserId: user?.id ?? null, limit: 20 });
    const related = all.filter((v) => v.id !== video.id).slice(0, 12);
    return NextResponse.json({ video, related });
  } catch (err) {
    console.error("GET /api/videos/[id] error:", err);
    return NextResponse.json({ error: "Failed to load video" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const { id } = await context.params;
    const body = (await request.json()) as {
      title?: string;
      description?: string;
      category?: string;
    };
    const updated = await updateVideo(id, user.id, body);
    if (!updated) {
      return NextResponse.json(
        { error: "Video not found or you do not have permission" },
        { status: 404 }
      );
    }
    return NextResponse.json({ video: updated });
  } catch (err) {
    console.error("PATCH /api/videos/[id] error:", err);
    return NextResponse.json({ error: "Failed to update video" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const { id } = await context.params;
    const deleted = await deleteVideo(id, user.id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Video not found or you do not have permission" },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/videos/[id] error:", err);
    return NextResponse.json({ error: "Failed to delete video" }, { status: 500 });
  }
}
