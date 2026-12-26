import Lenis from "lenis";
import { gsap, ScrollTrigger, initGSAP } from "./gsap";
import { prefersReducedMotion } from "./config";

let lenisInstance: Lenis | null = null;
let tickerHandler: ((time: number, deltaMs: number) => void) | null = null;
let clickHandler: ((e: MouseEvent) => void) | null = null;

export function initSmoothScroll(): Lenis | null {
  if (typeof window === "undefined") return null;
  if (prefersReducedMotion()) return null;

  if (lenisInstance) return lenisInstance;

  initGSAP();

  const lenis: Lenis = new Lenis({
    smoothWheel: true,
    syncTouch: false,
    stopInertiaOnNavigate: true,
    virtualScroll(input) {
      if (input.event.type !== "wheel" || input.event.ctrlKey || !input.deltaY) return true;
      const queued = lenis.targetScroll - lenis.animatedScroll;
      // A reversal should take effect on the next frame, even mid-glide.
      if (queued * input.deltaY < 0) input.deltaY -= queued;
      // Follow precise trackpad input closely and ease larger wheel steps over
      // more frames. Lenis applies this damping using elapsed time.
      const distance = Math.abs(queued + input.deltaY);
      lenis.options.lerp = 0.105 + 0.12 / (1 + distance / 48);
      return true;
    },
  });

  lenisInstance = lenis;

  // ScrollTrigger already handles native touch, keyboard and scrollbar events.
  lenis.on("scroll", ({ isScrolling }) => {
    if (isScrolling === "smooth") ScrollTrigger.update();
  });

  // Bound catch-up after a long frame without limiting high-refresh displays.
  let elapsedMs = 0;
  const tickerCallback = (_time: number, deltaMs: number) => {
    elapsedMs += Math.min(deltaMs, 50);
    lenis.raf(elapsedMs);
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
          duration: Math.min(1.65, 0.44 + 0.34 * Math.sqrt(screens)),
          // Peak early, then reach the anchor with zero speed and acceleration.
          easing: (t) => t * t * (6 + t * (3 * t - 8)),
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
