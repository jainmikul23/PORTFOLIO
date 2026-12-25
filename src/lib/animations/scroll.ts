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

  const lenis = new Lenis({
    // Frame-rate independent damping for wheel/trackpad input. Touch keeps OS inertia.
    lerp: 0.092,
    smoothWheel: true,
    syncTouch: false,
    stopInertiaOnNavigate: true,
  });

  lenisInstance = lenis;

  // Synchronize Lenis scroll with GSAP ScrollTrigger
  lenis.on("scroll", ScrollTrigger.update);

  const tickerCallback = (time: number) => {
    lenis.raf(time * 1000);
  };

  tickerHandler = tickerCallback;
  // Advance the scroll position before GSAP renders the corresponding frame.
  gsap.ticker.add(tickerCallback, false, true);

  // Delegated smooth scroll for any internal anchor link
  clickHandler = (e: MouseEvent) => {
    if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)
      return;
    const target = (e.target as HTMLElement).closest('a[href^="#"]');
    if (!target) return;
    const href = target.getAttribute("href");
    if (href && href.startsWith("#") && href.length > 1) {
      const element = document.getElementById(href.slice(1));
      if (element) {
        e.preventDefault();
        const screens = Math.abs(element.getBoundingClientRect().top) / window.innerHeight;
        lenis.scrollTo(element, {
          duration: Math.min(1.65, 0.62 + 0.27 * Math.sqrt(screens)),
          easing: (t) => t * t * (3 - 2 * t),
          onComplete: () => {
            if (!element.hasAttribute("tabindex")) element.tabIndex = -1;
            element.focus({ preventScroll: true });
          },
        });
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
