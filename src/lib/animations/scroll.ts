import Lenis from "lenis";
import { gsap, ScrollTrigger, initGSAP } from "./gsap";
import { prefersReducedMotion } from "./config";

let lenisInstance: Lenis | null = null;
let tickerHandler: ((time: number) => void) | null = null;
let clickHandler: ((e: MouseEvent) => void) | null = null;

export function initSmoothScroll(): Lenis | null {
  if (typeof window === "undefined") return null;
  if (prefersReducedMotion()) return null;

  if (lenisInstance) return lenisInstance;

  initGSAP();

  // Ultra-smooth buttery scroll with zero friction
  const lenis = new Lenis({
    duration: 1.35,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: "vertical",
    gestureOrientation: "vertical",
    smoothWheel: true,
    wheelMultiplier: 1.0,
    touchMultiplier: 1.8,
    infinite: false,
  });

  lenisInstance = lenis;

  // Synchronize Lenis scroll with GSAP ScrollTrigger
  lenis.on("scroll", ScrollTrigger.update);

  const tickerCallback = (time: number) => {
    lenis.raf(time * 1000);
  };

  tickerHandler = tickerCallback;
  gsap.ticker.add(tickerCallback);
  // Crucial: Set lagSmoothing to 0 to prevent GSAP and Lenis from fighting over frame timing
  gsap.ticker.lagSmoothing(0);

  // Delegated smooth scroll for any internal anchor link
  clickHandler = (e: MouseEvent) => {
    const target = (e.target as HTMLElement).closest('a[href^="#"]');
    if (!target) return;
    const href = target.getAttribute("href");
    if (href && href.startsWith("#") && href.length > 1) {
      const element = document.querySelector(href);
      if (element) {
        e.preventDefault();
        lenis.scrollTo(element as HTMLElement, { offset: -60, duration: 1.2 });
      }
    }
  };

  document.addEventListener("click", clickHandler);

  return lenis;
}

export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function destroySmoothScroll(): void {
  if (tickerHandler) {
    gsap.ticker.remove(tickerHandler);
    tickerHandler = null;
  }
  if (clickHandler) {
    document.removeEventListener("click", clickHandler);
    clickHandler = null;
  }
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
}
