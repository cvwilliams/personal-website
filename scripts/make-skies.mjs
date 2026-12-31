// Rasterizes the drawn skies offered for the Skies theme's About field (src/assets/skies/*.svg) to WebP. The sources use blur filters, which are too
// costly to run live, so the site only ever loads the flat images. Run after editing a source:
//   docker compose run --rm dev node scripts/make-skies.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';

const dir = new URL('../src/assets/skies/', import.meta.url);
const [WIDTH, HEIGHT] = [1344, 756];

for (const file of readdirSync(dir).filter((f) => f.endsWith('.svg'))) {
  const name = file.slice(0, -4);
  // The root element's own preserveAspectRatio ("slice") crops the art to the output shape.
  const svg = readFileSync(new URL(file, dir), 'utf8').replace(/width="\d+" height="\d+" preserveAspectRatio/, `width="${WIDTH}" height="${HEIGHT}" preserveAspectRatio`);
  const webp = await sharp(new Resvg(svg).render().asPng()).webp({ quality: 70, effort: 6 }).toBuffer();
  writeFileSync(new URL(`${name}.webp`, dir), webp);
  console.log(`${name}.webp ${(webp.length / 1024).toFixed(0)} KB`);
}
