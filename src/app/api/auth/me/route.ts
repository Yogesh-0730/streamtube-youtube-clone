import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { listUserSubscriptions } from "@/lib/data-service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null, subscriptions: [] });
  }
  const subscriptions = await listUserSubscriptions(user.id);
  return NextResponse.json({ user, subscriptions });
}
