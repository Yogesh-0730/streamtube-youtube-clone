"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Menu,
  Search,
  X,
  Play,
  Plus,
  Sun,
  Moon,
  Home,
  Flame,
  Tv,
  History,
  ThumbsUp,
  Clapperboard,
  UserCircle2,
  LogOut,
  Database,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { AuthModal } from "./AuthModal";

function ShellContent({ children }: { children: React.ReactNode }) {
  const {
    user,
    subscriptions,
    theme,
    sidebarOpen,
    mobileDrawerOpen,
    systemMode,
    setSidebarOpen,
    setMobileDrawerOpen,
    openAuthModal,
    toggleTheme,
    signOut,
  } = useApp();

  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isWatchPage = pathname.startsWith("/watch");

  const [searchText, setSearchText] = useState(
    searchParams.get("search_query") ?? searchParams.get("q") ?? ""
  );
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [pathname, searchParams, setMobileDrawerOpen]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchText.trim();
    if (!trimmed) {
      router.push("/");
      return;
    }
    router.push(`/results?search_query=${encodeURIComponent(trimmed)}`);
  }

  function handleMenuClick() {
    if (window.innerWidth < 1024 || isWatchPage) {
      setMobileDrawerOpen((prev) => !prev);
    } else {
      setSidebarOpen((prev) => !prev);
    }
  }

  const currentFeed = searchParams.get("feed") ?? (pathname === "/" ? "home" : "");

  const navItems = [
    { label: "Home", href: "/", icon: Home, active: pathname === "/" && currentFeed === "home" },
    { label: "Trending", href: "/?feed=trending", icon: Flame, active: currentFeed === "trending" },
    {
      label: "Subscriptions",
      href: "/?feed=subscriptions",
      icon: Tv,
      active: currentFeed === "subscriptions",
    },
  ];

  const libraryItems = [
    { label: "History", href: "/?feed=history", icon: History, active: currentFeed === "history" },
    {
      label: "Liked videos",
      href: "/?feed=liked",
      icon: ThumbsUp,
      active: currentFeed === "liked",
    },
    {
      label: "Creator Studio",
      href: "/studio",
      icon: Clapperboard,
      active: pathname.startsWith("/studio"),
    },
  ];

  const renderSidebarLinks = (compact: boolean) => (
    <div className="flex flex-col h-full justify-between py-2">
      <div className="space-y-1 px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex items-center ${
                compact ? "flex-col justify-center gap-1 py-3 px-1 text-[10px]" : "gap-5 px-3 py-2.5 text-sm"
              } rounded-xl transition-colors ${
                item.active
                  ? "bg-[var(--yt-surface-hover)] font-semibold"
                  : "hover:bg-[var(--yt-surface)] font-normal"
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        {!compact && (
          <>
            <div className="my-3 h-px bg-[var(--yt-border)]" />
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-[var(--yt-text-muted)]">
              You
            </p>
            {libraryItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center gap-5 px-3 py-2.5 text-sm rounded-xl transition-colors ${
                    item.active
                      ? "bg-[var(--yt-surface-hover)] font-semibold"
                      : "hover:bg-[var(--yt-surface)]"
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}

            {subscriptions.length > 0 && (
              <>
                <div className="my-3 h-px bg-[var(--yt-border)]" />
                <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-[var(--yt-text-muted)]">
                  Subscriptions
                </p>
                {subscriptions.map((ch) => (
                  <Link
                    key={ch.id}
                    href={`/channel/${encodeURIComponent(ch.handle)}`}
                    className="flex items-center gap-3 px-3 py-2 text-sm rounded-xl hover:bg-[var(--yt-surface)] transition-colors"
                  >
                    <img
                      src={ch.avatarUrl || "/avatars/devforge.svg"}
                      alt={ch.name}
                      className="h-6 w-6 rounded-full object-cover shrink-0"
                    />
                    <span className="truncate">{ch.name}</span>
                  </Link>
                ))}
              </>
            )}
          </>
        )}
      </div>

      {!compact && systemMode && (
        <div className="px-4 pt-3 border-t border-[var(--yt-border)] text-[11px] text-[var(--yt-text-muted)]">
          <div className="flex items-center gap-1.5 font-medium">
            <Database className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              {systemMode.database === "postgresql" ? "PostgreSQL Connected" : "Demo Mode (In-Memory)"}
            </span>
          </div>
          <p className="mt-0.5 opacity-80">
            Media: {systemMode.storage === "cloudinary" ? "Cloudinary CDN" : "Local Storage"}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 h-14 bg-[var(--yt-bg)]/95 backdrop-blur-md px-3 sm:px-4 flex items-center justify-between gap-3 border-b border-transparent">
        {/* Left: Menu + Brand */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <button
            onClick={handleMenuClick}
            aria-label="Toggle navigation menu"
            className="rounded-full p-2 hover:bg-[var(--yt-surface)] transition-colors cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/" className="flex items-center gap-1.5 select-none">
            <span className="flex h-6 w-8 items-center justify-center rounded-lg bg-[var(--yt-red)] shadow-xs">
              <Play className="h-3.5 w-3.5 fill-white text-white" />
            </span>
            <span className="text-lg font-bold tracking-tighter">StreamTube</span>
            <span className="text-[10px] font-semibold text-[var(--yt-text-muted)] self-start mt-0.5">
              PRO
            </span>
          </Link>
        </div>

        {/* Center: Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 max-w-2xl flex items-center"
        >
          <div className="flex flex-1 items-center rounded-l-full border border-[var(--yt-border)] bg-[var(--yt-bg)] focus-within:border-blue-500 pl-4 pr-2 h-10">
            <Search className="h-4 w-4 text-[var(--yt-text-muted)] mr-2.5 hidden sm:block shrink-0" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search videos, channels, topics..."
              className="w-full bg-transparent text-sm focus:outline-none"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => {
                  setSearchText("");
                  if (pathname === "/results") router.push("/");
                }}
                className="p-1 rounded-full hover:bg-[var(--yt-surface)] text-[var(--yt-text-muted)] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            aria-label="Search"
            className="h-10 px-5 rounded-r-full border border-l-0 border-[var(--yt-border)] bg-[var(--yt-surface)] hover:bg-[var(--yt-surface-hover)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>

        {/* Right: Create + Theme + Account */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <Link
            href="/studio"
            className="flex items-center gap-1.5 rounded-full bg-[var(--yt-surface)] hover:bg-[var(--yt-surface-hover)] px-3 py-1.5 text-sm font-medium transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Create</span>
          </Link>

          <button
            onClick={toggleTheme}
            aria-label="Toggle light/dark theme"
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            className="rounded-full p-2 hover:bg-[var(--yt-surface)] transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5 text-amber-400" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>

          {user ? (
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => setProfileMenuOpen((p) => !p)}
                className="flex items-center gap-2 rounded-full p-0.5 hover:ring-2 hover:ring-[var(--yt-border)] cursor-pointer"
                aria-label="Account menu"
              >
                <img
                  src={user.avatarUrl || "/avatars/devforge.svg"}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover"
                />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-[var(--yt-border)] bg-[var(--yt-surface-elevated)] shadow-2xl py-2 z-50">
                  <div className="px-4 py-3 border-b border-[var(--yt-border)] flex items-center gap-3">
                    <img
                      src={user.avatarUrl || "/avatars/devforge.svg"}
                      alt={user.name}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{user.name}</p>
                      <p className="text-xs text-[var(--yt-text-muted)] truncate">
                        {user.handle}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/channel/${encodeURIComponent(user.handle)}`}
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[var(--yt-surface)]"
                  >
                    <UserCircle2 className="h-4 w-4" />
                    View your channel
                  </Link>
                  <Link
                    href="/studio"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[var(--yt-surface)]"
                  >
                    <Clapperboard className="h-4 w-4" />
                    Creator Studio
                  </Link>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      signOut();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-[var(--yt-surface)] text-left text-red-500 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => openAuthModal("login")}
              className="flex items-center gap-1.5 rounded-full border border-[var(--yt-border)] hover:bg-blue-500/10 text-blue-500 px-3.5 py-1.5 text-sm font-semibold transition-colors cursor-pointer"
            >
              <UserCircle2 className="h-4 w-4" />
              <span>Sign in</span>
            </button>
          )}
        </div>
      </header>

      {/* Body Layout */}
      <div className="flex flex-1 min-h-0">
        {/* Desktop Persistent Sidebar (hidden on Watch Page) */}
        {!isWatchPage && (
          <aside
            className={`hidden lg:block shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto transition-all duration-150 ${
              sidebarOpen ? "w-60" : "w-[72px]"
            }`}
          >
            {renderSidebarLinks(!sidebarOpen)}
          </aside>
        )}

        {/* Slide-over Drawer (Mobile & Watch Page) */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 flex">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileDrawerOpen(false)}
            />
            <aside className="relative z-10 w-64 bg-[var(--yt-bg)] h-full overflow-y-auto border-r border-[var(--yt-border)] flex flex-col">
              <div className="h-14 px-4 flex items-center gap-4 border-b border-[var(--yt-border)] shrink-0">
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded-full p-2 hover:bg-[var(--yt-surface)] cursor-pointer"
                  aria-label="Close navigation menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <Link href="/" className="flex items-center gap-1.5">
                  <span className="flex h-6 w-8 items-center justify-center rounded-lg bg-[var(--yt-red)]">
                    <Play className="h-3.5 w-3.5 fill-white text-white" />
                  </span>
                  <span className="text-lg font-bold tracking-tighter">StreamTube</span>
                </Link>
              </div>
              <div className="flex-1 overflow-y-auto">{renderSidebarLinks(false)}</div>
            </aside>
          </div>
        )}

        <main className="flex-1 min-w-0">{children}</main>
      </div>

      <AuthModal />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-[var(--yt-bg)] text-[var(--yt-text)]">
          {children}
        </div>
      }
    >
      <ShellContent>{children}</ShellContent>
    </React.Suspense>
  );
}
