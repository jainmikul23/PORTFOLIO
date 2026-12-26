// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { loadPortrait, portraitFiles } from "@/components/ui/portraitData";

afterEach(() => {
  vi.unstubAllGlobals();
});

it.each(["hero", "about"] as const)(
  "restores the original %s GPU buffer byte for byte",
  async (name) => {
    const raw = readFileSync(`public/particles/${name}.bin`);
    const packed = readFileSync(`public${portraitFiles[name]}`);
    const fetchPack = vi.fn(async () => new Response(packed));
    vi.stubGlobal("fetch", fetchPack);
    const result = await loadPortrait(name, new AbortController().signal);
    expect(fetchPack).toHaveBeenCalledExactlyOnceWith(portraitFiles[name], expect.anything());
    expect(packed.length).toBeLessThan(raw.length / 2);
    expect(raw.equals(result)).toBe(true);
  },
);

it("uses the raw point data if a pack is unavailable", async () => {
  const fetchPack = vi
    .fn()
    .mockResolvedValueOnce(new Response("bad gzip"))
    .mockResolvedValueOnce(new Response("raw"));
  vi.stubGlobal("fetch", fetchPack);
  const result = await loadPortrait("hero", new AbortController().signal);
  expect(fetchPack).toHaveBeenLastCalledWith("/particles/hero.bin?v=2", expect.anything());
  expect(new TextDecoder().decode(result)).toBe("raw");
});
