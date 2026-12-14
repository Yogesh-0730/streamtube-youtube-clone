import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  createCloudinaryUploadSignature,
  isCloudinaryConfigured,
  saveUploadedMedia,
} from "@/lib/cloudinary";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  if (!isCloudinaryConfigured()) {
    return NextResponse.json({
      mode: "local",
      message: "Cloudinary not configured; using local /api/upload multipart fallback.",
    });
  }

  const kind = request.nextUrl.searchParams.get("kind") === "thumbnail" ? "thumbnails" : "videos";
  const signed = createCloudinaryUploadSignature(`youtube-clone/${kind}`);
  return NextResponse.json({ mode: "cloudinary", ...signed });
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const kind = formData.get("kind") === "thumbnail" ? "thumbnail" : "video";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No media file provided" }, { status: 400 });
    }

    const uploaded = await saveUploadedMedia(file, kind);
    return NextResponse.json(uploaded, { status: 201 });
  } catch (err) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json({ error: "Failed to upload media" }, { status: 500 });
  }
}
