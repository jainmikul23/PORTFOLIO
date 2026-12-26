"use client";

import { useEffect, type ReactNode } from "react";
import { initSmoothScroll, destroySmoothScroll } from "@/lib/animations/scroll";
import { haptic } from "@/lib/haptics";

async function enableFastReloads() {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
  try {
    const firstVisit = !navigator.serviceWorker.controller;
    await navigator.serviceWorker.register("/sw.js");
    if (firstVisit) {
      const registration = await navigator.serviceWorker.ready;
      registration.active?.postMessage("prime");
    }
  } catch {
    // Private browsing and storage restrictions can disable the optional cache.
  }
}

export function ClientProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (document.readyState === "complete") void enableFastReloads();
    else window.addEventListener("load", enableFastReloads, { once: true });
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncScroll = () => {
      if (motion.matches) destroySmoothScroll();
      else initSmoothScroll();
    };
    syncScroll();
    motion.addEventListener("change", syncScroll);
    const cleanupHaptics = haptic.initGlobalListeners();
    return () => {
      window.removeEventListener("load", enableFastReloads);
      motion.removeEventListener("change", syncScroll);
      cleanupHaptics();
      destroySmoothScroll();
    };
  }, []);
  return children;
}
