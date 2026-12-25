"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface AdminPwaContextValue {
  standalone: boolean;
  ready: boolean;
  showTip: boolean;
  setShowTip: (value: boolean) => void;
  install: () => Promise<void>;
}

const AdminPwaContext = createContext<AdminPwaContextValue | null>(null);

function isStandaloneDisplay() {
  if (typeof window === "undefined") return false;
  const media = window.matchMedia("(display-mode: standalone)").matches
    || window.matchMedia("(display-mode: window-controls-overlay)").matches
    || window.matchMedia("(display-mode: fullscreen)").matches
    || window.matchMedia("(display-mode: minimal-ui)").matches;
  const iosStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return media || iosStandalone;
}

function installTip() {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) {
    return "On iPhone or iPad, tap Share, then Add to Home Screen to install JANKS Admin.";
  }
  if (/android/i.test(ua)) {
    return "In Chrome, open the menu and choose Install app or Add to Home screen.";
  }
  return "In Edge or Chrome, use the install icon in the address bar, or open the browser menu and choose Install JANKS Tailoring Admin. Then pin it to the taskbar.";
}

function pageHasAdminTabs(pathname: string | null) {
  return pathname === "/admin"
    || pathname === "/admin/clients"
    || pathname === "/admin/bookings"
    || pathname === "/admin/agreement";
}

export function AdminPwaProvider({ children }: { children: React.ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [showTip, setShowTip] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setStandalone(isStandaloneDisplay());
    setReady(true);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" }).catch(() => {
        // Installability does not depend on this worker; a failed register must not break admin.
      });
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      setShowTip(false);
      setStandalone(true);
    };
    const media = window.matchMedia("(display-mode: standalone)");
    const onDisplayChange = () => setStandalone(isStandaloneDisplay());

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    media.addEventListener("change", onDisplayChange);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
      media.removeEventListener("change", onDisplayChange);
    };
  }, []);

  const value = useMemo<AdminPwaContextValue>(() => ({
    standalone,
    ready,
    showTip,
    setShowTip,
    install: async () => {
      if (!deferredPrompt) {
        setShowTip(true);
        return;
      }
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (outcome === "accepted") {
        setStandalone(true);
        setShowTip(false);
      }
    },
  }), [deferredPrompt, ready, showTip, standalone]);

  return <AdminPwaContext.Provider value={value}>{children}</AdminPwaContext.Provider>;
}

export function AdminInstallButton({ tipPlacement = "below" }: { tipPlacement?: "above" | "below" }) {
  const ctx = useContext(AdminPwaContext);
  if (!ctx?.ready || ctx.standalone) return null;

  return (
    <div className="no-print relative flex flex-col items-end gap-2">
      {ctx.showTip ? (
        <div
          role="status"
          className={`absolute right-0 z-50 w-[min(18rem,calc(100vw-2rem))] border border-white/10 bg-[#111111] px-3 py-2.5 text-[11px] leading-relaxed text-white/70 shadow-xl ${
            tipPlacement === "above" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <div className="flex items-start gap-2">
            <p>{installTip()}</p>
            <button
              type="button"
              onClick={() => ctx.setShowTip(false)}
              className="mt-0.5 shrink-0 text-white/40 transition-colors hover:text-white"
              aria-label="Dismiss install tip"
            >
              <X size={12} />
            </button>
          </div>
        </div>
      ) : null}
      <button
        type="button"
        onClick={() => { void ctx.install(); }}
        className="inline-flex items-center gap-1.5 border border-[#BDA055]/45 bg-[#070707]/92 px-3 py-2 text-[10px] tracking-[0.16em] uppercase text-[#BDA055] transition-colors hover:border-[#BDA055] hover:text-[#D1BC85]"
      >
        <Download size={12} aria-hidden="true" />
        Install App
      </button>
    </div>
  );
}

export function AdminPwa() {
  const pathname = usePathname();
  if (pageHasAdminTabs(pathname)) return null;

  return (
    <header className="no-print pointer-events-none fixed bottom-4 left-3 z-40">
      <div className="pointer-events-auto">
        <AdminInstallButton tipPlacement="above" />
      </div>
    </header>
  );
}
