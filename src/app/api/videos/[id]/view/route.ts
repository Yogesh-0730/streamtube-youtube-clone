import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { recordView } from "@/lib/data-service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    let progressSeconds = 0;
    try {
      const body = (await request.json()) as { progressSeconds?: number };
      if (typeof body.progressSeconds === "number") {
        progressSeconds = Math.max(0, Math.round(body.progressSeconds));
      }
    } catch {
      // Optional JSON body
    }
    const result = await recordView(id, user?.id ?? null, progressSeconds);
    if (!result) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/videos/[id]/view error:", err);
    return NextResponse.json({ error: "Failed to record view" }, { status: 500 });
  }
}
