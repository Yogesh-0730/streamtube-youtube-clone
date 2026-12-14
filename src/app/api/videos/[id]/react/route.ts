import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { toggleReaction } from "@/lib/data-service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to react to videos" }, { status: 401 });
    }
    const { id } = await context.params;
    const body = (await request.json()) as { type?: "LIKE" | "DISLIKE" };
    if (body.type !== "LIKE" && body.type !== "DISLIKE") {
      return NextResponse.json({ error: "Invalid reaction type" }, { status: 400 });
    }
    const result = await toggleReaction(id, user.id, body.type);
    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/videos/[id]/react error:", err);
    return NextResponse.json({ error: "Failed to update reaction" }, { status: 500 });
  }
}
