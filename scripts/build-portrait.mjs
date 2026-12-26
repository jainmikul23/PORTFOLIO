// Run with node scripts/build-portrait.mjs when the reference portrait changes.
// Only independent point coordinates and diameters go to the portrait renderer.
import { createRequire } from "node:module";
import { writeFile } from "node:fs/promises";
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

const smooth = (a, b, value) => {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function particles(cutout) {
  let seed = 41;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const data = [];
  const pitch = 1 / (cutout ? 252 : 248);
  // Rotate and jitter the staggered rows to avoid bands at screen pixel boundaries.
  const cos = Math.cos(0.32),
    sin = Math.sin(0.32);
  for (let row = 0; row * pitch * 0.866 < 1.42; row++) {
    for (let col = 0; col * pitch < 1.42; col++) {
      const a = (col + (row % 2) * 0.5 + random() * 0.54) * pitch - 0.71;
      const b = (row + random() * 0.54) * pitch * 0.866 - 0.71;
      let x = 0.5 + cos * a - sin * b;
      let y = 0.5 + sin * a + cos * b;
      if (x < 0 || x >= 1 || y < 0 || y >= 1) continue;
      const u = cutout ? 0.49 + (x - 0.49) / 1.55 : x;
      const v = cutout ? 1 + (y - 1) / 1.55 : y;
      const i = Math.floor(v * 800) * 800 + Math.floor(u * 800);
      if (cutout && mask[i] < 128) continue;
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
      if (x < 0 || x >= 1 || y < 0 || y >= 1 || size < 0.18) continue;
      // Two 12-bit coordinates and an 8-bit diameter per particle.
      const px = Math.round(x * 4095),
        py = Math.round(y * 4095);
      data.push(
        px >> 4,
        ((px & 15) << 4) | (py >> 8),
        py & 255,
        Math.min(255, Math.round(size * pitch * 32768)),
      );
    }
  }
  return Buffer.from(data);
}

for (const name of ["hero", "about"]) {
  const points = particles(name === "hero");
  await writeFile(`public/particles/${name}.bin`, points);
  console.info(name, points.length / 4, "particles");
}
