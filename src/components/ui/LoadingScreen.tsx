"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import styles from "./LoadingScreen.module.css";

const STATUS_MESSAGES = ["Opening Portfolio...", "Loading Orbit Core..."];

export function LoadingScreen() {
  const root = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.dataset.portfolioLoaded = "true";
      window.dispatchEvent(new CustomEvent("portfolio:loaded"));
      return;
    }

    let cancelled = false;
    let finishTl: gsap.core.Timeline | undefined;

    gsap.set(root.current, { autoAlpha: 1 });
    gsap.fromTo(
      contentRef.current,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" },
    );

    const swapTimer = window.setTimeout(() => {
      if (!cancelled) setMessageIndex(1);
    }, 650);

    const minDisplay = new Promise((resolve) => setTimeout(resolve, 1150));
    const fontFallback = new Promise((resolve) => setTimeout(resolve, 2000));

    Promise.all([minDisplay, Promise.race([document.fonts.ready, fontFallback])]).then(() => {
      if (cancelled) return;

      finishTl = gsap
        .timeline()
        .to(contentRef.current, {
          opacity: 0,
          y: -12,
          duration: 0.42,
          ease: "power3.in",
          onStart: () => {
            document.documentElement.dataset.portfolioLoaded = "true";
            window.dispatchEvent(new CustomEvent("portfolio:loaded"));
          },
        })
        .to(
          root.current,
          {
            autoAlpha: 0,
            duration: 0.55,
            ease: "power2.inOut",
          },
          "-=0.18",
        );
    });

    return () => {
      cancelled = true;
      window.clearTimeout(swapTimer);
      finishTl?.kill();
    };
  }, []);

  return (
    <div ref={root} className={styles.loadingContainer} aria-hidden="true">
      <div ref={contentRef} className={styles.loaderRow}>
        <span className={styles.bars}>
          <span className={`${styles.bar} ${styles.bar1}`} />
          <span className={`${styles.bar} ${styles.bar2}`} />
          <span className={`${styles.bar} ${styles.bar3}`} />
        </span>
        <span className={styles.statusText}>{STATUS_MESSAGES[messageIndex]}</span>
      </div>
    </div>
  );
}
