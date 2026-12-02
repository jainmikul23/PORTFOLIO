"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import styles from "./LoadingScreen.module.css";

export function LoadingScreen() {
  const root = useRef<HTMLDivElement>(null);
  const number = useRef<HTMLSpanElement>(null);
  const line = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.dataset.portfolioLoaded = "true";
      window.dispatchEvent(new CustomEvent("portfolio:loaded"));
      return;
    }
    let cancelled = false;
    let finish: gsap.core.Timeline | undefined;
    const progress = { value: 0 };
    gsap.set(root.current, { autoAlpha: 1 });
    const update = () => {
      if (number.current)
        number.current.textContent = String(Math.round(progress.value)).padStart(3, "0");
      gsap.set(line.current, { scaleX: progress.value / 100 });
    };
    const intro = gsap.to(progress, {
      value: 88,
      duration: 1.2,
      ease: "power2.out",
      onUpdate: update,
    });
    const timeout = new Promise((resolve) => setTimeout(resolve, 2500));
    Promise.race([document.fonts.ready, timeout]).then(() => {
      if (cancelled) return;
      finish = gsap
        .timeline({ delay: 0.8 })
        .to(progress, {
          value: 100,
          duration: 0.55,
          onStart: () => {
            intro.kill();
          },
          onUpdate: update,
          ease: "power2.inOut",
        })
        .to(root.current, {
          yPercent: -100,
          duration: 0.9,
          ease: "power4.inOut",
          delay: 0.15,
          onStart: () => {
            document.documentElement.dataset.portfolioLoaded = "true";
            window.dispatchEvent(new CustomEvent("portfolio:loaded"));
          },
        })
        .set(root.current, { autoAlpha: 0 });
    });
    return () => {
      cancelled = true;
      intro.kill();
      finish?.kill();
    };
  }, []);
  return (
    <div ref={root} className={styles.loadingContainer} aria-hidden="true">
      <div className={styles.top}>
        <span>MIKUL JAIN</span>
        <span>FULL STACK DEVELOPER</span>
      </div>
      <div className={styles.center}>
        <p>
          Mikul Jain
          <br />
          Portfolio
        </p>
        <span ref={number}>000</span>
      </div>
      <div className={styles.bottom}>
        <span>LOADING</span>
        <span>PROJECTS & ACHIEVEMENTS</span>
      </div>
      <div ref={line} className={styles.loadingBar} />
    </div>
  );
}
