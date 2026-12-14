import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createComment, listComments } from "@/lib/data-service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const comments = await listComments(id);
    return NextResponse.json({ comments });
  } catch (err) {
    console.error("GET /api/videos/[id]/comments error:", err);
    return NextResponse.json({ error: "Failed to load comments" }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to post a comment" }, { status: 401 });
    }
    const { id } = await context.params;
    const body = (await request.json()) as { content?: string; parentId?: string | null };
    if (!body.content?.trim()) {
      return NextResponse.json({ error: "Comment cannot be empty" }, { status: 400 });
    }
    const comment = await createComment(id, user.id, body.content, body.parentId ?? null);
    return NextResponse.json({ comment }, { status: 201 });
  } catch (err) {
    console.error("POST /api/videos/[id]/comments error:", err);
    return NextResponse.json({ error: "Failed to post comment" }, { status: 500 });
  }
}
