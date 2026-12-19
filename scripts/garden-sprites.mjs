/**
 * The garden's drawn art, from art/farm-src (large AI-made pictures) into public/farm, with the place of each
 * sprite in src/components/farm/garden-sheets.ts. Kept apart from farm-sprites.mjs so the rest of the farm's
 * sprites are not made again.
 *
 *   node scripts/garden-sprites.mjs
 *
 * garden.png, one sheet at twice the map's resolution like the land's art: the three weeds (dandelions, one gone to
 * seed, a thistle), the fallen branch, the sapling, the stump left by a felled tree, then the woodpile in three
 * sizes; with the log's and the stone's 12-pixel icons (at the map's own resolution, like the barn's goods).
 * garden-house.png: the gardener's cottage, at twice the map's resolution like the other buildings.
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { blobs, outline, paste, quantize, report, save, sheet, shrink } from "./sprite-kit.mjs";

const SRC = "art/farm-src";
const OUT = "public/farm";

/** a picture as raw RGBA, its faint pixels made clear (not the kit's loader: that one takes pink for fringe, and
 * the thistle is pink); `drop` clears pixels too (the woodpile's green ground) */
async function load(file, drop = () => false) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < info.width * info.height; i++) {
    const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
    data[i * 4 + 3] = a < 128 || drop(r, g, b) ? 0 : 255;
  }
  return { data, w: info.width, h: info.height };
}
const byX = (list) => [...list].sort((a, b) => a.cx - b.cx);
/** a sprite shrunk to a height (or a width), its colours few and its edge outlined */
async function sprite(img, b, { h, w }) {
  const k = h ? h / b.h : w / b.w;
  return outline(quantize(await shrink(img, b, b.w * k, b.h * k), 40));
}

// ---- the pieces of the garden, in map pixels × 2 (the weeds about 16 map pixels tall)
const debrisImg = await load(`${SRC}/garden-debris.png`);
const pieces = byX(blobs(debrisImg, 24, 3000));
report("garden-debris", [pieces]);
if (pieces.length !== 6) throw new Error(`expected six pieces, found ${pieces.length}`);
const [weed1, weed2, thistle, branch, sapling, stump] = pieces;
// the weeds at one scale, so the thistle stands as tall as it was drawn beside the dandelions
const weedK = 34 / weed1.h;
const made = {
  weed: await sprite(debrisImg, weed1, { h: 34 }),
  seed: await sprite(debrisImg, weed2, { h: weed2.h * weedK }),
  thistle: await sprite(debrisImg, thistle, { h: thistle.h * weedK }),
  branch: await sprite(debrisImg, branch, { w: 56 }),
  sapling: await sprite(debrisImg, sapling, { h: 50 }),
  stump: await sprite(debrisImg, stump, { w: 40 }),
};

// ---- the woodpile, without its green ground: three sizes at one scale (the biggest 44 map pixels across)
const green = (r, g, b) => g > r + 30 && g > b + 20;
const pileImg = await load(`${SRC}/woodpile.png`, green);
const piles = byX(blobs(pileImg, 30, 5000));
report("woodpile", [piles]);
if (piles.length !== 3) throw new Error(`expected three woodpiles, found ${piles.length}`);
const pileK = 88 / piles[2].w;
for (const [k, b] of piles.entries()) made[`pile${k}`] = await sprite(pileImg, b, { w: b.w * pileK });

// ---- the icons, 12 map pixels, at the map's resolution
const iconImg = await load(`${SRC}/garden-icons.png`);
const icons = byX(blobs(iconImg, 30, 5000));
report("garden-icons", [icons]);
if (icons.length !== 2) throw new Error(`expected two icons, found ${icons.length}`);
const icon = async (b) => {
  const k = 12 / Math.max(b.w, b.h);
  const s = quantize(await shrink(iconImg, b, b.w * k, b.h * k), 16);
  const box = sheet(12, 12);
  paste(box, s, Math.floor((12 - s.w) / 2), 12 - s.h);
  return box;
};
const iconOut = { log: await icon(icons[0]), stone: await icon(icons[1]) };

// ---- one sheet: the pieces in a row, the woodpiles in a row under them, the icons at the end of the first row
const order = ["weed", "seed", "thistle", "branch", "sapling", "stump"];
const rects = {};
let x = 0;
const row1 = Math.max(...order.map((id) => made[id].h));
for (const id of order) {
  rects[id] = [x, row1 - made[id].h, made[id].w, made[id].h];
  x += made[id].w + 2;
}
const iconAt = { log: [x, 0, 12, 12], stone: [x + 14, 0, 12, 12] };
const w1 = x + 28;
x = 0;
const row2 = Math.max(...[0, 1, 2].map((k) => made[`pile${k}`].h));
for (const k of [0, 1, 2]) {
  const id = `pile${k}`;
  rects[id] = [x, row1 + 2 + row2 - made[id].h, made[id].w, made[id].h];
  x += made[id].w + 2;
}
const out = sheet(Math.max(w1, x), row1 + 2 + row2);
for (const [id, [rx, ry]] of Object.entries(rects)) paste(out, made[id], rx, ry);
for (const [id, [rx, ry]] of Object.entries(iconAt)) paste(out, iconOut[id], rx, ry);
await save(out, `${OUT}/garden.png`);

// ---- the cottage: 64 map pixels across (its lot is 56), standing on the lot's foot
const houseImg = await load(`${SRC}/garden-house.png`);
const hb = blobs(houseImg, 30, 5000)[0];
report("garden-house", [[hb]]);
const house = outline(quantize(await shrink(houseImg, hb, 128, (hb.h * 128) / hb.w), 48));
await save(house, `${OUT}/garden-house.png`);

writeFileSync(
  "src/components/farm/garden-sheets.ts",
  `/** made by scripts/garden-sprites.mjs: where each sprite is on public/farm/garden.png ([x, y, w, h], twice the map's\n * resolution; the icons at the map's own), and the cottage's size */\nexport const GARDEN_SHEET = ${JSON.stringify({ pieces: rects, icons: iconAt, house: { w: house.w, h: house.h } })} as const;\n`,
);
console.log("done", rects, iconAt, house.w, house.h);
