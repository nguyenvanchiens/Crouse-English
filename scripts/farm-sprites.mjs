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
import { mkdirSync, writeFileSync } from "node:fs";
import { blobs, blobsOf, finish, grid, load, paste, prepare as prep, report, save as put, sheet, shrink, sized } from "./sprite-kit.mjs";

const SRC = "art/farm-src";
const OUT = "public/farm";
const dry = process.argv.includes("--dry");

const prepare = (name) => prep(`${SRC}/${name}.png`);
const save = (img, name) => put(img, `${OUT}/${name}.png`);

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
  const img = await load(`${SRC}/mascot.png`);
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
