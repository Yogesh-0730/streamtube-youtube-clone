"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Upload,
  Film,
  Trash2,
  Pencil,
  Check,
  X,
  ExternalLink,
  CloudUpload,
} from "lucide-react";
import { CATEGORIES, formatDuration, formatViews, type VideoDTO } from "@/lib/types";
import { useApp } from "@/components/AppProvider";

const PRESET_THUMBNAILS = [
  "/thumbnails/nextjs-arch.svg",
  "/thumbnails/sys-design.svg",
  "/thumbnails/ai-agents.svg",
  "/thumbnails/postgres-opt.svg",
  "/thumbnails/cloud-upload.svg",
  "/thumbnails/game-engine.svg",
];

export default function StudioPage() {
  const { user, authLoading, openAuthModal, showToast, systemMode } = useApp();

  const [myVideos, setMyVideos] = useState<VideoDTO[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const loadingVideos = Boolean(user && loadedUserId !== user.id);

  // Upload Form State
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Technology");
  const [tagsInput, setTagsInput] = useState("engineering, nextjs, fullstack");
  const [videoUrl, setVideoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState(PRESET_THUMBNAILS[0]);
  const [duration, setDuration] = useState(120);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Inline Edit State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editCat, setEditCat] = useState("Technology");

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetch(`/api/videos?channelId=${encodeURIComponent(user.id)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : { videos: [] }))
      .then((data: { videos?: VideoDTO[] }) => {
        if (!active) return;
        setMyVideos(data.videos ?? []);
        setLoadedUserId(user.id);
      })
      .catch(() => {
        if (active) setLoadedUserId(user.id);
      });
    return () => {
      active = false;
    };
  }, [user]);

  async function handleFileUpload(
    e: React.ChangeEvent<HTMLInputElement>,
    kind: "video" | "thumbnail"
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Extract duration locally from video file metadata if uploading a video
    if (kind === "video") {
      const objectUrl = URL.createObjectURL(file);
      const tempVideo = document.createElement("video");
      tempVideo.preload = "metadata";
      tempVideo.onloadedmetadata = () => {
        if (Number.isFinite(tempVideo.duration)) {
          setDuration(Math.max(1, Math.round(tempVideo.duration)));
        }
        URL.revokeObjectURL(objectUrl);
      };
      tempVideo.src = objectUrl;
    }

    setUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = (await res.json()) as {
        url?: string;
        duration?: number;
        storage?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        showToast(data.error ?? "Upload failed");
        return;
      }
      if (kind === "video") {
        setVideoUrl(data.url);
        if (data.duration) setDuration(data.duration);
      } else {
        setThumbnailUrl(data.url);
      }
      showToast(
        `${kind === "video" ? "Video" : "Thumbnail"} uploaded (${
          data.storage === "cloudinary" ? "Cloudinary" : "Local"
        })`
      );
    } finally {
      setUploadingMedia(false);
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !videoUrl.trim()) {
      showToast("Please provide a title and upload or paste a video URL");
      return;
    }
    setPublishing(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          tags,
          videoUrl,
          thumbnailUrl,
          duration,
        }),
      });
      const data = (await res.json()) as { video?: VideoDTO; error?: string };
      if (!res.ok || !data.video) {
        showToast(data.error ?? "Failed to publish video");
        return;
      }
      setMyVideos((prev) => [data.video!, ...prev]);
      setTitle("");
      setDescription("");
      setVideoUrl("");
      showToast("Video published to StreamTube!");
    } finally {
      setPublishing(false);
    }
  }

  async function handleDelete(videoId: string) {
    const res = await fetch(`/api/videos/${videoId}`, { method: "DELETE" });
    if (res.ok) {
      setMyVideos((prev) => prev.filter((v) => v.id !== videoId));
      showToast("Video deleted");
    } else {
      showToast("Could not delete video");
    }
  }

  async function handleSaveEdit(videoId: string) {
    const res = await fetch(`/api/videos/${videoId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editTitle,
        description: editDesc,
        category: editCat,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { video: VideoDTO };
      setMyVideos((prev) => prev.map((v) => (v.id === videoId ? data.video : v)));
      setEditingId(null);
      showToast("Video updated");
    }
  }

  if (authLoading) {
    return <div className="max-w-5xl mx-auto px-6 py-12 text-sm">Loading Studio...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-6 py-20 text-center">
        <div className="mx-auto h-16 w-16 rounded-full bg-[var(--yt-surface)] flex items-center justify-center mb-4">
          <CloudUpload className="h-8 w-8 text-[var(--yt-red)]" />
        </div>
        <h1 className="text-2xl font-bold">Creator Studio</h1>
        <p className="text-sm text-[var(--yt-text-muted)] mt-2">
          Sign in to upload videos, manage thumbnails, edit metadata, and track channel views.
        </p>
        <button
          onClick={() => openAuthModal("login")}
          className="mt-6 rounded-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 text-sm font-semibold cursor-pointer"
        >
          Sign in to Studio
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-8 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--yt-border)]">
        <div>
          <h1 className="text-2xl font-bold">Creator Studio</h1>
          <p className="text-xs text-[var(--yt-text-muted)] mt-0.5">
            Channel: {user.name} ({user.handle}) • Storage:{" "}
            {systemMode?.storage === "cloudinary"
              ? "Cloudinary Cloud"
              : "Local /public/uploads Fallback"}
          </p>
        </div>
        <Link
          href={`/channel/${encodeURIComponent(user.handle)}`}
          className="flex items-center gap-1.5 rounded-full bg-[var(--yt-surface)] hover:bg-[var(--yt-surface-hover)] px-4 py-2 text-xs font-semibold"
        >
          View Channel <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Upload New Video Card */}
      <section className="rounded-2xl border border-[var(--yt-border)] bg-[var(--yt-surface-elevated)] p-5 sm:p-6">
        <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
          <Upload className="h-5 w-5 text-[var(--yt-red)]" />
          Upload & Publish Video
        </h2>

        <form onSubmit={handlePublish} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--yt-text-muted)] mb-1">
                Video Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Building a Real-Time Video Streaming Engine"
                className="w-full rounded-xl border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--yt-text-muted)] mb-1">
                Description
              </label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your video, timestamps, architecture..."
                className="w-full rounded-xl border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--yt-text-muted)] mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                >
                  {CATEGORIES.filter((c) => c !== "All").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--yt-text-muted)] mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full rounded-xl border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Video File OR URL */}
            <div className="rounded-xl border border-dashed border-[var(--yt-border)] p-4 space-y-3 bg-[var(--yt-bg)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold">Video Source (MP4 / WebM) *</span>
                <label className="rounded-full bg-[var(--yt-surface)] hover:bg-[var(--yt-surface-hover)] px-3 py-1.5 text-xs font-semibold cursor-pointer">
                  {uploadingMedia ? "Uploading..." : "Upload Video File"}
                  <input
                    type="file"
                    accept="video/*"
                    disabled={uploadingMedia}
                    onChange={(e) => handleFileUpload(e, "video")}
                    className="hidden"
                  />
                </label>
              </div>
              <input
                type="text"
                required
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                placeholder="Or paste MP4 URL (e.g., https://.../video.mp4)"
                className="w-full rounded-lg border border-[var(--yt-border)] bg-[var(--yt-surface-elevated)] px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
              />
              <div className="flex items-center gap-3 text-xs text-[var(--yt-text-muted)]">
                <label className="flex items-center gap-2">
                  <span>Duration (sec):</span>
                  <input
                    type="number"
                    min={1}
                    value={duration}
                    onChange={(e) => setDuration(Number(e.target.value) || 60)}
                    className="w-20 rounded border border-[var(--yt-border)] bg-[var(--yt-surface-elevated)] px-2 py-1 text-xs"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setVideoUrl("/samples/sintel-trailer.mp4");
                    setDuration(52);
                  }}
                  className="text-blue-500 hover:underline cursor-pointer"
                >
                  Use sample MP4
                </button>
              </div>
            </div>
          </div>

          {/* Right: Thumbnail Picker & Preview */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[var(--yt-text-muted)]">
                  Thumbnail Preview
                </label>
                <label className="text-xs text-blue-500 font-semibold hover:underline cursor-pointer">
                  Upload Custom Image
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingMedia}
                    onChange={(e) => handleFileUpload(e, "thumbnail")}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="aspect-video w-full rounded-xl overflow-hidden border border-[var(--yt-border)] bg-[var(--yt-surface)]">
                <img
                  src={thumbnailUrl}
                  alt="Thumbnail preview"
                  className="h-full w-full object-cover"
                />
              </div>

              <div>
                <p className="text-[11px] text-[var(--yt-text-muted)] mb-1.5">
                  Or pick a studio preset thumbnail:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {PRESET_THUMBNAILS.map((thumb) => (
                    <button
                      type="button"
                      key={thumb}
                      onClick={() => setThumbnailUrl(thumb)}
                      className={`aspect-video rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                        thumbnailUrl === thumb
                          ? "border-blue-500 scale-[1.02]"
                          : "border-transparent opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img src={thumb} alt="Preset" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={publishing || uploadingMedia}
              className="w-full rounded-full bg-[var(--yt-red)] hover:opacity-90 disabled:opacity-60 text-white py-3 text-sm font-bold transition-opacity cursor-pointer"
            >
              {publishing ? "Publishing..." : "Publish Video"}
            </button>
          </div>
        </form>
      </section>

      {/* Channel Videos Table */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <Film className="h-5 w-5" />
          Your Channel Content ({myVideos.length})
        </h2>

        {loadingVideos ? (
          <div className="h-32 rounded-2xl bg-[var(--yt-surface)] animate-pulse" />
        ) : myVideos.length === 0 ? (
          <p className="text-sm text-[var(--yt-text-muted)] py-6">
            You haven&apos;t uploaded any videos on this channel yet.
          </p>
        ) : (
          <div className="space-y-3">
            {myVideos.map((v) => {
              const isEditing = editingId === v.id;
              return (
                <div
                  key={v.id}
                  className="rounded-2xl border border-[var(--yt-border)] bg-[var(--yt-surface-elevated)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex gap-4 items-start min-w-0 flex-1">
                    <Link
                      href={`/watch/${v.id}`}
                      className="relative w-36 aspect-video rounded-lg overflow-hidden bg-[var(--yt-surface)] shrink-0"
                    >
                      <img
                        src={v.thumbnailUrl}
                        alt={v.title}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[10px] font-semibold text-white">
                        {formatDuration(v.duration)}
                      </span>
                    </Link>

                    {isEditing ? (
                      <div className="flex-1 space-y-2">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full rounded-lg border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3 py-1.5 text-sm"
                        />
                        <textarea
                          rows={2}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full rounded-lg border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3 py-1.5 text-xs"
                        />
                        <select
                          value={editCat}
                          onChange={(e) => setEditCat(e.target.value)}
                          className="rounded-lg border border-[var(--yt-border)] bg-[var(--yt-bg)] px-2.5 py-1 text-xs"
                        >
                          {CATEGORIES.filter((c) => c !== "All").map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <Link
                          href={`/watch/${v.id}`}
                          className="font-semibold text-sm hover:text-blue-500 line-clamp-1"
                        >
                          {v.title}
                        </Link>
                        <p className="text-xs text-[var(--yt-text-muted)] line-clamp-1 mt-0.5">
                          {v.description || "No description"}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-3 text-xs text-[var(--yt-text-muted)]">
                          <span>{v.category}</span>
                          <span>•</span>
                          <span>{formatViews(v.views)} views</span>
                          <span>•</span>
                          <span>{v.likesCount} likes</span>
                          <span>•</span>
                          <span>{v.commentsCount} comments</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          onClick={() => handleSaveEdit(v.id)}
                          className="flex items-center gap-1 rounded-full bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" /> Save
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="flex items-center gap-1 rounded-full bg-[var(--yt-surface)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => {
                            setEditingId(v.id);
                            setEditTitle(v.title);
                            setEditDesc(v.description);
                            setEditCat(v.category);
                          }}
                          className="rounded-full p-2 hover:bg-[var(--yt-surface)] text-[var(--yt-text-muted)] hover:text-[var(--yt-text)] cursor-pointer"
                          title="Edit video"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(v.id)}
                          className="rounded-full p-2 hover:bg-red-500/10 text-[var(--yt-text-muted)] hover:text-red-500 cursor-pointer"
                          title="Delete video"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
