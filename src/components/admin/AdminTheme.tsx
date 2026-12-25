"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import {
  ADMIN_THEME_EVENT,
  applyAdminTheme,
  clearAdminTheme,
  isAdminPath,
  readAdminTheme,
  toggleAdminTheme,
  writeAdminTheme,
  type AdminTheme,
} from "@/lib/admin-theme";

interface AdminThemeContextValue {
  theme: AdminTheme;
  setTheme: (theme: AdminTheme) => void;
  toggle: () => void;
}

const AdminThemeContext = createContext<AdminThemeContextValue | null>(null);

function currentTheme(): AdminTheme {
  if (typeof document === "undefined") return "dark";
  const marked = document.documentElement.getAttribute("data-janks-admin-theme");
  if (marked === "light" || marked === "dark") return marked;
  return readAdminTheme(window.localStorage);
}

export function AdminThemeProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [theme, setThemeState] = useState<AdminTheme>("dark");

  useLayoutEffect(() => {
    if (!isAdminPath(pathname)) {
      clearAdminTheme();
      return;
    }
    const next = currentTheme();
    setThemeState(next);
    applyAdminTheme(next);
  }, [pathname]);

  useEffect(() => {
    return () => clearAdminTheme();
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key !== "janks-admin-theme") return;
      if (!isAdminPath(window.location.pathname)) return;
      const next = readAdminTheme(window.localStorage);
      setThemeState(next);
      applyAdminTheme(next);
    };
    const onTheme = (event: Event) => {
      const next = (event as CustomEvent<AdminTheme>).detail;
      if (next === "light" || next === "dark") setThemeState(next);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(ADMIN_THEME_EVENT, onTheme);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(ADMIN_THEME_EVENT, onTheme);
    };
  }, []);

  const setTheme = useCallback((next: AdminTheme) => {
    const stored = writeAdminTheme(next, window.localStorage);
    setThemeState(stored);
    applyAdminTheme(stored);
    window.dispatchEvent(new CustomEvent(ADMIN_THEME_EVENT, { detail: stored }));
  }, []);

  const toggle = useCallback(() => {
    setTheme(toggleAdminTheme(theme));
  }, [setTheme, theme]);

  const value = useMemo(() => ({ theme, setTheme, toggle }), [theme, setTheme, toggle]);

  return (
    <AdminThemeContext.Provider value={value}>
      <div data-janks-admin-shell="" className="min-h-screen">
        {children}
      </div>
    </AdminThemeContext.Provider>
  );
}

export function useAdminTheme(): AdminThemeContextValue {
  const value = useContext(AdminThemeContext);
  if (!value) {
    return {
      theme: "dark",
      setTheme: () => {},
      toggle: () => {},
    };
  }
  return value;
}

export function AdminThemeToggle({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();
  const { theme, toggle } = useAdminTheme();
  if (!isAdminPath(pathname)) return null;

  const next = theme === "light" ? "dark" : "light";
  const label = next === "light" ? "Switch to light mode" : "Switch to dark mode";
  const visible = theme === "light" ? "Dark" : "Light";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-charcoal/15 bg-charcoal/5 px-3 text-charcoal transition-colors hover:border-charcoal/40 hover:bg-charcoal hover:text-cream"
    >
      {theme === "light" ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
      {compact ? <span className="sr-only">{visible} mode</span> : <span className="hidden text-[10px] tracking-[0.16em] uppercase sm:inline">{visible}</span>}
    </button>
  );
}
