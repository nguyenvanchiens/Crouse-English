/**
 * The mounts seen from the front and from behind, for riding down and up the map: from art/farm-src/mounts-fb-2.webp
 * (five riding animals on magenta, one to a row: facing us, then going away), the reindeer going away from
 * mounts-fb-1.webp (the other has lost its antlers), into public/farm/mount-views.png at twice the map's resolution,
 * with the place of each sprite in src/components/farm/mount-view-sheet.ts.
 *
 *   node scripts/mount-view-sprites.mjs
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { blobs, outline, paste, quantize, save, sheet, shrink } from "./sprite-kit.mjs";

const OUT = "public/farm";
const KINDS = ["pony", "horse", "reindeer", "camel", "unicorn"];
const VIEWS = ["front", "back"];
/** how tall each mount is on the map, in map pixels, as from the side */
const TALL = { pony: 17, horse: 20, reindeer: 23, camel: 21, unicorn: 21 };
/** where each sprite comes from: the sheet, and its column there */
const FROM = (kind, view) => (kind === "reindeer" && view === "back" ? "art/farm-src/mounts-fb-1.webp" : "art/farm-src/mounts-fb-2.webp");

async function load(src) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const rgb = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  // only the flat magenta is background: the unicorn's mane has pink and purple in it, and they stay
  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = rgb(i);
    data[i * 4 + 3] = r > 220 && g < 60 && b > 200 ? 0 : 255;
    // the watermark in the bottom right corner: white letters washed over the magenta
    const x = i % w;
    const y = (i / w) | 0;
    if (x > w * 0.6 && y > h * 0.955 && r > 200 && b > 200 && g < 215) data[i * 4 + 3] = 0;
  }
  for (let pass = 0; pass < 2; pass++) {
    const clear = [];
    for (let i = 0; i < w * h; i++) {
      if (!data[i * 4 + 3]) continue;
      const [r, g, b] = rgb(i);
      if (!(r > 180 && b > 160 && g < 100)) continue;
      const x = i % w;
      if ((x > 0 && !data[(i - 1) * 4 + 3]) || (x < w - 1 && !data[(i + 1) * 4 + 3]) || (i >= w && !data[(i - w) * 4 + 3]) || (i < w * (h - 1) && !data[(i + w) * 4 + 3])) clear.push(i);
    }
    for (const i of clear) data[i * 4 + 3] = 0;
  }
  const img = { data, w, h };
  return { img, found: blobs(img, 10, 1500) };
}

const sheets = {};
for (const src of new Set(KINDS.flatMap((k) => VIEWS.map((v) => FROM(k, v))))) sheets[src] = await load(src);

const made = {};
for (const [r, kind] of KINDS.entries()) {
  made[kind] = {};
  for (const [c, view] of VIEWS.entries()) {
    const { img, found } = sheets[FROM(kind, view)];
    const cw = img.w / VIEWS.length;
    const ch = img.h / KINDS.length;
    const inCell = found.filter((b) => b.cx >= c * cw && b.cx < (c + 1) * cw && b.cy >= r * ch && b.cy < (r + 1) * ch);
    if (!inCell.length) throw new Error(`nothing in ${kind} ${view}`);
    // the animal, and what is near its size (a horn, an antler); not a watermark's letters
    const big = Math.max(...inCell.map((b) => b.n));
    const parts = inCell.filter((b) => b.n >= big * 0.15);
    const x0 = Math.min(...parts.map((b) => b.x0));
    const y0 = Math.min(...parts.map((b) => b.y0));
    const x1 = Math.max(...parts.map((b) => b.x1));
    const y1 = Math.max(...parts.map((b) => b.y1));
    const k = (TALL[kind] * 2) / (y1 - y0 + 1);
    const s = outline(quantize(await shrink(img, { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }, (x1 - x0 + 1) * k, (y1 - y0 + 1) * k), 32));
    const box = sheet(s.w + 2, s.h + 2);
    paste(box, s, 1, 1);
    made[kind][view] = box;
    console.log(kind, view, box.w, box.h);
  }
}

const rects = {};
let y = 0;
let wide = 0;
for (const kind of KINDS) {
  let x = 0;
  rects[kind] = {};
  let tall = 0;
  for (const view of VIEWS) {
    const s = made[kind][view];
    rects[kind][view] = [x, y, s.w, s.h];
    x += s.w + 2;
    tall = Math.max(tall, s.h);
  }
  wide = Math.max(wide, x);
  y += tall + 2;
}
const out = sheet(wide, y);
for (const kind of KINDS) for (const view of VIEWS) paste(out, made[kind][view], rects[kind][view][0], rects[kind][view][1]);
await save(out, `${OUT}/mount-views.png`);

writeFileSync(
  "src/components/farm/mount-view-sheet.ts",
  `/** made by scripts/mount-view-sprites.mjs: where each mount is on public/farm/mount-views.png ([x, y, w, h], twice\n * the map's resolution), seen from the front (riding down the map) and from behind (riding up it) */\nexport const MOUNT_VIEW_SHEET = ${JSON.stringify(rects)} as const;\n`,
);
console.log("done");
