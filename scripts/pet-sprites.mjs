/**
 * The pet shop's drawn art, from art/farm-src into public/farm, with the place of each sprite in
 * src/components/farm/pet-sheet.ts. Kept apart from farm-sprites.mjs so the rest of the farm's sprites are not made
 * again.
 *
 *   node scripts/pet-sprites.mjs
 *
 * pets.png: each pet in a row, at twice the map's resolution: its four steps of a walk, then sitting, all facing
 * right. The source is drawn on a grid of equal cells (five across, six down); the walk's steps share one box,
 * placed as they were in their cells, so the pet does not jitter as it walks.
 * pet-shop.png: the shop, at twice the map's resolution like the other buildings.
 */
import { writeFileSync } from "node:fs";
import { blobs, load, outline, paste, quantize, report, save, sheet, shrink } from "./sprite-kit.mjs";

const SRC = "art/farm-src";
const OUT = "public/farm";
const KINDS = ["hamster", "rabbit", "cat", "dog", "parrot", "hedgehog"];
/** how tall each pet's walk is on the map, in map pixels (the farmer is about 20) */
const TALL = { hamster: 8, rabbit: 12, cat: 11, dog: 11, parrot: 13, hedgehog: 9 };

const img = await load(`${SRC}/pets.png`);
const COLS = 5;
const ROWS = KINDS.length;
const cw = img.w / COLS;
const ch = img.h / ROWS;
const found = blobs(img, 18, 2500);
/** the biggest blob in each cell (with what else is in the cell, a whisker, joined to it) */
const cells = KINDS.map((_, r) =>
  Array.from({ length: COLS }, (_, c) => {
    const inCell = found.filter((b) => b.cx >= c * cw && b.cx < (c + 1) * cw && b.cy >= r * ch && b.cy < (r + 1) * ch);
    if (!inCell.length) throw new Error(`nothing in cell ${r},${c}`);
    const x0 = Math.min(...inCell.map((b) => b.x0));
    const y0 = Math.min(...inCell.map((b) => b.y0));
    const x1 = Math.max(...inCell.map((b) => b.x1));
    const y1 = Math.max(...inCell.map((b) => b.y1));
    // as it sits in its cell
    return { x0, y0, x1, y1, lx: x0 - c * cw, ly: y0 - r * ch, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }),
);
report("pets", cells);

const made = {};
for (const [r, kind] of KINDS.entries()) {
  const row = cells[r];
  const walk = row.slice(0, 4);
  // one box for the steps, in the cell's own place: the left of the leftmost, to the right of the rightmost
  const lx = Math.min(...walk.map((b) => b.lx));
  const ly = Math.min(...walk.map((b) => b.ly));
  const rx = Math.max(...walk.map((b) => b.lx + b.w));
  const by = Math.max(...walk.map((b) => b.ly + b.h));
  const k = (TALL[kind] * 2) / (by - ly);
  const W = Math.round((rx - lx) * k) + 2;
  const H = Math.round((by - ly) * k) + 2;
  const steps = [];
  for (const [c, b] of walk.entries()) {
    const s = outline(quantize(await shrink(img, { x0: b.x0, y0: b.y0, w: b.w, h: b.h }, b.w * k, b.h * k), 32));
    const box = sheet(W, H);
    // the feet on the same line, each step where it stood in its cell
    paste(box, s, Math.round((b.lx - lx) * k), H - 1 - s.h + Math.round((b.ly + b.h - by) * k) + 1);
    steps.push(box);
    void c;
  }
  const sb = row[4];
  const sit = outline(quantize(await shrink(img, { x0: sb.x0, y0: sb.y0, w: sb.w, h: sb.h }, sb.w * k, sb.h * k), 32));
  made[kind] = { steps, sit };
}

// ---- one sheet: a row each, the four steps then the sit
const rects = {};
let y = 0;
let wide = 0;
for (const kind of KINDS) {
  const { steps, sit } = made[kind];
  const h = Math.max(steps[0].h, sit.h);
  let x = 0;
  const walk = steps.map((s) => {
    const at = [x, y + h - s.h, s.w, s.h];
    x += s.w + 2;
    return at;
  });
  rects[kind] = { walk, sit: [x, y + h - sit.h, sit.w, sit.h] };
  x += sit.w;
  wide = Math.max(wide, x);
  y += h + 2;
}
const out = sheet(wide, y);
for (const kind of KINDS) {
  made[kind].steps.forEach((s, k) => paste(out, s, rects[kind].walk[k][0], rects[kind].walk[k][1]));
  paste(out, made[kind].sit, rects[kind].sit[0], rects[kind].sit[1]);
}
await save(out, `${OUT}/pets.png`);

// ---- the shop: 72 map pixels across (its lot is 64), standing on the lot's foot
const shopImg = await load(`${SRC}/pet-shop.png`);
const sb = blobs(shopImg, 30, 5000).sort((a, b) => b.w * b.h - a.w * a.h)[0];
report("pet-shop", [[sb]]);
const shop = outline(quantize(await shrink(shopImg, sb, 144, (sb.h * 144) / sb.w), 48));
await save(shop, `${OUT}/pet-shop.png`);

writeFileSync(
  "src/components/farm/pet-sheet.ts",
  `/** made by scripts/pet-sprites.mjs: where each pet's sprites are on public/farm/pets.png ([x, y, w, h], twice the\n * map's resolution, facing right): its walk's four steps and its sit; and the shop's size */\nexport const PET_SHEET = ${JSON.stringify({ pets: rects, shop: { w: shop.w, h: shop.h } })} as const;\n`,
);
console.log("done", JSON.stringify(rects), shop.w, shop.h);
