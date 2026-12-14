import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { NextRequest } from "next/server";

const MIME_MAP: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".m4v": "video/x-m4v",
  ".ogg": "video/ogg",
};

const CHUNK_SIZE = 2 * 1024 * 1024; // 2 MB default range chunk when end is omitted

function resolveSafeMediaPath(slug: string[]): string | null {
  if (!slug || slug.length < 2) return null;
  const normalized = slug.join("/");
  // Allow only public/samples/* and public/uploads/videos/*
  if (
    !normalized.startsWith("samples/") &&
    !normalized.startsWith("uploads/videos/")
  ) {
    return null;
  }

  const publicRoot = path.resolve(process.cwd(), "public");
  const target = path.resolve(publicRoot, normalized);
  if (!target.startsWith(publicRoot + path.sep)) {
    return null;
  }
  return target;
}

function nodeStreamToWeb(
  filePath: string,
  start: number,
  end: number,
  signal: AbortSignal
): ReadableStream<Uint8Array> {
  const nodeStream = createReadStream(filePath, { start, end });
  return new ReadableStream<Uint8Array>({
    start(controller) {
      const onAbort = () => {
        nodeStream.destroy();
        try {
          controller.close();
        } catch {
          // already closed
        }
      };
      signal.addEventListener("abort", onAbort, { once: true });

      nodeStream.on("data", (chunk: Buffer | string) => {
        if (signal.aborted) return;
        const bytes = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
        controller.enqueue(new Uint8Array(bytes));
      });
      nodeStream.on("end", () => {
        signal.removeEventListener("abort", onAbort);
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
      nodeStream.on("error", (err) => {
        signal.removeEventListener("abort", onAbort);
        try {
          controller.error(err);
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      nodeStream.destroy();
    },
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params;
  const filePath = resolveSafeMediaPath(slug);
  if (!filePath) {
    return new Response("Not found", { status: 404 });
  }

  let fileSize = 0;
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return new Response("Not found", { status: 404 });
    fileSize = info.size;
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_MAP[ext] ?? "application/octet-stream";
  const rangeHeader = request.headers.get("range");

  if (!rangeHeader) {
    const stream = nodeStreamToWeb(filePath, 0, fileSize - 1, request.signal);
    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(fileSize),
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
  if (!match) {
    return new Response("Range Not Satisfiable", {
      status: 416,
      headers: { "Content-Range": `bytes */${fileSize}` },
    });
  }

  const start = match[1] ? Number.parseInt(match[1], 10) : 0;
  const requestedEnd = match[2] ? Number.parseInt(match[2], 10) : undefined;
  const end =
    requestedEnd !== undefined
      ? Math.min(requestedEnd, fileSize - 1)
      : Math.min(start + CHUNK_SIZE - 1, fileSize - 1);

  if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= fileSize || start > end) {
    return new Response("Range Not Satisfiable", {
      status: 416,
      headers: { "Content-Range": `bytes */${fileSize}` },
    });
  }

  const chunkLength = end - start + 1;
  const stream = nodeStreamToWeb(filePath, start, end, request.signal);

  return new Response(stream, {
    status: 206,
    headers: {
      "Content-Type": contentType,
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": String(chunkLength),
      "Cache-Control": "public, max-age=3600",
    },
  });
}

export async function HEAD(
  _request: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params;
  const filePath = resolveSafeMediaPath(slug);
  if (!filePath) {
    return new Response(null, { status: 404 });
  }
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return new Response(null, { status: 404 });
    const ext = path.extname(filePath).toLowerCase();
    return new Response(null, {
      status: 200,
      headers: {
        "Content-Type": MIME_MAP[ext] ?? "application/octet-stream",
        "Content-Length": String(info.size),
        "Accept-Ranges": "bytes",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
