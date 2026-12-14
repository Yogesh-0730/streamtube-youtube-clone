import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getChannelByHandleOrId } from "@/lib/data-service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    const data = await getChannelByHandleOrId(id, user?.id ?? null);
    if (!data) {
      return NextResponse.json({ error: "Channel not found" }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/channels/[id] error:", err);
    return NextResponse.json({ error: "Failed to load channel" }, { status: 500 });
  }
}
