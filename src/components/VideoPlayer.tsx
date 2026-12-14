"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  RectangleHorizontal,
  RotateCcw,
  RotateCw,
  Gauge,
} from "lucide-react";
import { formatDuration } from "@/lib/types";

interface VideoPlayerProps {
  src: string;
  poster?: string;
  title: string;
  theaterMode: boolean;
  autoPlay?: boolean;
  onToggleTheater: () => void;
  onViewRecorded?: () => void;
  onEnded?: () => void;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function resolveStreamSrc(src: string): string {
  if (src.startsWith("/samples/") || src.startsWith("/uploads/videos/")) {
    return `/api/stream${src}`;
  }
  return src;
}

export function VideoPlayer({
  src,
  poster,
  title,
  theaterMode,
  autoPlay = true,
  onToggleTheater,
  onViewRecorded,
  onEnded,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const hideControlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewTrackedRef = useRef(false);
  const volumeRef = useRef(1);
  const mutedRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [hoverTime, setHoverTime] = useState<{ pct: number; time: number } | null>(null);
  const [videoError, setVideoError] = useState(false);

  const scheduleHideControls = useCallback(() => {
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
    setControlsVisible(true);
    hideControlsTimer.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControlsVisible(false);
        setSpeedMenuOpen(false);
      }
    }, 2600);
  }, []);

  const pauseOtherVideos = useCallback((current: HTMLVideoElement | null) => {
    document.querySelectorAll("video").forEach((el) => {
      if (el !== current && !el.paused) {
        el.pause();
      }
    });
  }, []);

  // Pause immediately when hidden by Next.js <Activity> or unmounted, and auto-play on enter
  useEffect(() => {
    const vid = videoRef.current;
    const container = containerRef.current;
    if (!vid) return;

    pauseOtherVideos(vid);

    if (autoPlay) {
      vid.muted = mutedRef.current;
      vid.volume = mutedRef.current ? 0 : volumeRef.current;
      vid.play().catch(() => {
        // Browser may block unmuted autoplay on a cold direct page load without prior gesture
      });
    }

    return () => {
      if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current);
      vid.pause();
      if (document.fullscreenElement && container?.contains(document.fullscreenElement)) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [autoPlay, pauseOtherVideos]);

  const togglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      pauseOtherVideos(vid);
      vid.muted = isMuted;
      vid.volume = isMuted ? 0 : volume;
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
    scheduleHideControls();
  }, [isMuted, volume, pauseOtherVideos, scheduleHideControls]);

  const seekBy = useCallback(
    (delta: number) => {
      const vid = videoRef.current;
      if (!vid) return;
      vid.currentTime = Math.max(0, Math.min(vid.duration || 0, vid.currentTime + delta));
      scheduleHideControls();
    },
    [scheduleHideControls]
  );

  const toggleMute = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    mutedRef.current = vid.muted;
    setIsMuted(vid.muted);
    scheduleHideControls();
  }, [scheduleHideControls]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await el.requestFullscreen();
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const vid = videoRef.current;
    if (!vid) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await vid.requestPictureInPicture();
      }
    } catch {
      // PiP not supported in current context
    }
  }, []);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Keyboard shortcuts (Space/K, J/L, Arrows, M, F, T)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "j":
          e.preventDefault();
          seekBy(-10);
          break;
        case "l":
          e.preventDefault();
          seekBy(10);
          break;
        case "arrowleft":
          e.preventDefault();
          seekBy(-5);
          break;
        case "arrowright":
          e.preventDefault();
          seekBy(5);
          break;
        case "m":
          e.preventDefault();
          toggleMute();
          break;
        case "f":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "t":
          e.preventDefault();
          onToggleTheater();
          break;
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, seekBy, toggleMute, toggleFullscreen, onToggleTheater]);

  function handleTimeUpdate() {
    const vid = videoRef.current;
    if (!vid) return;
    setCurrentTime(vid.currentTime);
    if (vid.buffered.length > 0 && vid.duration > 0) {
      const end = vid.buffered.end(vid.buffered.length - 1);
      setBufferedPct(Math.min(100, (end / vid.duration) * 100));
    }
    if (!viewTrackedRef.current && vid.currentTime >= 1.5) {
      viewTrackedRef.current = true;
      onViewRecorded?.();
    }
  }

  function handleProgressClick(e: React.MouseEvent<HTMLDivElement>) {
    const bar = progressBarRef.current;
    const vid = videoRef.current;
    if (!bar || !vid || !vid.duration) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    vid.currentTime = ratio * vid.duration;
  }

  function handleProgressHover(e: React.MouseEvent<HTMLDivElement>) {
    const bar = progressBarRef.current;
    if (!bar || !duration) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverTime({ pct: ratio * 100, time: ratio * duration });
  }

  function handleVolumeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = parseFloat(e.target.value);
    volumeRef.current = val;
    mutedRef.current = val === 0;
    setVolume(val);
    const vid = videoRef.current;
    if (vid) {
      vid.volume = val;
      vid.muted = val === 0;
      setIsMuted(val === 0);
    }
  }

  function handleSpeedSelect(rate: number) {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
    setSpeedMenuOpen(false);
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleHideControls}
      onMouseLeave={() => {
        if (isPlaying) {
          setControlsVisible(false);
          setSpeedMenuOpen(false);
        }
      }}
      className={`group relative w-full bg-black overflow-hidden select-none ${
        theaterMode ? "rounded-none max-h-[78vh] aspect-video" : "rounded-2xl aspect-video"
      }`}
    >
      <video
        ref={videoRef}
        src={resolveStreamSrc(src)}
        poster={poster}
        playsInline
        preload="metadata"
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onPlay={(e) => {
          pauseOtherVideos(e.currentTarget);
          setIsPlaying(true);
          scheduleHideControls();
          if (!viewTrackedRef.current) {
            viewTrackedRef.current = true;
            onViewRecorded?.();
          }
        }}
        onPause={() => {
          setIsPlaying(false);
          setControlsVisible(true);
        }}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          e.currentTarget.muted = isMuted;
          e.currentTarget.volume = isMuted ? 0 : volume;
        }}
        onVolumeChange={(e) => {
          const nextMuted = e.currentTarget.muted || e.currentTarget.volume === 0;
          mutedRef.current = nextMuted;
          setIsMuted(nextMuted);
          if (!e.currentTarget.muted) {
            volumeRef.current = e.currentTarget.volume;
            setVolume(e.currentTarget.volume);
          }
        }}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => {
          setIsPlaying(false);
          setControlsVisible(true);
          onEnded?.();
        }}
        onError={() => setVideoError(true)}
        className="h-full w-full object-contain cursor-pointer"
        aria-label={title}
      />

      {videoError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 text-white p-6 text-center">
          <p className="text-base font-semibold">Unable to stream this video source</p>
          <p className="text-xs text-neutral-400 mt-1 max-w-md">
            Check the media URL or upload a local/Cloudinary MP4 file in Creator Studio.
          </p>
        </div>
      )}

      {/* Center Play Overlay when paused */}
      {!isPlaying && !videoError && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute inset-0 m-auto h-16 w-16 rounded-full bg-black/65 hover:bg-[var(--yt-red)] text-white flex items-center justify-center transition-all duration-150 shadow-2xl cursor-pointer"
        >
          <Play className="h-7 w-7 fill-white ml-0.5" />
        </button>
      )}

      {/* Bottom Controls Gradient + Bar */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-10 pb-2.5 px-3 sm:px-4 transition-opacity duration-200 ${
          controlsVisible || !isPlaying ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Seek Progress Bar */}
        <div
          ref={progressBarRef}
          onClick={handleProgressClick}
          onMouseMove={handleProgressHover}
          onMouseLeave={() => setHoverTime(null)}
          className="relative h-4 flex items-center cursor-pointer group/seek mb-1"
        >
          {hoverTime && (
            <div
              style={{ left: `${hoverTime.pct}%` }}
              className="absolute -top-7 -translate-x-1/2 rounded bg-black/90 px-2 py-0.5 text-[11px] font-semibold text-white pointer-events-none whitespace-nowrap border border-white/15"
            >
              {formatDuration(hoverTime.time)}
            </div>
          )}
          <div className="relative w-full h-1 group-hover/seek:h-1.5 transition-all bg-white/25 rounded-full overflow-hidden">
            <div
              style={{ width: `${bufferedPct}%` }}
              className="absolute inset-y-0 left-0 bg-white/40"
            />
            <div
              style={{ width: `${progressPct}%` }}
              className="absolute inset-y-0 left-0 bg-[var(--yt-red)]"
            />
          </div>
          <div
            style={{ left: `${progressPct}%` }}
            className="absolute h-3 w-3 -translate-x-1/2 rounded-full bg-[var(--yt-red)] opacity-0 group-hover/seek:opacity-100 transition-opacity shadow"
          />
        </div>

        {/* Control Buttons Row */}
        <div className="flex items-center justify-between gap-2 text-white">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              {isPlaying ? <Pause className="h-5 w-5 fill-white" /> : <Play className="h-5 w-5 fill-white" />}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              title="Rewind 10s (J)"
              className="p-1.5 rounded-lg hover:bg-white/15 hidden sm:inline-flex cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => seekBy(10)}
              title="Forward 10s (L)"
              className="p-1.5 rounded-lg hover:bg-white/15 hidden sm:inline-flex cursor-pointer"
            >
              <RotateCw className="h-4 w-4" />
            </button>

            {/* Volume */}
            <div className="flex items-center gap-1.5 group/vol">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute" : "Mute"}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Volume"
                className="w-14 sm:w-20 transition-all duration-150 accent-white cursor-pointer"
              />
            </div>

            {/* Timestamp */}
            <span className="ml-1 text-xs font-medium tabular-nums text-neutral-200">
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 relative">
            {/* Speed selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setSpeedMenuOpen((p) => !p)}
                title="Playback speed"
                className="flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/15 text-xs font-semibold cursor-pointer"
              >
                <Gauge className="h-4 w-4" />
                <span>{playbackRate}x</span>
              </button>
              {speedMenuOpen && (
                <div className="absolute bottom-9 right-0 rounded-xl bg-neutral-900/95 border border-white/15 py-1 shadow-xl min-w-24 z-20">
                  {SPEED_OPTIONS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleSpeedSelect(rate)}
                      className={`w-full px-3 py-1.5 text-left text-xs hover:bg-white/15 cursor-pointer ${
                        rate === playbackRate ? "text-[var(--yt-red)] font-bold" : "text-white"
                      }`}
                    >
                      {rate === 1 ? "Normal (1x)" : `${rate}x`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={togglePiP}
              title="Picture-in-Picture"
              className="p-1.5 rounded-lg hover:bg-white/15 hidden sm:inline-flex cursor-pointer"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTheater}
              title="Theater mode (T)"
              className="p-1.5 rounded-lg hover:bg-white/15 hidden md:inline-flex cursor-pointer"
            >
              <RectangleHorizontal className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              title="Fullscreen (F)"
              className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize className="h-5 w-5" />
              ) : (
                <Maximize className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
