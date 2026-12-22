/**
 * The mounts' art, from art/farm-src/mounts-raw-1.webp (five riding animals on magenta, one to a row: four steps of
 * a walk, then standing, all facing right) into public/farm/mounts.png, at twice the map's resolution like the pets,
 * with the place of each sprite in src/components/farm/mount-sheet.ts.
 *
 *   node scripts/mount-sprites.mjs
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { blobs, outline, paste, quantize, report, save, sheet, shrink } from "./sprite-kit.mjs";

const SRC = "art/farm-src/mounts-raw-1.webp";
const OUT = "public/farm";
const KINDS = ["pony", "horse", "reindeer", "camel", "unicorn"];
/** how tall each mount's walk is on the map, in map pixels (the farmer is about 20) */
const TALL = { pony: 17, horse: 20, reindeer: 23, camel: 21, unicorn: 21 };

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
const rgb = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
// only the flat magenta is background: the unicorn's mane has pink and purple in it, and they stay
for (let i = 0; i < w * h; i++) {
  const [r, g, b] = rgb(i);
  data[i * 4 + 3] = r > 220 && g < 60 && b > 200 ? 0 : 255;
}
// the magenta's soft edge, a couple of pixels in, only where it is still mostly magenta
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

const COLS = 5;
const ROWS = KINDS.length;
const cw = w / COLS;
const ch = h / ROWS;
const found = blobs(img, 14, 2500);
const cells = KINDS.map((_, r) =>
  Array.from({ length: COLS }, (_, c) => {
    const inCell = found.filter((b) => b.cx >= c * cw && b.cx < (c + 1) * cw && b.cy >= r * ch && b.cy < (r + 1) * ch);
    if (!inCell.length) throw new Error(`nothing in cell ${r},${c}`);
    const x0 = Math.min(...inCell.map((b) => b.x0));
    const y0 = Math.min(...inCell.map((b) => b.y0));
    const x1 = Math.max(...inCell.map((b) => b.x1));
    const y1 = Math.max(...inCell.map((b) => b.y1));
    return { x0, y0, x1, y1, lx: x0 - c * cw, ly: y0 - r * ch, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }),
);
report("mounts", cells);

const made = {};
for (const [r, kind] of KINDS.entries()) {
  const row = cells[r];
  // the four steps and the stand share one box, each where it stood in its cell, so the mount does not jitter
  const lx = Math.min(...row.map((b) => b.lx));
  const ly = Math.min(...row.map((b) => b.ly));
  const rx = Math.max(...row.map((b) => b.lx + b.w));
  const by = Math.max(...row.map((b) => b.ly + b.h));
  const k = (TALL[kind] * 2) / (by - ly);
  const W = Math.round((rx - lx) * k) + 2;
  const H = Math.round((by - ly) * k) + 2;
  const frames = [];
  for (const b of row) {
    const s = outline(quantize(await shrink(img, { x0: b.x0, y0: b.y0, w: b.w, h: b.h }, b.w * k, b.h * k), 32));
    const box = sheet(W, H);
    paste(box, s, Math.round((b.lx - lx) * k), H - 1 - s.h + Math.round((b.ly + b.h - by) * k) + 1);
    frames.push(box);
  }
  made[kind] = frames;
}

// ---- one sheet: a row each, the four steps then the stand
const rects = {};
let y = 0;
let wide = 0;
for (const kind of KINDS) {
  const frames = made[kind];
  let x = 0;
  const at = frames.map((s) => {
    const r = [x, y, s.w, s.h];
    x += s.w + 2;
    return r;
  });
  rects[kind] = { walk: at.slice(0, 4), stand: at[4] };
  wide = Math.max(wide, x);
  y += frames[0].h + 2;
}
const out = sheet(wide, y);
for (const kind of KINDS) made[kind].forEach((s, k) => paste(out, s, (k < 4 ? rects[kind].walk[k] : rects[kind].stand)[0], (k < 4 ? rects[kind].walk[k] : rects[kind].stand)[1]));
await save(out, `${OUT}/mounts.png`);

writeFileSync(
  "src/components/farm/mount-sheet.ts",
  `/** made by scripts/mount-sprites.mjs: where each mount's sprites are on public/farm/mounts.png ([x, y, w, h], twice\n * the map's resolution, facing right): its walk's four steps and its stand, all of one size */\nexport const MOUNT_SHEET = ${JSON.stringify(rects)} as const;\n`,
);
console.log("done", JSON.stringify(rects));
