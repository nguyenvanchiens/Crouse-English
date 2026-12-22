/**
 * The lands' art: from art/farm-src/forest-props-1.webp, beach-props-1.webp, hunt-camp-2.webp (eight things each on magenta, four to a
 * row) and wild-items-1.webp (the eight things found there) into public/farm/regions.png at twice the map's
 * resolution, with the finds also as 12-pixel icons at the map's own, and the place of each in
 * src/components/farm/region-sheet.ts.
 *
 *   node scripts/region-sprites.mjs
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { blobs, outline, paste, quantize, save, sheet, shrink } from "./sprite-kit.mjs";

/** each sheet's things, in its cells' order, and how big each is on the map (map pixels: tall, or wide) */
const SHEETS = [
  {
    src: "art/farm-src/forest-props-1.webp",
    things: [
      ["oak", { h: 62 }],
      ["log", { w: 34 }],
      ["bridge", { w: 58 }],
      ["fern", { h: 18 }],
      ["cabin", { w: 66 }],
      ["campfire", { w: 22 }],
      ["boulder", { w: 26 }],
      ["mushstump", { w: 22 }],
    ],
  },
  {
    src: "art/farm-src/beach-props-1.webp",
    things: [
      ["palm", { h: 46 }],
      ["palm2", { h: 44 }],
      ["umbrella", { w: 34 }],
      ["sandcastle", { w: 24 }],
      ["driftwood", { w: 32 }],
      ["barnacles", { w: 24 }],
      ["rowboat", { w: 38 }],
      ["crate", { w: 18 }],
    ],
  },
  {
    src: "art/farm-src/hunt-camp-2.webp",
    things: [
      ["tent", { w: 60 }],
      ["rack", { w: 36 }],
      ["anvil", { w: 24 }],
      ["dummy", { h: 30 }],
      ["armorstand", { h: 32 }],
      ["potionstall", { w: 30 }],
      ["banner", { h: 40 }],
      ["barrels", { w: 26 }],
    ],
  },
  {
    src: "art/farm-src/wild-items-1.webp",
    things: [
      ["mushroom", { h: 10 }],
      ["blackberry", { h: 9 }],
      ["pinecone", { h: 10 }],
      ["truffle", { h: 8 }],
      ["seashell", { h: 9 }],
      ["starfish", { h: 10 }],
      ["coral", { h: 11 }],
      ["pearl", { h: 9 }],
    ],
    icons: true,
  },
];
const ICON = 12;

async function load(src) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const rgb = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = rgb(i);
    data[i * 4 + 3] = r > 200 && g < 70 && b > 190 ? 0 : 255;
    // the watermark in the bottom right corner: white letters washed over the magenta
    const x = i % w;
    const y = (i / w) | 0;
    if (x > w * 0.8 && y > h * 0.86 && r > 190 && b > 190 && Math.abs(r - b) < 40 && g < r - 12) data[i * 4 + 3] = 0;
  }
  for (let pass = 0; pass < 2; pass++) {
    const clear = [];
    for (let i = 0; i < w * h; i++) {
      if (!data[i * 4 + 3]) continue;
      const [r, g, b] = rgb(i);
      if (!(r > 170 && b > 150 && g < 110)) continue;
      const x = i % w;
      if ((x > 0 && !data[(i - 1) * 4 + 3]) || (x < w - 1 && !data[(i + 1) * 4 + 3]) || (i >= w && !data[(i - w) * 4 + 3]) || (i < w * (h - 1) && !data[(i + w) * 4 + 3])) clear.push(i);
    }
    for (const i of clear) data[i * 4 + 3] = 0;
  }
  const img = { data, w, h };
  return { img, found: blobs(img, 10, 1500) };
}

const made = {};
const icons = {};
for (const s of SHEETS) {
  const { img, found } = await load(s.src);
  const cw = img.w / 4;
  const ch = img.h / 2;
  for (const [k, [name, size]] of s.things.entries()) {
    const c = k % 4;
    const r = Math.floor(k / 4);
    const inCell = found.filter((b) => b.cx >= c * cw && b.cx < (c + 1) * cw && b.cy >= r * ch && b.cy < (r + 1) * ch);
    if (!inCell.length) throw new Error(`nothing for ${name}`);
    const big = Math.max(...inCell.map((b) => b.n));
    const parts = inCell.filter((b) => b.n >= big * 0.08);
    const x0 = Math.min(...parts.map((b) => b.x0));
    const y0 = Math.min(...parts.map((b) => b.y0));
    const x1 = Math.max(...parts.map((b) => b.x1));
    const y1 = Math.max(...parts.map((b) => b.y1));
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    const k2 = size.h ? (size.h * 2) / bh : (size.w * 2) / bw;
    made[name] = outline(quantize(await shrink(img, { x0, y0, w: bw, h: bh }, bw * k2, bh * k2), 32));
    if (s.icons) {
      const ki = (ICON - 2) / Math.max(bw, bh);
      const small = outline(quantize(await shrink(img, { x0, y0, w: bw, h: bh }, bw * ki, bh * ki), 16));
      const box = sheet(ICON, ICON);
      paste(box, small, Math.floor((ICON - small.w) / 2), Math.floor((ICON - small.h) / 2));
      icons[name] = box;
    }
    console.log(name, made[name].w, made[name].h);
  }
}

// ---- one sheet: the things in a row as they come, wrapping at 400 pixels; the icons after them
const rects = {};
const iconRects = {};
let x = 0;
let y = 0;
let tall = 0;
const place = (s) => {
  if (x + s.w > 400) {
    x = 0;
    y += tall + 2;
    tall = 0;
  }
  const at = [x, y, s.w, s.h];
  x += s.w + 2;
  tall = Math.max(tall, s.h);
  return at;
};
for (const [name, s] of Object.entries(made)) rects[name] = place(s);
for (const [name, s] of Object.entries(icons)) iconRects[name] = place(s);
const out = sheet(400, y + tall);
for (const [name, s] of Object.entries(made)) paste(out, s, rects[name][0], rects[name][1]);
for (const [name, s] of Object.entries(icons)) paste(out, s, iconRects[name][0], iconRects[name][1]);
await save(out, "public/farm/regions.png");

writeFileSync(
  "src/components/farm/region-sheet.ts",
  `/** made by scripts/region-sprites.mjs: where each of the lands' things is on public/farm/regions.png ([x, y, w, h]):\n * the scenery and the finds as they lie, at twice the map's resolution, and the finds' 12-pixel icons at its own */\nexport const REGION_SHEET = ${JSON.stringify({ things: rects, icons: iconRects })} as const;\n`,
);
console.log("done");
