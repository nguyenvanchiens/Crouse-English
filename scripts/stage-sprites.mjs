/**
 * Turns the later stages' source art (art/battle-src, AI-made sheets on a clear background) into the sprites the
 * game draws, and writes where each frame sits to src/components/battle/stage-sheets.ts.
 *
 *   node scripts/stage-sprites.mjs
 *
 * monsters-<stage>.png  the stage's monsters, one a row, two frames each (moving, attacking), facing right
 * bosses-<stage>.png    its bosses the same way (the ice sheet has its snowman first)
 * arena-<stage>.webp    its clearing, drawn on the same layout as the wood's (the rocks in the same places)
 *   -> public/battle/stage-<stage>.png and public/battle/arena-<stage>.webp
 *
 * Sprites are made at twice the map's resolution, each sized by the height its first frame should stand, both
 * frames of a row at the same scale; each stands on its bottom middle.
 */
import sharp from "sharp";
import { existsSync, writeFileSync } from "node:fs";
import { load, outline, paste, quantize, save, sheet, shrink } from "./sprite-kit.mjs";

const SRC = "art/battle-src";
const OUT = "public/battle";

/** per stage, each sheet's rows: the monster's id and the height of its first frame, in sprite pixels */
const STAGES = {
  ice: {
    monsters: [["iceslime", 22], ["icebat", 34], ["icegolem", 38], ["frostwolf", 30]],
    bosses: [["snowman", 34], ["yeti", 92], ["frostgiant", 104]],
  },
  lava: {
    monsters: [["lavaslime", 20], ["firebat", 34], ["magmagolem", 38], ["hellhound", 30], ["imp", 32]],
    bosses: [["titan", 100], ["phoenix", 100]],
  },
};

/** the rows of a sheet: bands of drawn pixels split by clear lines, each cut in a left and a right half */
function cells(img) {
  const { data, w, h } = img;
  const filled = (y) => {
    for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3]) return true;
    return false;
  };
  const bands = [];
  let start = -1;
  let gap = 0;
  for (let y = 0; y <= h; y++) {
    const f = y < h && filled(y);
    if (f) {
      if (start < 0) start = y;
      gap = 0;
    } else if (start >= 0 && ++gap > 18) {
      bands.push([start, y - gap]);
      start = -1;
    }
  }
  if (start >= 0) bands.push([start, h - 1]);
  const box = (x0, x1, y0, y1) => {
    let bx0 = w, by0 = h, bx1 = -1, by1 = -1;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        if (!data[(y * w + x) * 4 + 3]) continue;
        bx0 = Math.min(bx0, x);
        bx1 = Math.max(bx1, x);
        by0 = Math.min(by0, y);
        by1 = Math.max(by1, y);
      }
    return bx1 < 0 ? null : { x0: bx0, y0: by0, x1: bx1, y1: by1, w: bx1 - bx0 + 1, h: by1 - by0 + 1 };
  };
  // the small specks a generator leaves are not rows
  return bands.filter(([a, b]) => b - a > 30).map(([a, b]) => [box(0, (w >> 1) - 1, a, b), box(w >> 1, w - 1, a, b)].filter(Boolean));
}

/** where a frame stands across: the middle of its lowest drawn rows (its feet, not a tail or a thrown snowball) */
function feet(s) {
  let sum = 0;
  let n = 0;
  for (let y = Math.floor(s.h * 0.85); y < s.h; y++)
    for (let x = 0; x < s.w; x++)
      if (s.data[(y * s.w + x) * 4 + 3]) {
        sum += x;
        n++;
      }
  return n ? Math.round(sum / n) : Math.round(s.w / 2);
}

const atlas = {};
for (const [stage, sheets] of Object.entries(STAGES)) {
  const rows = [];
  for (const [kind, ids] of Object.entries(sheets)) {
    const file = `${SRC}/${kind}-${stage}.png`;
    if (!existsSync(file)) {
      console.log("no", file);
      continue;
    }
    const img = await load(file, { strict: true });
    const found = cells(img);
    if (found.length !== ids.length) throw new Error(`${file}: ${found.length} rows, wanted ${ids.length}`);
    for (const [r, [id, tall]] of ids.entries()) {
      const f = tall / found[r][0].h;
      const frames = [];
      for (const b of found[r].slice(0, 2)) {
        const s = await shrink(img, b, b.w * f, b.h * f);
        quantize(s, 28);
        outline(s);
        frames.push(s);
      }
      rows.push([id, frames]);
    }
  }
  // the frames in rows on one sheet: [x, y, w, h, ax, ay], standing on the bottom middle
  let y = 0;
  let width = 0;
  const mobs = {};
  const placed = [];
  for (const [id, frames] of rows) {
    let x = 0;
    let rh = 0;
    mobs[id] = frames.map((s) => {
      placed.push({ s, x, y });
      const r = [x, y, s.w, s.h, feet(s), s.h];
      x += s.w + 1;
      rh = Math.max(rh, s.h);
      return r;
    });
    width = Math.max(width, x);
    y += rh + 1;
  }
  const out = sheet(width, y);
  for (const p of placed) paste(out, p.s, p.x, p.y);
  await save(out, `${OUT}/stage-${stage}.png`);
  console.log(stage, `${width}x${y}`, Object.entries(mobs).map(([k, v]) => `${k}:${v.map((r) => `${r[2]}x${r[3]}`).join(",")}`).join(" "));

  // the ground, made like the wood's: the generator's mark in the bottom-right covered by what is just below it
  const src = `${SRC}/arena-${stage}.webp`;
  const patch = await sharp(src).extract({ left: 1590, top: 1212, width: 280, height: 58 }).toBuffer();
  const clean = await sharp(src).composite([{ input: patch, left: 1590, top: 1154 }]).toBuffer();
  const edge = 80;
  await sharp(await sharp(clean).resize(1200, 800, { kernel: "lanczos3" }).toBuffer())
    .extend({ top: edge, bottom: edge, left: edge, right: edge, extendWith: "mirror" })
    .webp({ quality: 88 })
    .toFile(`${OUT}/arena-${stage}.webp`);
  atlas[stage] = { mobs, arena: { x: -60 - edge / 2, y: -40 - edge / 2, w: 600 + edge, h: 400 + edge } };
}

writeFileSync(
  "src/components/battle/stage-sheets.ts",
  `/** Where each frame of the later stages sits in public/battle/stage-<stage>.png, written by scripts/stage-sprites.mjs: do not edit by hand. Per frame [x, y, w, h, ax, ay] in sprite pixels (two to a map pixel); each arena in map pixels. */\nexport const STAGE_SHEETS = ${JSON.stringify(atlas)} as const;\n`,
);
