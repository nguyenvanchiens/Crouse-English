/**
 * The race track's drawn art, from art/farm-src (large AI-made pictures) into public/farm, with sizes and the
 * track's lanes in src/components/farm/race-sheets.ts. Kept apart from farm-sprites.mjs so the rest of the
 * farm's sprites are not made again.
 *
 *   node scripts/race-sprites.mjs
 *
 * race-house.png: the track's house on the map, at twice the map's resolution like the other buildings;
 * race-runners.png: rabbit, dog, goat, pig, duck, tortoise, four running frames each, facing right, one row each,
 * at twice the track's resolution;
 * race-track.webp: the track seen from the side (stand, six lanes, stalls, the line), a picture kept smooth, at
 * four times the track's resolution (the track is 320 by 180 track pixels, like the picture's 16:9).
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { blobs, finish, grid, load, outline, paste, quantize, report, save as put, sheet, shrink } from "./sprite-kit.mjs";

const SRC = "art/farm-src";
const OUT = "public/farm";
const save = (img, name) => put(img, `${OUT}/${name}.png`);
const sizes = {};

// the house: 88 map pixels across (its lot is 80), standing on the lot's foot
{
  const img = await load(`${SRC}/race-house.png`, { strict: true });
  const b = blobs(img, 30, 5000)[0];
  report("race-house", [[b]]);
  const W = 176;
  const s = outline(quantize(await shrink(img, b, W, (b.h * W) / b.w), 48));
  await save(s, "race-house");
  sizes.house = { w: s.w, h: s.h };
}

// the runners: one size for all (a rabbit 28 sprite pixels tall, 14 on the track), four frames each; each frame
// keeps its height in its row (up in the air in a leap), and the noses stay in one place (by the right edge)
{
  const img = await load(`${SRC}/race-runners.png`, { strict: true });
  const rows = grid(blobs(img, 4, 3000)).map((r) => r.slice(0, 4));
  report("race-runners", rows);
  if (rows.length !== 6 || rows.some((r) => r.length !== 4)) throw new Error("expected six rows of four runners");
  const f = 28 / rows[0][0].h;
  const all = rows.flat();
  const cw = Math.max(...all.map((b) => Math.round(b.w * f))) + 2;
  // the room a row's frames need, from the highest top to the lowest foot
  const tall = Math.max(...rows.map((r) => Math.max(...r.map((b) => b.y1)) - Math.min(...r.map((b) => b.y0)) + 1));
  const ch = Math.round(tall * f) + 2;
  const out = sheet(cw * 4, ch * rows.length);
  for (const [r, row] of rows.entries()) {
    const foot = Math.max(...row.map((b) => b.y1));
    for (const [c, b] of row.entries()) {
      const s = await shrink(img, b, b.w * f, b.h * f);
      const lift = Math.round((foot - b.y1) * f);
      paste(out, s, c * cw + cw - 1 - s.w, r * ch + ch - 1 - s.h - lift);
    }
  }
  await save(await finish(out, 64), "race-runners");
  sizes.runners = { cw, ch, frames: 4, ids: ["rabbit", "dog", "goat", "pig", "duck", "tortoise"] };
}

// the track: the watermark in its bottom right corner covered with rail and grass from further left (the posts stand
// 155 pixels apart), the flag's pole put back over it; then made smaller
{
  const file = `${SRC}/race-track.webp`;
  const meta = await sharp(file).metadata();
  const { width: W, height: H } = meta;
  // (left of the pole, from four posts back, a post landing on the post there; right of it, from a stretch between posts)
  const patch = await sharp(file).extract({ left: 1755 - 620, top: 1036, width: 141, height: 58 }).toBuffer();
  const patch2 = await sharp(file).extract({ left: 1215, top: 1036, width: 75, height: 58 }).toBuffer();
  const pole = await sharp(file).extract({ left: 1896, top: 990, width: 28, height: 40 }).toBuffer();
  const fixed = await sharp(file)
    .composite([
      { input: patch, left: 1755, top: 1036 },
      { input: patch2, left: 1920, top: 1036 },
      { input: pole, left: 1896, top: 1030 },
    ])
    .toBuffer();
  const TW = 320;
  const TH = 180;
  const k = TW / W;
  await sharp(fixed).resize(TW * 4, TH * 4, { kernel: "lanczos3" }).webp({ quality: 88 }).toFile(`${OUT}/race-track.webp`);
  // where things are, measured on the picture (in its pixels): the sand of the six lanes, the stalls' front, the
  // line's near edge, the crowd's benches and their bays
  sizes.track = {
    w: TW,
    h: TH,
    laneY0: +(430 * k).toFixed(2),
    laneH: +(((1002 - 430) / 6) * k).toFixed(2),
    startX: +(192 * k).toFixed(2),
    finishX: +(1790 * k).toFixed(2),
    crowd: [+(140 * k).toFixed(2), +(312 * k).toFixed(2)],
    bays: [62, 380, 700, 1020, 1360, 1680, 2000].map((x) => +(x * k).toFixed(2)),
  };
  if (H / W !== TH / TW) console.warn("the track picture is not 16:9");
}

writeFileSync(
  "src/components/farm/race-sheets.ts",
  `/** Sizes of the race track's drawn art in public/farm and where its lanes are, written by scripts/race-sprites.mjs: do not edit by hand. The house in sprite pixels (two to a map pixel), the runners' cells in sprite pixels (two to a track pixel), the track in track pixels. */\nexport const RACE_SHEETS = ${JSON.stringify(sizes, null, 2)} as const;\n`,
);
console.log(sizes);
