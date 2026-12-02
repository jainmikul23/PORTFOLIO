"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import styles from "./LoadingScreen.module.css";

const STATUS_TEXT = "Opening Portfolio...";

export function LoadingScreen() {
  const root = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const percentRef = useRef<HTMLSpanElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.dataset.portfolioLoaded = "true";
      window.dispatchEvent(new CustomEvent("portfolio:loaded"));
      return;
    }

    let cancelled = false;
    let finishTl: gsap.core.Timeline | undefined;
    const progress = { value: 0 };

    const updateProgress = () => {
      const pct = Math.min(100, Math.max(0, Math.round(progress.value)));
      if (percentRef.current) {
        percentRef.current.textContent = `${String(pct).padStart(3, "0")}%`;
      }
      if (fillRef.current) {
        gsap.set(fillRef.current, { scaleX: pct / 100 });
      }
    };

    gsap.set(root.current, { autoAlpha: 1, yPercent: 0 });
    gsap.fromTo(
      contentRef.current,
      { opacity: 0, y: 12 },
      { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" },
    );

    const intro = gsap.to(progress, {
      value: 88,
      duration: 1.05,
      ease: "power2.out",
      onUpdate: updateProgress,
    });

    const minDisplay = new Promise((resolve) => setTimeout(resolve, 1100));
    const fontFallback = new Promise((resolve) => setTimeout(resolve, 2000));

    Promise.all([minDisplay, Promise.race([document.fonts.ready, fontFallback])]).then(() => {
      if (cancelled) return;

      finishTl = gsap
        .timeline()
        .to(progress, {
          value: 100,
          duration: 0.48,
          ease: "power2.inOut",
          onStart: () => {
            intro.kill();
          },
          onUpdate: updateProgress,
        })
        .to(contentRef.current, {
          scale: 1.035,
          duration: 0.14,
          ease: "back.out(2.2)",
        })
        .to(contentRef.current, {
          opacity: 0,
          y: -26,
          scale: 0.96,
          duration: 0.36,
          delay: 0.08,
          ease: "power3.in",
          onStart: () => {
            document.documentElement.dataset.portfolioLoaded = "true";
            window.dispatchEvent(new CustomEvent("portfolio:loaded"));
          },
        })
        .to(
          root.current,
          {
            yPercent: -102,
            borderBottomLeftRadius: "36px",
            borderBottomRightRadius: "36px",
            duration: 0.85,
            ease: "power4.inOut",
          },
          "-=0.22",
        )
        .set(root.current, { autoAlpha: 0 });
    });

    return () => {
      cancelled = true;
      intro.kill();
      finishTl?.kill();
    };
  }, []);

  return (
    <div ref={root} className={styles.loadingContainer} aria-hidden="true">
      <div className={styles.top}>
        <span>MIKUL JAIN</span>
        <span>FULL STACK DEVELOPER</span>
      </div>

      <div ref={contentRef} className={styles.centerStack}>
        <div className={styles.loaderRow}>
          <span className={styles.bars}>
            <span className={`${styles.bar} ${styles.bar1}`} />
            <span className={`${styles.bar} ${styles.bar2}`} />
            <span className={`${styles.bar} ${styles.bar3}`} />
          </span>
          <span className={styles.statusText}>{STATUS_TEXT}</span>
        </div>

        <div className={styles.progressWrap}>
          <div className={styles.progressTrack}>
            <div ref={fillRef} className={styles.progressFill} />
          </div>
          <span ref={percentRef} className={styles.percentText}>
            000%
          </span>
        </div>
      </div>

      <div className={styles.bottom}>
        <span>INDORE, INDIA</span>
        <span>PROJECTS &amp; ACHIEVEMENTS</span>
      </div>
    </div>
  );
}
