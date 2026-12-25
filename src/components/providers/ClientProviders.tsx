"use client";

import { useEffect, type ReactNode } from "react";
import { initSmoothScroll, destroySmoothScroll } from "@/lib/animations/scroll";
import { haptic } from "@/lib/haptics";

export function ClientProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncScroll = () => {
      if (motion.matches) destroySmoothScroll();
      else initSmoothScroll();
    };
    syncScroll();
    motion.addEventListener("change", syncScroll);
    const cleanupHaptics = haptic.initGlobalListeners();
    return () => {
      motion.removeEventListener("change", syncScroll);
      cleanupHaptics();
      destroySmoothScroll();
    };
  }, []);
  return children;
}
