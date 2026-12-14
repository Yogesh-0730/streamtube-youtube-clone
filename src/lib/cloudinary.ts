import { v2 as cloudinary } from "cloudinary";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export function createCloudinaryUploadSignature(folder: string) {
  configureCloudinary();
  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = { timestamp, folder };
  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    process.env.CLOUDINARY_API_SECRET!
  );
  return {
    signature,
    timestamp,
    folder,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
    apiKey: process.env.CLOUDINARY_API_KEY!,
  };
}

export async function saveUploadedMedia(
  file: File,
  kind: "video" | "thumbnail"
): Promise<{ url: string; storage: "cloudinary" | "local"; duration?: number }> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (isCloudinaryConfigured()) {
    configureCloudinary();
    const resourceType = kind === "video" ? "video" : "image";
    const result = await new Promise<{ secure_url: string; duration?: number }>(
      (resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: `youtube-clone/${kind}s`,
            resource_type: resourceType,
          },
          (err, uploadResult) => {
            if (err || !uploadResult) {
              reject(err ?? new Error("Cloudinary upload failed"));
              return;
            }
            resolve({
              secure_url: uploadResult.secure_url,
              duration:
                typeof uploadResult.duration === "number"
                  ? Math.round(uploadResult.duration)
                  : undefined,
            });
          }
        );
        stream.end(buffer);
      }
    );
    return {
      url: result.secure_url,
      storage: "cloudinary",
      duration: result.duration,
    };
  }

  // Local disk fallback when Cloudinary credentials are not set
  const uploadsDir = path.join(process.cwd(), "public", "uploads", `${kind}s`);
  await mkdir(uploadsDir, { recursive: true });
  const extFromName = path.extname(file.name) || (kind === "video" ? ".mp4" : ".png");
  const safeExt = extFromName.replace(/[^a-zA-Z0-9.]/g, "");
  const fileName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`;
  const fullPath = path.join(uploadsDir, fileName);
  await writeFile(fullPath, buffer);
  return {
    url: `/uploads/${kind}s/${fileName}`,
    storage: "local",
  };
}
