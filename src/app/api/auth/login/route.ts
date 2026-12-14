import { NextResponse } from "next/server";
import { setAuthCookie } from "@/lib/auth";
import { authenticateUser, listUserSubscriptions } from "@/lib/data-service";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body.email || !body.password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const user = await authenticateUser(body.email, body.password);
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    await setAuthCookie(user);
    const subscriptions = await listUserSubscriptions(user.id);
    return NextResponse.json({ user, subscriptions });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Failed to sign in" }, { status: 500 });
  }
}
