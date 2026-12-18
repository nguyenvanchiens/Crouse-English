/**
 * Turns the farm's source art (art/farm-src, large AI-made pictures) into the small pixel sprites the game
 * draws (public/farm), and writes their sizes to src/components/farm/farm-sheets.ts.
 *
 *   node scripts/farm-sprites.mjs          make everything
 *   node scripts/farm-sprites.mjs --dry    only print what was found in each picture
 *
 * Each picture: the faint pink fringe left by background removal is dropped. A picture drawn on a clear pixel
 * grid (the generator's "pixels" are ~8 real pixels each) is first read back at that grid, one colour per
 * cell, which gives the art's true pixels with nothing smeared. Every sprite is found as a blob of opaque
 * pixels, blobs are put in rows and columns, each is sized by one factor per sheet (kept exactly when the true
 * pixels already fit), its colours reduced, and its edge made a crisp dark outline.
 *
 * The sprites are made at twice the map's resolution: the game draws each sprite pixel as half a map pixel,
 * on whole screen pixels, so the characters keep their faces.
 */
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";

const SRC = "art/farm-src";
const OUT = "public/farm";
const INK = [0x1f, 0x1b, 0x2e];
const dry = process.argv.includes("--dry");

/** a picture as raw RGBA, with the fringe and the faint pixels made clear */
async function load(name) {
  const { data, info } = await sharp(`${SRC}/${name}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    const pink = r > 120 && b > 120 && g < Math.min(r, b) - 50;
    if (data[i * 4 + 3] < 128 || pink) data[i * 4 + 3] = 0;
    else data[i * 4 + 3] = 255;
  }
  return { data, w, h };
}

/** the blobs of opaque pixels, merged when closer than `gap`, biggest first; specks dropped */
function blobs(img, gap = 12, minArea = 400) {
  const { data, w, h } = img;
  const seen = new Uint8Array(w * h);
  const boxes = [];
  const stack = new Int32Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (seen[start] || data[start * 4 + 3] === 0) continue;
    let top = 0, n = 0;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    stack[top++] = start;
    seen[start] = 1;
    while (top) {
      const p = stack[--top];
      const x = p % w, y = (p / w) | 0;
      n++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= w * h || seen[q] || data[q * 4 + 3] === 0) continue;
        if ((q === p - 1 && x === 0) || (q === p + 1 && x === w - 1)) continue;
        seen[q] = 1;
        stack[top++] = q;
      }
    }
    boxes.push({ x0, y0, x1, y1, n });
  }
  // merge boxes that touch once grown by the gap (a sprite's loose bits: crumbs, sparkles, a weathervane)
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < boxes.length && !merged; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i], b = boxes[j];
        if (a.x0 - gap <= b.x1 && b.x0 - gap <= a.x1 && a.y0 - gap <= b.y1 && b.y0 - gap <= a.y1) {
          boxes[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), n: a.n + b.n };
          boxes.splice(j, 1);
          merged = true;
          break;
        }
      }
    }
  }
  return boxes.filter((b) => b.n >= minArea).map((b) => ({ ...b, w: b.x1 - b.x0 + 1, h: b.y1 - b.y0 + 1, cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2 }));
}

/** blobs in rows (top to bottom), each row left to right */
function grid(boxes) {
  const sorted = [...boxes].sort((a, b) => a.cy - b.cy);
  const medH = sorted.map((b) => b.h).sort((a, b) => a - b)[sorted.length >> 1];
  const rows = [];
  for (const b of sorted) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(b.cy - row[0].cy) < medH * 0.5) row.push(b);
    else rows.push([b]);
  }
  return rows.map((r) => r.sort((a, b) => a.cx - b.cx));
}

/** a part of a picture as its own small RGBA picture, shrunk to w×h, with hard edges */
async function shrink(img, box, w, h) {
  const { data } = await sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } })
    .extract({ left: box.x0, top: box.y0, width: box.w, height: box.h })
    .resize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { kernel: "lanczos3", fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) data[i + 3] = data[i + 3] < 110 ? 0 : 255;
  return { data, w: Math.max(1, Math.round(w)), h: Math.max(1, Math.round(h)) };
}

/** a blank sheet and a way to paste sprites onto it */
function sheet(w, h) {
  return { data: Buffer.alloc(w * h * 4), w, h };
}
function paste(dst, src, x, y) {
  for (let sy = 0; sy < src.h; sy++) {
    for (let sx = 0; sx < src.w; sx++) {
      const dx = x + sx, dy = y + sy;
      if (dx < 0 || dy < 0 || dx >= dst.w || dy >= dst.h) continue;
      const s = (sy * src.w + sx) * 4;
      if (src.data[s + 3] === 0) continue;
      src.data.copy(dst.data, (dy * dst.w + dx) * 4, s, s + 4);
    }
  }
}

/** the edge of every shape redrawn as a 1px dark outline, unless the edge pixel is already dark */
function outline(img) {
  const { data, w, h } = img;
  const clear = (x, y) => x < 0 || y < 0 || x >= w || y >= h || data[(y * w + x) * 4 + 3] === 0;
  const edge = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (clear(x, y)) continue;
      if (clear(x - 1, y) || clear(x + 1, y) || clear(x, y - 1) || clear(x, y + 1)) edge.push((y * w + x) * 4);
    }
  }
  for (const i of edge) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum > 70) {
      data[i] = INK[0];
      data[i + 1] = INK[1];
      data[i + 2] = INK[2];
    }
  }
  return img;
}

/**
 * Fewer colours, so each surface reads as flat pixel-art tones: k-means over the opaque pixels (weighted by
 * how the eye sees red, green and blue), each pixel then given its nearest tone. Done here rather than by the
 * PNG encoder, whose palette step sometimes quietly keeps every colour.
 */
function quantize(img, k) {
  const { data } = img;
  const W = [0.3, 0.59, 0.11];
  const px = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]) px.push(i);
  if (!px.length) return img;
  const dist = (i, c) => W[0] * (data[i] - c[0]) ** 2 + W[1] * (data[i + 1] - c[1]) ** 2 + W[2] * (data[i + 2] - c[2]) ** 2;
  // start from colours spread over the picture: the farthest-first pick
  const centres = [[data[px[0]], data[px[0] + 1], data[px[0] + 2]]];
  const near = new Float64Array(px.length).fill(Infinity);
  while (centres.length < k) {
    const c = centres[centres.length - 1];
    let best = 0;
    for (let j = 0; j < px.length; j++) {
      near[j] = Math.min(near[j], dist(px[j], c));
      if (near[j] > near[best]) best = j;
    }
    if (near[best] === 0) break;
    centres.push([data[px[best]], data[px[best] + 1], data[px[best] + 2]]);
  }
  const owner = new Int32Array(px.length);
  for (let round = 0; round < 12; round++) {
    const sum = centres.map(() => [0, 0, 0, 0]);
    for (let j = 0; j < px.length; j++) {
      let best = 0, bd = Infinity;
      for (let c = 0; c < centres.length; c++) {
        const d = dist(px[j], centres[c]);
        if (d < bd) { bd = d; best = c; }
      }
      owner[j] = best;
      const t = sum[best];
      t[0] += data[px[j]]; t[1] += data[px[j] + 1]; t[2] += data[px[j] + 2]; t[3]++;
    }
    sum.forEach((t, c) => { if (t[3]) centres[c] = [t[0] / t[3], t[1] / t[3], t[2] / t[3]]; });
  }
  for (let j = 0; j < px.length; j++) {
    const c = centres[owner[j]];
    data[px[j]] = Math.round(c[0]);
    data[px[j] + 1] = Math.round(c[1]);
    data[px[j] + 2] = Math.round(c[2]);
  }
  return img;
}

/** the colours reduced, then the outline */
async function finish(img, colours) {
  return outline(quantize(img, colours));
}

async function save(img, name) {
  await sharp(img.data, { raw: { width: img.w, height: img.h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`${OUT}/${name}.png`);
}

const report = (name, rows) => console.log(name, rows.map((r) => r.map((b) => `${b.w}x${b.h}`).join(" ")).join(" | "));

/** the grid a picture was drawn on, if it has a clear one: the period across and down, and where it starts */
function gridOf(img) {
  const { data, w, h } = img;
  const prof = (horiz) => {
    const g = new Float64Array(horiz ? w : h);
    for (let y = 1; y < h; y++)
      for (let x = 1; x < w; x++) {
        const i = (y * w + x) * 4, j = horiz ? i - 4 : i - w * 4;
        g[horiz ? x : y] += Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2]) + Math.abs(data[i + 3] - data[j + 3]);
      }
    return g;
  };
  const best = (g) => {
    let b = { s: -1, p: 0, ph: 0 };
    for (let p = 4; p <= 14; p += 0.02)
      for (let ph = 0; ph < p; ph += 0.25) {
        let sum = 0, n = 0;
        for (let k = ph; k < g.length; k += p) { sum += g[Math.round(k)] ?? 0; n++; }
        if (sum / n > b.s) b = { s: sum / n, p, ph };
      }
    const mean = g.reduce((a, v) => a + v, 0) / g.length;
    return { p: b.p, ph: b.ph, contrast: b.s / mean };
  };
  const x = best(prof(true)), y = best(prof(false));
  // the edges of the art's pixels line up strongly on a real grid; elsewhere it is mush
  return x.contrast >= 1.6 && y.contrast >= 1.6 ? { x, y } : null;
}

/** a picture read back at its grid: the most common colour in the middle of each cell */
function atGrid(img, g) {
  const { data, w, h } = img;
  const cols = Math.floor((w - g.x.ph) / g.x.p), rows = Math.floor((h - g.y.ph) / g.y.p);
  const out = Buffer.alloc(cols * rows * 4);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x0 = Math.round(g.x.ph + (c + 0.25) * g.x.p), x1 = Math.round(g.x.ph + (c + 0.75) * g.x.p);
      const y0 = Math.round(g.y.ph + (r + 0.25) * g.y.p), y1 = Math.round(g.y.ph + (r + 0.75) * g.y.p);
      const seen = new Map();
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const i = (Math.min(h - 1, y) * w + Math.min(w - 1, x)) * 4;
          const key = data[i + 3] ? `${data[i] >> 3},${data[i + 1] >> 3},${data[i + 2] >> 3}` : "clear";
          const e = seen.get(key) ?? { n: 0, i };
          e.n++;
          seen.set(key, e);
        }
      const [key, e] = [...seen].sort((a, b) => b[1].n - a[1].n)[0];
      if (key !== "clear") data.copy(out, (r * cols + c) * 4, e.i, e.i + 4);
    }
  return { data: out, w: cols, h: rows };
}

/** a picture ready to cut: at its own grid when it has one; `unit` is how many source pixels one pixel stands for */
async function prepare(name) {
  const img = await load(name);
  const g = gridOf(img);
  if (!g) return { img, unit: 1 };
  console.log(`  ${name}: drawn on a ${g.x.p.toFixed(2)}×${g.y.p.toFixed(2)} grid, read back at it`);
  return { img: atGrid(img, g), unit: (g.x.p + g.y.p) / 2 };
}
const blobsOf = (p, gap, minArea) => blobs(p.img, Math.max(1, Math.round(gap / p.unit)), Math.max(4, Math.round(minArea / p.unit ** 2)));

/** a sprite at a size, kept exactly as it is when that is (within a pixel) its own size */
async function sized(img, b, w, h) {
  if (Math.abs(w - b.w) <= 1 && Math.abs(h - b.h) <= 1) return shrink(img, b, b.w, b.h);
  return shrink(img, b, w, h);
}

/* ---- the sheets (sizes in sprite pixels: two to a map pixel) */

const sizes = {};

/** the farmer: 4 facings (down, up, left, right) × idle + 4 walking frames, feet on one line */
async function farmer() {
  const p = await prepare("farmer");
  const rows = grid(blobsOf(p, 6, 400));
  report("farmer", rows);
  if (dry) return;
  // its true pixels: about 40 tall, so 20 map pixels
  const f = p.unit === 1 ? 40 / rows[0][0].h : 1;
  const all = rows.flatMap((r) => r.slice(0, 5));
  const cw = Math.max(...all.map((b) => Math.round(b.w * f))) + 2;
  const ch = Math.max(...all.map((b) => Math.round(b.h * f))) + 1;
  const out = sheet(cw * 5, ch * 4);
  for (const [r, row] of rows.entries()) {
    for (const [c, b] of row.slice(0, 5).entries()) {
      const s = await sized(p.img, b, b.w * f, b.h * f);
      paste(out, s, c * cw + Math.round((cw - s.w) / 2), r * ch + ch - 1 - s.h);
    }
  }
  await save(await finish(out, 32), "farmer");
  sizes.farmer = { cw, ch };
}

/** crops: 8 crops × seed, sprout, young, ripe, in plot cells; and the ripe crop again as a small map-size icon */
async function crops() {
  const p = await prepare("crops");
  const rows = grid(blobsOf(p, 1, 150));
  report("crops", rows);
  if (dry) return;
  const ripeH = Math.max(...rows.map((r) => r[3].h));
  const f = 30 / ripeH;
  const cw = 32, ch = 32;
  const out = sheet(cw * 4, ch * rows.length);
  for (const [r, row] of rows.entries()) {
    for (const [c, b] of row.slice(0, 4).entries()) {
      const s = await sized(p.img, b, b.w * f, b.h * f);
      paste(out, s, c * cw + Math.round((cw - s.w) / 2), r * ch + ch - s.h);
    }
  }
  await save(await finish(out, 48), "crops");
  // the icons, at the map's own size (bubbles, shelves and labels draw them as they are): fitted in 12×12
  const iw = 12;
  const icons = sheet(iw, iw * rows.length);
  for (const [r, row] of rows.entries()) {
    const b = row[3];
    const k = iw / Math.max(b.w, b.h);
    const s = await shrink(p.img, b, b.w * k, b.h * k);
    paste(icons, s, Math.round((iw - s.w) / 2), r * iw + iw - s.h);
  }
  await save(await finish(icons, 40), "crop-icons");
  sizes.crops = { cw, ch, icon: iw };
}

/** animals: chicken, sheep, cow, bee × standing, walking, their own action; facing right */
async function animals() {
  const p = await prepare("animals");
  const rows = grid(blobsOf(p, 6, 400));
  report("animals", rows);
  if (dry) return;
  // a cow 28 map pixels long
  const f = 56 / rows[2][0].w;
  const cells = rows.flatMap((row) => row.slice(0, 3)).map((b) => ({ w: Math.round(b.w * f), h: Math.round(b.h * f) }));
  const cw = Math.max(...cells.map((c) => c.w)) + 2;
  const ch = Math.max(...cells.map((c) => c.h)) + 1;
  const out = sheet(cw * 3, ch * rows.length);
  for (const [r, row] of rows.entries()) {
    for (const [c, b] of row.slice(0, 3).entries()) {
      const s = await sized(p.img, b, b.w * f, b.h * f);
      paste(out, s, c * cw + Math.round((cw - s.w) / 2), r * ch + ch - s.h);
    }
  }
  await save(await finish(out, 40), "animals");
  sizes.animals = { cw, ch };
}

/** a building: at its true pixels when it has them, else fitted to a width (in sprite pixels) */
async function building(name, width, colours = 48) {
  const p = await prepare(name);
  const all = blobsOf(p, 40, 400);
  const b = all.sort((a, c) => c.n - a.n)[0];
  console.log(name, `${b.w}x${b.h}`, `(${all.length} blobs)`);
  if (dry) return;
  const f = p.unit === 1 ? width / b.w : 1;
  const s = await sized(p.img, b, b.w * f, b.h * f);
  await save(await finish(s, colours), name);
  sizes[name] = { w: s.w, h: s.h };
}

/** the farmer with the straw hat, for the level-up banner: bigger, kept as pixel art */
async function mascot() {
  const img = await load("mascot");
  const all = blobs(img, 30);
  const b = all.sort((a, c) => c.n - a.n)[0];
  console.log("mascot", `${b.w}x${b.h}`);
  if (dry) return;
  const h = 96;
  const s = await shrink(img, b, (b.w * h) / b.h, h);
  await save(await finish(s, 48), "mascot");
  sizes.mascot = { w: s.w, h: s.h };
}

mkdirSync(OUT, { recursive: true });
await farmer();
await crops();
await animals();
await building("home", 144);
await building("barn", 140);
await building("shop", 132);
await building("board", 76);
await mascot();
if (!dry) {
  writeFileSync(
    "src/components/farm/farm-sheets.ts",
    `/** Sizes of the sprite sheets in public/farm, written by scripts/farm-sprites.mjs: do not edit by hand. Sprite pixels, two to a map pixel (the crop icons and the mascot are at their own size). */\nexport const SHEETS = ${JSON.stringify(sizes, null, 2)} as const;\n`,
  );
  console.log(sizes);
}
