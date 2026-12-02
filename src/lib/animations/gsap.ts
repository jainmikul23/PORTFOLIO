import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let initialized = false;

export function initGSAP(): typeof gsap {
  if (typeof window !== "undefined" && !initialized) {
    gsap.registerPlugin(ScrollTrigger);
    gsap.defaults({
      ease: "power3.out",
      duration: 0.8,
    });
    initialized = true;
  }
  return gsap;
}

export interface RevealOnScrollOptions {
  trigger?: gsap.DOMTarget;
  y?: number;
  x?: number;
  scale?: number;
  startOpacity?: number;
  duration?: number;
  delay?: number;
  stagger?: number;
  ease?: string;
  start?: string;
  onEnter?: () => void;
}

/**
 * Reliable scroll reveal that animates on entry and snaps cleanly if jumped past
 * via anchor navigation so cards are never left invisible.
 */
export function revealOnScroll(targets: gsap.DOMTarget, options: RevealOnScrollOptions = {}): void {
  const elements = gsap.utils.toArray<HTMLElement>(targets);
  if (elements.length === 0) return;

  const {
    trigger,
    y = 48,
    x = 0,
    scale = 1,
    startOpacity = 0,
    duration = 0.85,
    delay = 0,
    stagger = 0,
    ease = "power3.out",
    start = "top 92%",
    onEnter,
  } = options;

  const triggerEl =
    (trigger ? gsap.utils.toArray<HTMLElement>(trigger)[0] : elements[0]) ?? elements[0];
  if (!triggerEl) return;

  // Already in or above viewport on setup: keep visible and avoid hidden flash
  if (triggerEl.getBoundingClientRect().top <= window.innerHeight * 0.96) {
    return;
  }

  let settled = false;
  gsap.set(elements, { opacity: startOpacity, y, x, scale });

  const animateIn = () => {
    if (settled) return;
    settled = true;
    onEnter?.();
    gsap.to(elements, {
      opacity: 1,
      y: 0,
      x: 0,
      scale: 1,
      duration,
      delay,
      stagger,
      ease,
      overwrite: "auto",
    });
  };

  const snapIn = () => {
    if (settled) return;
    settled = true;
    gsap.set(elements, { opacity: 1, y: 0, x: 0, scale: 1 });
  };

  ScrollTrigger.create({
    trigger: triggerEl,
    start,
    end: "bottom top",
    once: true,
    onEnter: animateIn,
    onLeave: snapIn,
    onEnterBack: snapIn,
  });
}

export { gsap, ScrollTrigger };
