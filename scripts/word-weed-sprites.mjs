/**
 * The word weeds' art, from art/farm-src/word-weeds-raw.webp (three weeds in a row on magenta, each with purple
 * buds and a paper note tied on) into public/farm/word-weeds.png, at twice the map's resolution like the garden's
 * other pieces, with the place of each in src/components/farm/word-weed-sheet.ts.
 *
 *   node scripts/word-weed-sprites.mjs
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { blobs, outline, paste, quantize, report, save, sheet, shrink } from "./sprite-kit.mjs";

const { data, info } = await sharp("art/farm-src/word-weeds-raw.webp").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
const rgb = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
// only the flat magenta is background: the buds are purple and must stay
for (let i = 0; i < w * h; i++) {
  const [r, g, b] = rgb(i);
  data[i * 4 + 3] = r > 235 && g < 40 && b > 220 ? 0 : 255;
}
// the magenta's soft edge, a couple of pixels in, only where it is still mostly magenta
for (let pass = 0; pass < 2; pass++) {
  const clear = [];
  for (let i = 0; i < w * h; i++) {
    if (!data[i * 4 + 3]) continue;
    const [r, g, b] = rgb(i);
    if (!(r > 200 && b > 180 && g < 70)) continue;
    const x = i % w;
    if ((x > 0 && !data[(i - 1) * 4 + 3]) || (x < w - 1 && !data[(i + 1) * 4 + 3]) || (i >= w && !data[(i - w) * 4 + 3]) || (i < w * (h - 1) && !data[(i + w) * 4 + 3])) clear.push(i);
  }
  for (const i of clear) data[i * 4 + 3] = 0;
}
const img = { data, w, h };
// the generator's mark in the bottom right corner is not a weed
const found = blobs(img, 24, 3000)
  .filter((b) => !(b.x0 > w * 0.85 && b.y0 > h * 0.8))
  .sort((a, b) => a.cx - b.cx);
report("word-weeds", [found]);
if (found.length !== 3) throw new Error(`expected three weeds, found ${found.length}`);
// one scale for all three, the first 40 pixels tall (20 on the map): a little above the garden's own weeds
const k = 40 / found[0].h;
const made = [];
for (const b of found) made.push(outline(quantize(await shrink(img, b, b.w * k, b.h * k), 40)));
const tall = Math.max(...made.map((m) => m.h));
const rects = [];
let x = 0;
for (const m of made) {
  rects.push([x, tall - m.h, m.w, m.h]);
  x += m.w + 2;
}
const out = sheet(x, tall);
made.forEach((m, i) => paste(out, m, rects[i][0], rects[i][1]));
await save(out, "public/farm/word-weeds.png");
writeFileSync(
  "src/components/farm/word-weed-sheet.ts",
  `/** made by scripts/word-weed-sprites.mjs: where each word weed is on public/farm/word-weeds.png ([x, y, w, h], twice the map's resolution) */\nexport const WORD_WEED_SHEET = ${JSON.stringify(rects)} as const;\n`,
);
console.log("done", rects);
