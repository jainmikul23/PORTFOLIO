import { prefersReducedMotion } from "@/lib/animations/config";

const patterns = {
  selection: 8,
  light: 10,
  medium: 14,
  impact: 18,
  heavy: 22,
  strong: 24,
  success: [10, 42, 18],
  error: [22, 46, 22],
};

export type HapticStyle = keyof typeof patterns;
let lastTap = -Infinity;

function trigger(style: HapticStyle = "selection") {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.vibrate !== "function" ||
    prefersReducedMotion()
  )
    return;
  const now = performance.now();
  if (now - lastTap < 65 && style !== "success" && style !== "error") return;
  lastTap = now;
  try {
    navigator.vibrate(patterns[style]);
  } catch {
    // Some embedded browsers expose the API but disallow vibration.
  }
}

function initGlobalListeners() {
  // Wait for activation so a scroll gesture on a link never buzzes.
  const activate = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const control = event.target.closest(
      'button, a[href], [role="button"], [data-haptic], input[type="submit"], [role="tab"]',
    );
    if (!control || control.matches(':disabled, [aria-disabled="true"], [data-haptic="off"]'))
      return;
    const style = control.getAttribute("data-haptic");
    trigger(style && Object.hasOwn(patterns, style) ? (style as HapticStyle) : "selection");
  };
  document.addEventListener("click", activate);
  return () => document.removeEventListener("click", activate);
}

export const haptic = {
  trigger,
  initGlobalListeners,
  selection: () => trigger("selection"),
  light: () => trigger("light"),
  medium: () => trigger("medium"),
  strong: () => trigger("strong"),
  impact: () => trigger("impact"),
  heavy: () => trigger("heavy"),
  cardReveal: () => trigger("impact"),
  success: () => trigger("success"),
  error: () => trigger("error"),
};
