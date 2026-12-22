/**
 * The flying mounts' art: from art/farm-src/flyers-side-1.webp (an eagle, a pegasus and a dragon on magenta, one to a
 * row, side on facing right, wings up, level and down) and flyers-fb-1.webp (the same from the front, wings up and
 * down, then from behind, wings up and down) into public/farm/flyers.png at twice the map's resolution, with the
 * place of each sprite in src/components/farm/flyer-sheet.ts.
 *
 *   node scripts/flyer-sprites.mjs
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { blobs, outline, paste, quantize, save, sheet, shrink } from "./sprite-kit.mjs";

const OUT = "public/farm";
const KINDS = ["eagle", "pegasus", "dragon"];
/** how wide each one is on the map, in map pixels, side on and from the front or behind (wings out) */
const WIDE = { eagle: 34, pegasus: 37, dragon: 37 };
const SPAN = { eagle: 37, pegasus: 37, dragon: 36 };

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
    if (x > w * 0.7 && y > h * 0.86 && r > 190 && b > 190 && Math.abs(r - b) < 40 && g < r - 12) data[i * 4 + 3] = 0;
    // and where it lies over a green wing, the white taken back out: a wing's green has little blue in it
    else if (x > w * 0.7 && y > h * 0.86 && g > r && b > 95) {
      const a = Math.min(0.75, (b - 45) / 210);
      for (let c = 0; c < 3; c++) data[i * 4 + c] = Math.max(0, Math.min(255, Math.round((data[i * 4 + c] - a * 255) / (1 - a))));
    }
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
  return { img, found: blobs(img, 8, 1200) };
}

/** the sprite in each cell of a row: the biggest blob there and what is near its size */
function cellsOf({ img, found }, cols, rows, r) {
  const cw = img.w / cols;
  const ch = img.h / rows;
  return Array.from({ length: cols }, (_, c) => {
    const inCell = found.filter((b) => b.cx >= c * cw && b.cx < (c + 1) * cw && b.cy >= r * ch && b.cy < (r + 1) * ch);
    if (!inCell.length) throw new Error(`nothing in cell ${r},${c}`);
    const big = Math.max(...inCell.map((b) => b.n));
    const parts = inCell.filter((b) => b.n >= big * 0.12);
    const x0 = Math.min(...parts.map((b) => b.x0));
    const y0 = Math.min(...parts.map((b) => b.y0));
    const x1 = Math.max(...parts.map((b) => b.x1));
    const y1 = Math.max(...parts.map((b) => b.y1));
    return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1, lx: x0 - c * cw, ly: y0 - r * ch };
  });
}

/**
 * where a frame's head is, which stays put as the wings beat: side on (facing right) the top of what is in its
 * front fifth and its foremost column; from the front or behind, the top and the middle of what is in its middle
 * fifth (the wings are out to the sides)
 */
function headOf(s, sideOn) {
  const on = (x, y) => s.data[(y * s.w + x) * 4 + 3] > 0;
  let x0 = s.w;
  let x1 = 0;
  for (let y = 0; y < s.h; y++)
    for (let x = 0; x < s.w; x++)
      if (on(x, y)) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
      }
  const [a, b] = sideOn ? [x1 - Math.round((x1 - x0) * 0.2), x1] : [Math.round(s.w * 0.4), Math.round(s.w * 0.6)];
  for (let y = 0; y < s.h; y++) for (let x = a; x <= b; x++) if (on(x, y)) return { x: sideOn ? x1 : (x0 + x1) / 2, y };
  return { x: sideOn ? x1 : s.w / 2, y: 0 };
}

/** frames of one way, sharing one box, lined up by the head, so the body holds still as the wings beat */
async function framesOf(img, cells, wide, sideOn) {
  const k = (wide * 2) / Math.max(...cells.map((b) => b.w));
  const sprites = [];
  for (const b of cells) sprites.push(outline(quantize(await shrink(img, { x0: b.x0, y0: b.y0, w: b.w, h: b.h }, b.w * k, b.h * k), 32)));
  const heads = sprites.map((s) => headOf(s, sideOn));
  const hx = Math.max(...heads.map((h) => h.x));
  const hy = Math.max(...heads.map((h) => h.y));
  const at = sprites.map((s, i) => ({ x: Math.round(hx - heads[i].x) + 1, y: Math.round(hy - heads[i].y) + 1 }));
  const W = Math.max(...sprites.map((s, i) => at[i].x + s.w)) + 1;
  const H = Math.max(...sprites.map((s, i) => at[i].y + s.h)) + 1;
  return sprites.map((s, i) => {
    const box = sheet(W, H);
    paste(box, s, at[i].x, at[i].y);
    return box;
  });
}

const side = await load("art/farm-src/flyers-side-1.webp");
const fb = await load("art/farm-src/flyers-fb-1.webp");
const made = {};
for (const [r, kind] of KINDS.entries()) {
  const s = cellsOf(side, 3, KINDS.length, r);
  const f = cellsOf(fb, 4, KINDS.length, r);
  made[kind] = {
    side: await framesOf(side.img, s, WIDE[kind], true),
    front: await framesOf(fb.img, f.slice(0, 2), SPAN[kind], false),
    back: await framesOf(fb.img, f.slice(2, 4), SPAN[kind], false),
  };
  console.log(kind, made[kind].side[0].w, made[kind].side[0].h, made[kind].front[0].w, made[kind].front[0].h, made[kind].back[0].w, made[kind].back[0].h);
}

// ---- one sheet: a row each, side on, then from the front, then from behind
const rects = {};
let y = 0;
let wide = 0;
for (const kind of KINDS) {
  let x = 0;
  let tall = 0;
  rects[kind] = {};
  for (const way of ["side", "front", "back"]) {
    rects[kind][way] = made[kind][way].map((s) => {
      const at = [x, y, s.w, s.h];
      x += s.w + 2;
      tall = Math.max(tall, s.h);
      return at;
    });
  }
  wide = Math.max(wide, x);
  y += tall + 2;
}
const out = sheet(wide, y);
for (const kind of KINDS) for (const way of ["side", "front", "back"]) made[kind][way].forEach((s, i) => paste(out, s, rects[kind][way][i][0], rects[kind][way][i][1]));
await save(out, `${OUT}/flyers.png`);

writeFileSync(
  "src/components/farm/flyer-sheet.ts",
  `/** made by scripts/flyer-sprites.mjs: where each flying mount is on public/farm/flyers.png ([x, y, w, h], twice the\n * map's resolution): side on facing right (wings up, level, down), from the front and from behind (wings up, down) */\nexport const FLYER_SHEET = ${JSON.stringify(rects)} as const;\n`,
);
console.log("done");
