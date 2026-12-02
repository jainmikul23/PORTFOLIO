"use client";

import { useEffect, type ReactNode } from "react";
import { initSmoothScroll, destroySmoothScroll } from "@/lib/animations/scroll";
import { haptic } from "@/lib/haptics";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

export function ClientProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    initSmoothScroll();
    const cleanupHaptics = haptic.initGlobalListeners();
    return () => {
      cleanupHaptics();
      destroySmoothScroll();
    };
  }, []);
  return (
    <>
      <LoadingScreen />
      {children}
    </>
  );
}
