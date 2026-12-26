// Run node scripts/build-previews.mjs after replacing a project screenshot.
import { createRequire } from "node:module";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next")] }));
const source = new URL("../public/projects/", import.meta.url);
const output = new URL("../public/previews/", import.meta.url);
const rgba = (image) => sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

await mkdir(output, { recursive: true });
for (const name of (await readdir(source)).sort()) {
  if (!name.endsWith(".png")) continue;
  const png = await readFile(new URL(name, source));
  const webp = await sharp(png).webp({ lossless: true, effort: 6 }).toBuffer();
  if (webp.length >= png.length) {
    console.info(name, "skipped because the PNG is smaller or equal in size");
    continue;
  }

  const original = await rgba(png);
  const preview = await rgba(webp);
  const { width, height } = original.info;
  if (
    preview.info.width !== width ||
    preview.info.height !== height ||
    !preview.data.equals(original.data)
  ) {
    throw new Error(`Decoded RGBA mismatch for ${name}`);
  }

  await writeFile(new URL(name.replace(/\.png$/, ".webp"), output), webp);
  console.info(name, `${width}×${height}`, png.length, "→", webp.length, "bytes");
}
