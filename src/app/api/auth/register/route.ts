import { NextResponse } from "next/server";
import { setAuthCookie } from "@/lib/auth";
import { registerUser } from "@/lib/data-service";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      handle?: string;
      email?: string;
      password?: string;
    };

    if (!body.name || !body.email || !body.password) {
      return NextResponse.json(
        { error: "Name, email, and password are required" },
        { status: 400 }
      );
    }

    if (body.password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const user = await registerUser({
      name: body.name,
      handle: body.handle || body.name,
      email: body.email,
      password: body.password,
    });

    await setAuthCookie(user);
    return NextResponse.json({ user, subscriptions: [] }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to register";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
