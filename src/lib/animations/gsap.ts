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

// The trigger stays in normal flow. Only its contents move, so measuring a
// scene mid-scroll doesn't change its start or end. Clamp short pages at the footer.
export function entryRange(trigger: Element, end = 70): ScrollTrigger.Vars {
  return {
    trigger,
    start: "clamp(top bottom)",
    end: `clamp(top ${end}%)`,
    scrub: 0.16,
  };
}

export { gsap, ScrollTrigger };
