"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import type { ChannelSummary, UserSession } from "@/lib/types";

interface ToastMessage {
  id: number;
  text: string;
}

interface AppContextValue {
  user: UserSession | null;
  authLoading: boolean;
  subscriptions: ChannelSummary[];
  theme: "dark" | "light";
  sidebarOpen: boolean;
  mobileDrawerOpen: boolean;
  authModalMode: "login" | "register" | null;
  systemMode: { database: string; storage: string } | null;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setMobileDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  openAuthModal: (mode?: "login" | "register") => void;
  closeAuthModal: () => void;
  toggleTheme: () => void;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
  showToast: (text: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [subscriptions, setSubscriptions] = useState<ChannelSummary[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register" | null>(null);
  const [systemMode, setSystemMode] = useState<{ database: string; storage: string } | null>(
    null
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const theme = useSyncExternalStore<"dark" | "light">(
    (onStoreChange) => {
      const handler = () => onStoreChange();
      window.addEventListener("yt-theme-change", handler);
      window.addEventListener("storage", handler);
      return () => {
        window.removeEventListener("yt-theme-change", handler);
        window.removeEventListener("storage", handler);
      };
    },
    () => {
      const stored = localStorage.getItem("yt_clone_theme");
      return stored === "light" ? "light" : "dark";
    },
    () => "dark"
  );

  const showToast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem("yt_clone_theme", next);
    const root = document.documentElement;
    if (next === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    window.dispatchEvent(new Event("yt-theme-change"));
  }, [theme]);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          user: UserSession | null;
          subscriptions: ChannelSummary[];
        };
        setUser(data.user);
        setSubscriptions(data.subscriptions ?? []);
      }
    } catch {
      // ignore
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user: UserSession | null; subscriptions: ChannelSummary[] } | null) => {
        if (!active || !data) return;
        setUser(data.user);
        setSubscriptions(data.subscriptions ?? []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    fetch("/api/health")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && d) setSystemMode({ database: d.database, storage: d.storage });
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setSubscriptions([]);
    showToast("Signed out");
  }, [showToast]);

  const openAuthModal = useCallback((mode: "login" | "register" = "login") => {
    setAuthModalMode(mode);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalMode(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        subscriptions,
        theme,
        sidebarOpen,
        mobileDrawerOpen,
        authModalMode,
        systemMode,
        setSidebarOpen,
        setMobileDrawerOpen,
        openAuthModal,
        closeAuthModal,
        toggleTheme,
        refreshAuth,
        signOut,
        showToast,
      }}
    >
      {children}
      {/* Toast Notifications */}
      <div className="fixed bottom-5 left-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto rounded-lg bg-[#212121] text-white dark:bg-[#f1f1f1] dark:text-[#0f0f0f] px-4 py-2.5 text-sm font-medium shadow-xl border border-black/10 dark:border-white/10"
          >
            {t.text}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
