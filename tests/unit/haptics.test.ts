import { describe, it, expect, vi, afterEach } from "vitest";
import { haptic } from "@/lib/haptics";

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("Interaction feedback", () => {
  it("only vibrates once a control activates, and distinguishes success from a tap", () => {
    const vibrate = vi.fn();
    vi.stubGlobal("navigator", { vibrate });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const dispose = haptic.initGlobalListeners();
    const button = document.createElement("button");
    button.dataset.haptic = "impact";
    document.body.appendChild(button);
    button.dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(vibrate).not.toHaveBeenCalled();
    button.click();
    expect(vibrate).toHaveBeenCalledWith(18);
    haptic.success();
    expect(vibrate).toHaveBeenLastCalledWith([10, 42, 18]);
    dispose();
  });

  it("respects reduced motion and missing vibration support", () => {
    const vibrate = vi.fn();
    vi.stubGlobal("navigator", { vibrate });
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    haptic.success();
    expect(vibrate).not.toHaveBeenCalled();
    vi.stubGlobal("navigator", {});
    expect(() => haptic.error()).not.toThrow();
  });
});
