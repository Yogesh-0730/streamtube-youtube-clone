import { NextResponse } from "next/server";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { isDatabaseConfigured } from "@/lib/prisma";

export async function GET() {
  return NextResponse.json({
    ok: true,
    database: isDatabaseConfigured() ? "postgresql" : "demo",
    storage: isCloudinaryConfigured() ? "cloudinary" : "local",
  });
}
