"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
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
      const promptEvent = deferredPrompt;
      if (!promptEvent) {
        setShowTip(true);
        return;
      }
      // A beforeinstallprompt event can be used only once. Clear it first so a
      // stalled browser prompt cannot leave the Install App button inert.
      setDeferredPrompt(null);
      try {
        await promptEvent.prompt();
        const { outcome } = await promptEvent.userChoice;
        if (outcome === "accepted") {
          setStandalone(true);
          setShowTip(false);
          return;
        }
      } catch {
        // Fall through to the manual install tip.
      }
      setShowTip(true);
    },
  }), [deferredPrompt, ready, showTip, standalone]);

  return <AdminPwaContext.Provider value={value}>{children}</AdminPwaContext.Provider>;
}

export function AdminInstallButton({ compact = false }: { compact?: boolean }) {
  const ctx = useContext(AdminPwaContext);
  if (!ctx?.ready || ctx.standalone) return null;

  return (
    <div className="admin-install no-print relative">
      {ctx.showTip ? (
        <div role="status" className={`admin-install-tip z-50 px-3 py-2.5 text-[11px] leading-relaxed shadow-xl ${compact ? "admin-install-tip-compact" : "absolute right-0 top-full mt-2 w-[min(18rem,calc(100vw-2rem))]"}`}>
          <div className="flex items-start gap-2">
            <p>{installTip()}</p>
            <button
              type="button"
              onClick={() => ctx.setShowTip(false)}
              className="admin-install-tip-dismiss mt-0.5 shrink-0 transition-colors"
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
        aria-label="Install App"
        className={`admin-install-btn inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
          compact ? "h-10 w-10" : "h-10 px-3 text-[10px] tracking-[0.16em] uppercase"
        }`}
      >
        <Download size={compact ? 16 : 12} aria-hidden="true" />
        {compact ? <span className="sr-only">Install App</span> : "Install App"}
      </button>
    </div>
  );
}
