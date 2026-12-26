"use client";

import { useEffect, useRef } from "react";
import { preload } from "react-dom";
import monogram from "@/content/monogram.json";
import { initGSAP, ScrollTrigger } from "@/lib/animations/gsap";
import { loadPortrait, portraitFiles, type Portrait } from "./portraitData";
import { createRenderer } from "./portraitParticles";
import { createTrail, type Stroke } from "./portraitTrail";
import styles from "./ParticlePhoto.module.css";

interface ParticlePhotoProps {
  variant: Portrait;
  alt: string;
}

export function ParticlePhoto({ variant, alt }: ParticlePhotoProps) {
  const container = useRef<HTMLDivElement>(null);
  const hero = variant === "hero";
  if (hero) preload(portraitFiles.hero, { as: "fetch", crossOrigin: "anonymous" });

  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    let visible = false;
    let loading = false;
    let frame = 0;
    let cleanup: (() => void) | undefined;
    let wake: (() => void) | undefined;

    const start = (data: Uint8Array) => {
      const trail = createTrail();
      let renderer = createRenderer(root, data, hero);
      let entered: number | undefined;
      let lastTime = 0;
      let lastInput = -Infinity;
      let previousX = 0,
        previousY = 0;
      let pending: PointerEvent | undefined;
      let resetStroke = true;
      let exit: ScrollTrigger | undefined;
      const paint = (now: number) => {
        frame = 0;
        if (!visible) return;
        entered ??= now;
        // Don't treat idle time as motion when the first input wakes the canvas.
        const dt =
          lastInput === -Infinity ? 1 / 120 : Math.min(1 / 20, Math.max(0, now - lastTime) / 1000);
        lastTime = now;
        const duration = hero ? 1320 : 1100;
        const age = now - entered;
        const arrival = reduced.matches ? 1 : Math.min(1, age / duration);
        let stroke: Stroke | undefined;
        if (pending && !reduced.matches) {
          const rect = root.getBoundingClientRect();
          const x = (pending.clientX - rect.left) / rect.width;
          const y = (pending.clientY - rect.top) / rect.height;
          if (resetStroke || now - lastInput > 120) {
            previousX = x;
            previousY = y;
          }
          stroke = { x, y, fromX: previousX, fromY: previousY, pressed: pending.buttons !== 0 };
          resetStroke = false;
          previousX = x;
          previousY = y;
          lastInput = now;
        }
        pending = undefined;
        const settled = reduced.matches || now - lastInput > 1150;
        if (!settled) trail.update(dt, stroke);
        else if (lastInput !== -Infinity) {
          lastInput = -Infinity;
          trail.clear();
        }
        const progress = exit?.progress ?? 0;
        renderer.draw(
          arrival,
          progress * (0.55 + 0.45 * progress),
          settled ? undefined : trail.pixels,
        );
        const moving = arrival < 1 || !settled;
        const state = moving ? "moving" : "rest";
        if (root.dataset.painted !== state) root.dataset.painted = state;
        if (moving) request();
      };
      const request = () => {
        if (!frame && visible) frame = requestAnimationFrame(paint);
      };
      wake = request;
      const resize = () => {
        const side = Math.round(
          Math.min(renderer.maxSide, root.clientWidth * 2 * Math.max(1, window.devicePixelRatio)),
        );
        if (!side || (side === renderer.canvas.width && side === renderer.canvas.height)) return;
        renderer.canvas.width = renderer.canvas.height = side;
        request();
      };
      const syncMotion = () => {
        exit?.kill();
        exit = undefined;
        if (hero && !reduced.matches) {
          initGSAP();
          exit = ScrollTrigger.create({
            trigger: root,
            start: "clamp(top 40%)",
            end: "bottom 7%",
            onUpdate: request,
          });
        }
        request();
      };
      const point = (event: PointerEvent) => {
        if (!event.isPrimary || reduced.matches) return;
        pending = event;
        request();
      };
      const lost = () => {
        renderer.dispose();
        renderer = createRenderer(root, data, hero, true);
        resize();
      };
      const observer = new ResizeObserver(resize);
      observer.observe(root);
      resize();
      syncMotion();
      const { signal } = controller;
      reduced.addEventListener("change", syncMotion, { signal });
      renderer.canvas.addEventListener("webglcontextlost", lost, { signal });
      root.addEventListener("pointermove", point, { passive: true, signal });
      root.addEventListener("pointerdown", point, { passive: true, signal });
      root.addEventListener(
        "pointerleave",
        () => {
          resetStroke = true;
        },
        { signal },
      );
      cleanup = () => {
        observer.disconnect();
        exit?.kill();
        renderer.dispose();
        renderer.canvas.remove();
        delete root.dataset.painted;
      };
    };

    const prepare = () => {
      if (loading) return;
      loading = true;
      loadPortrait(variant, controller.signal)
        .then((points) => {
          if (!controller.signal.aborted) start(points);
        })
        .catch((error) => {
          loading = false;
          if (!controller.signal.aborted) console.error(error);
        });
    };
    // Warm up the next portrait before it enters the viewport. Wait until
    // it's visible to start the animation clock and draw the first frame.
    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        nearby.disconnect();
        prepare();
      },
      { rootMargin: "600px 0px" },
    );
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      if (!visible) return;
      if (wake) wake();
      else prepare();
    });
    if (hero) prepare();
    else nearby.observe(root);
    observer.observe(root);
    return () => {
      nearby.disconnect();
      observer.disconnect();
      controller.abort();
      cancelAnimationFrame(frame);
      cleanup?.();
    };
  }, [hero, variant]);
  return (
    <div ref={container} className={styles.photo} role="img" aria-label={alt} data-haptic="light">
      {/* Match the initial particle coordinates while the renderer starts. */}
      {hero && (
        <svg className={styles.initials} viewBox="0 0 60 34" aria-hidden="true">
          <path d={monogram.join(" ")} fill="currentColor" />
        </svg>
      )}
    </div>
  );
}
