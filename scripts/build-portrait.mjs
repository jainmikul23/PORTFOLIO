// Run with node scripts/build-portrait.mjs when the reference portrait changes.
// Only independent point coordinates and diameters go to the portrait renderer.
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import {
  portraitGrid,
  outside,
  clipped,
  regular,
  displaced,
} from "../src/components/ui/portraitGrid.mjs";
import { createRequire } from "node:module";
import { readFile, writeFile } from "node:fs/promises";
const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next")] }));
const tones = await sharp("public/mikul-jain.jpg").greyscale().raw().toBuffer();
const outline = `M114 800 Q106 735 126 690 Q132 658 172 632 L261 578
  Q272 570 277 547 Q284 529 307 515 L307 504 Q295 472 306 450
  Q309 443 317 448 Q304 416 319 389 Q325 369 344 366 L336 362
  L351 362 L343 356 L359 361 L354 353 L370 357 Q389 337 423 348
  Q458 355 476 384 Q493 403 470 444 L463 470 L476 479 L475 489
  L465 492 Q457 520 445 513 Q443 542 424 562 Q450 569 485 594
  Q512 606 515 639 L552 740 L624 800 Z`;
const mask = await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><path d="${outline}"/></svg>`,
  ),
)
  .extractChannel("alpha")
  .raw()
  .toBuffer();

// Map each hero grain to a starting position inside the navigation monogram.
const paths = JSON.parse(await readFile("src/content/monogram.json", "utf8"));
const mark = await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="145" viewBox="0 0 60 34"><path d="${paths.join(" ")}"/></svg>`,
  ),
)
  .extractChannel("alpha")
  .raw()
  .toBuffer();
const origins = [];
for (let i = 0; i < mark.length; i++) {
  if (mark[i] > 127) origins.push(i);
}

const smooth = (a, b, value) => {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function particles(cutout) {
  const data = [],
    cells = [],
    sizes = [],
    shifted = [];
  let previousSize = 0;
  portraitGrid(cutout, (gridX, gridY, random, scale) => {
    let x = gridX,
      y = gridY;
    const u = cutout ? 0.49 + (x - 0.49) / 1.55 : x;
    const v = cutout ? 1 + (y - 1) / 1.55 : y;
    const i = Math.floor(v * 800) * 800 + Math.floor(u * 800);
    if (cutout && mask[i] < 128) {
      cells.push(outside);
      return;
    }
    const light = smooth(0.06, 0.98, tones[i] / 255);
    let size = 0.2 + 0.99 * (1 - light) ** 0.75;
    if (cutout) {
      const shirt = smooth(0.665, 0.785, v);
      const glasses = smooth(0.52, 0.56, v) * (1 - smooth(0.635, 0.69, v));
      const edge = smooth(
        0.555 + 0.039 * glasses - 0.028 * shirt,
        0.608 + 0.022 * glasses + 0.08 * shirt,
        u,
      );
      const hem = smooth(0.87, 1, v);
      const left = 1 - smooth(0.17, 0.25, u);
      const split = Math.max(edge, hem, left);
      const flight = split * random() ** 2.35;
      x += (0.065 + 0.45 * random()) * (1 - 2 * left) * flight;
      y += (random() - 0.5) * 0.48 * flight;
      size =
        (size + 0.09 * shirt + flight * (0.55 - 0.32 * shirt)) *
        (1 - smooth(0.92, 1, y)) *
        smooth(0, 0.06, x) *
        (1 - smooth(0.92, 1, x));
    }

    if (x < 0 || x >= 1 || y < 0 || y >= 1 || size < 0.18) {
      cells.push(clipped);
      return;
    }
    const px = Math.round(x * 4095),
      py = Math.round(y * 4095);
    const diameter = Math.min(255, Math.round(size * scale * 32768));
    const coords = [px >> 4, ((px & 15) << 4) | (py >> 8), py & 255];
    data.push(...coords, diameter);
    if (cutout) {
      const start = origins[Math.floor(random() * origins.length)];
      data.push(start & 255, start >> 8);
    }
    // Only irregular positions require literal coordinates. Keep sizes as
    // consecutive differences, so the small changes compress efficiently.
    if (px === Math.round(gridX * 4095) && py === Math.round(gridY * 4095)) {
      cells.push(regular);
    } else {
      cells.push(displaced);
      shifted.push(...coords);
    }
    sizes.push(diameter - previousSize);
    previousSize = diameter;
  });
  const header = Buffer.alloc(8);
  header.writeUInt32LE(sizes.length, 0);
  header.writeUInt32LE(cells.length, 4);
  const glyph = cutout ? mark.map((alpha) => Number(alpha > 127)) : Buffer.alloc(0);
  const packed = gzipSync(
    Buffer.concat([header, glyph, Buffer.from(cells), Buffer.from(sizes), Buffer.from(shifted)]),
    { level: 9 },
  );
  return { data: Buffer.from(data), packed };
}

const manifest = {};
for (const name of ["hero", "about"]) {
  const { data, packed } = particles(name === "hero");
  const hash = createHash("sha256").update(packed).digest("hex").slice(0, 12);
  const filename = name + "." + hash + ".pack";
  await writeFile("public/particles/" + name + ".bin", data);
  await writeFile("public/particles/" + filename, packed);
  manifest[name] = "/particles/" + filename;
  console.info(name, data.length, packed.length);
}
await writeFile("public/particles/manifest.json", JSON.stringify(manifest, null, 2) + "\n");
