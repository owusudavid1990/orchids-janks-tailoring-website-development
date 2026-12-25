"use client";

import { useEffect, useState } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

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

export function AdminPwa() {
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

  if (!ready || standalone) return null;

  const handleInstall = async () => {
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
  };

  return (
    <header className="no-print pointer-events-none fixed right-3 top-[5.5rem] z-40 flex max-w-[min(calc(100%-1.5rem),20rem)] flex-col items-end gap-2 xl:top-[7.5rem]">
      {showTip ? (
        <div
          role="status"
          className="pointer-events-auto border border-white/10 bg-[#111111] px-3 py-2.5 text-[11px] leading-relaxed text-white/70 shadow-xl"
        >
          <div className="flex items-start gap-2">
            <p>{installTip()}</p>
            <button
              type="button"
              onClick={() => setShowTip(false)}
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
        onClick={handleInstall}
        className="pointer-events-auto inline-flex items-center gap-1.5 border border-[#BDA055]/45 bg-[#070707]/92 px-3 py-2 text-[10px] tracking-[0.16em] uppercase text-[#BDA055] shadow-lg backdrop-blur-sm transition-colors hover:border-[#BDA055] hover:text-[#D1BC85]"
      >
        <Download size={12} aria-hidden="true" />
        Install App
      </button>
    </header>
  );
}
