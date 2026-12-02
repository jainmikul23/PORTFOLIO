"use client";

import { useEffect, type ReactNode } from "react";
import { initSmoothScroll, destroySmoothScroll } from "@/lib/animations/scroll";
import { LoadingScreen } from "@/components/ui/LoadingScreen";

export function ClientProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    initSmoothScroll();
    return () => destroySmoothScroll();
  }, []);
  return (
    <>
      <LoadingScreen />
      {children}
    </>
  );
}
