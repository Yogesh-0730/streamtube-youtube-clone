"use client";

import React, { useState } from "react";
import { X, Play, Sparkles } from "lucide-react";
import { useApp } from "./AppProvider";

export function AuthModal() {
  const { authModalMode, closeAuthModal, openAuthModal, refreshAuth, showToast } =
    useApp();
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!authModalMode) return null;

  const isRegister = authModalMode === "register";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { name, handle, email, password }
        : { email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string; user?: { name: string } };
      if (!res.ok) {
        setError(data.error ?? "Authentication failed");
        return;
      }
      await refreshAuth();
      showToast(`Welcome${data.user?.name ? `, ${data.user.name}` : ""}!`);
      closeAuthModal();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "devforge@example.com",
          password: "password123",
        }),
      });
      if (!res.ok) {
        setError("Demo account unavailable");
        return;
      }
      await refreshAuth();
      showToast("Signed in as TechPulse Reviews (@techpulse)");
      closeAuthModal();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <div className="relative w-full max-w-md rounded-2xl bg-[var(--yt-surface-elevated)] border border-[var(--yt-border)] p-6 shadow-2xl">
        <button
          onClick={closeAuthModal}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full p-2 hover:bg-[var(--yt-surface-hover)] text-[var(--yt-text-muted)]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 mb-5">
          <span className="flex h-8 w-10 items-center justify-center rounded-lg bg-[var(--yt-red)] text-white">
            <Play className="h-4 w-4 fill-white" />
          </span>
          <div>
            <h2 className="text-xl font-bold tracking-tight">
              {isRegister ? "Create your channel" : "Sign in to StreamTube"}
            </h2>
            <p className="text-xs text-[var(--yt-text-muted)]">
              Like, comment, subscribe, and upload videos
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 text-sm text-red-500">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-medium text-[var(--yt-text-muted)] mb-1">
                  Channel Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Yogesh Tech"
                  className="w-full rounded-xl border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--yt-text-muted)] mb-1">
                  Handle
                </label>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="yogeshtech"
                  className="w-full rounded-xl border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--yt-text-muted)] mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--yt-text-muted)] mb-1">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[var(--yt-border)] bg-[var(--yt-bg)] px-3.5 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition-colors cursor-pointer"
          >
            {loading ? "Please wait..." : isRegister ? "Create Account" : "Sign In"}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-[var(--yt-text-muted)]">
          <div className="h-px flex-1 bg-[var(--yt-border)]" />
          <span>or</span>
          <div className="h-px flex-1 bg-[var(--yt-border)]" />
        </div>

        <button
          type="button"
          onClick={handleDemoLogin}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 rounded-full border border-[var(--yt-border)] bg-[var(--yt-surface)] hover:bg-[var(--yt-surface-hover)] py-2.5 text-sm font-medium transition-colors cursor-pointer"
        >
          <Sparkles className="h-4 w-4 text-amber-400" />
          One-Click Demo Creator (@techpulse)
        </button>

        <p className="mt-5 text-center text-xs text-[var(--yt-text-muted)]">
          {isRegister ? "Already have an account?" : "New to StreamTube?"}{" "}
          <button
            type="button"
            onClick={() => openAuthModal(isRegister ? "login" : "register")}
            className="text-blue-500 font-semibold hover:underline cursor-pointer"
          >
            {isRegister ? "Sign in" : "Create channel"}
          </button>
        </p>
      </div>
    </div>
  );
}
