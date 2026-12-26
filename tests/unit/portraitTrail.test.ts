import { describe, expect, it } from "vitest";
import { createTrail, resolution } from "@/components/ui/portraitTrail";

const sweep = { fromX: 0.2, fromY: 0.5, x: 0.8, y: 0.5, pressed: false };
const center = 4 * ((resolution / 2) * resolution + resolution / 2);

describe("portrait dispersion", () => {
  it("lifts grains between fast pointer samples and leaves distant areas still", () => {
    const trail = createTrail();
    trail.update(1 / 60, sweep);
    expect(trail.pixels[center + 2]).toBeGreaterThan(0);
    expect(trail.pixels[center]).toBeGreaterThan(128);
    expect(Array.from(trail.pixels.slice(0, 4))).toEqual([128, 128, 0, 0]);
  });

  it.each([60, 120, 144])("eases into motion and fully recovers at %i Hz", (hz) => {
    const trail = createTrail();
    const lift = () => trail.pixels[center + 2]!;
    trail.update(1 / hz, sweep);
    const first = lift();
    for (let i = 1; i < Math.round(hz * 0.08); i++) trail.update(1 / hz);
    expect(lift()).toBeGreaterThan(first);
    expect(lift()).toBeLessThan(200);
    for (let i = 0; i < hz; i++) trail.update(1 / hz);
    expect(lift()).toBe(0);
    expect(trail.pixels[center]).toBe(128);
  });
});
