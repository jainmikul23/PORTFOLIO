import assets from "../../../public/particles/manifest.json";
import { portraitGrid, outside, clipped, displaced } from "./portraitGrid.mjs";

export type Portrait = keyof typeof assets;
export const portraitFiles = assets;

// Pack layout after gzip: two counts, optional 256×145 monogram mask, cell
// classifications, diameter deltas, then literal coordinates for moved points.
function decode(bytes: ArrayBuffer, hero: boolean) {
  const header = new DataView(bytes);
  const count = header.getUint32(0, true);
  const cells = header.getUint32(4, true);
  const source = new Uint8Array(bytes);
  const starts: number[] = [];
  let cell = 8;
  if (hero) {
    for (let i = 0; i < 256 * 145; i++) {
      if (source[cell++]) starts.push(i);
    }
  }
  let size = cell + cells;
  let shifted = size + count;
  if (count > cells || shifted > source.length) throw new Error("Invalid point data");
  const points = new Uint8Array(count * (hero ? 6 : 4));
  let index = 0,
    diameter = 0;
  portraitGrid(hero, (x, y, random) => {
    const kind = source[cell++];
    if (kind === outside) return;
    // Advance past the generator's three scatter samples, even on clipped edges.
    if (hero) {
      random();
      random();
      random();
    }
    if (kind === clipped) return;
    if (kind === displaced) {
      points[index++] = source[shifted++]!;
      points[index++] = source[shifted++]!;
      points[index++] = source[shifted++]!;
    } else {
      const px = Math.round(x * 4095),
        py = Math.round(y * 4095);
      points[index++] = px >> 4;
      points[index++] = ((px & 15) << 4) | (py >> 8);
      points[index++] = py & 255;
    }
    diameter = (diameter + source[size++]!) & 255;
    points[index++] = diameter;
    if (hero) {
      const origin = starts[Math.floor(random() * starts.length)]!;
      points[index++] = origin & 255;
      points[index++] = origin >> 8;
    }
  });
  if (index !== points.length || shifted !== source.length || size !== cell + count) {
    throw new Error("Incomplete point data");
  }
  return points;
}

export async function loadPortrait(name: Portrait, signal: AbortSignal) {
  if (typeof DecompressionStream !== "undefined") {
    try {
      const res = await fetch(portraitFiles[name], { signal });
      if (res.ok && res.body) {
        const stream = res.body.pipeThrough(new DecompressionStream("gzip"));
        return decode(await new Response(stream).arrayBuffer(), name === "hero");
      }
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }
  // Preserve every point on older browsers and on failed or stale CDN responses.
  const response = await fetch(`/particles/${name}.bin?v=2`, { signal });
  if (!response.ok) throw new Error("Failed to load portrait particles");
  return new Uint8Array(await response.arrayBuffer());
}
