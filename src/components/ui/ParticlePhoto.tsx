"use client";

import { useEffect, useRef } from "react";
import { preload } from "react-dom";
import { initGSAP, ScrollTrigger } from "@/lib/animations/gsap";
import { createParticles, createRenderer } from "./portraitParticles";
import styles from "./ParticlePhoto.module.css";

interface ParticlePhotoProps {
  variant: "hero" | "about";
  alt: string;
}

export function ParticlePhoto({ variant, alt }: ParticlePhotoProps) {
  const container = useRef<HTMLDivElement>(null);
  const url = `/particles/${variant}.bin`;
  const hero = variant === "hero";
  if (hero) preload(url, { as: "fetch", crossOrigin: "anonymous" });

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
      const dots = createParticles(data);
      let renderer = createRenderer(root, dots.vertices);
      const entered = performance.now();
      let lastTime = entered;
      let lastInput = -Infinity;
      let previousX = 0,
        previousY = 0;
      let pending: { x: number; y: number; pressed: boolean } | undefined;
      let exit: ScrollTrigger | undefined;
      const paint = (now: number) => {
        frame = 0;
        if (!visible) return;
        const dt = Math.min(1 / 30, Math.max(0, now - lastTime) / 1000);
        lastTime = now;
        const intro = reduced.matches ? 0 : Math.max(0, 1 - (now - entered) / 840);
        if (pending && !reduced.matches) {
          const { x, y, pressed } = pending;
          if (now - lastInput > 100) {
            previousX = x;
            previousY = y;
          }
          dots.scatter(x, y, previousX, previousY, pressed ? 0.19 : 0.14);
          previousX = x;
          previousY = y;
          lastInput = now;
        }
        pending = undefined;
        const settled = reduced.matches || now - lastInput > 1250;
        const progress = exit?.progress ?? 0;
        dots.update(dt, intro ** 3, progress * (0.55 + 0.45 * progress), settled);
        renderer.draw();
        const moving = intro > 0 || !settled;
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
          Math.min(3840, root.clientWidth * 2 * Math.max(1, window.devicePixelRatio)),
        );
        if (!side) return;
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
        const rect = root.getBoundingClientRect();
        pending = {
          x: (event.clientX - rect.left) / rect.width,
          y: (event.clientY - rect.top) / rect.height,
          pressed: event.buttons !== 0,
        };
        request();
      };
      const lost = () => {
        renderer.dispose();
        renderer = createRenderer(root, dots.vertices, true);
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
      cleanup = () => {
        observer.disconnect();
        exit?.kill();
        renderer.dispose();
        renderer.canvas.remove();
        delete root.dataset.painted;
      };
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      if (!visible) return;
      if (wake) {
        wake();
        return;
      }
      if (loading) return;
      loading = true;
      fetch(url, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error("Failed to load portrait particles");
          return response.arrayBuffer();
        })
        .then((buffer) => {
          if (!controller.signal.aborted) start(new Uint8Array(buffer));
        })
        .catch((error) => {
          loading = false;
          if (!controller.signal.aborted) console.error(error);
        });
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
      controller.abort();
      cancelAnimationFrame(frame);
      cleanup?.();
    };
  }, [hero, url]);
  return (
    <div ref={container} className={styles.photo} role="img" aria-label={alt} data-haptic="light" />
  );
}
