/**
 * Turns the later stages' source art (art/battle-src, AI-made sheets on a clear background) into the sprites the
 * game draws, and writes where each frame sits to src/components/battle/stage-sheets.ts.
 *
 *   node scripts/stage-sprites.mjs
 *
 * monsters-<stage>.png  the stage's monsters, one a row, two frames each (moving, attacking), facing right
 * bosses-<stage>.png    its bosses the same way (the ice sheet has its snowman first)
 * bosses-<name>.png     bosses of two stages on one sheet: a sheet's name with a dash is read as it is, its other
 *                       stages' rows skipped (null)
 * arena-<stage>.webp    its clearing, drawn on the same layout as the wood's (the rocks in the same places)
 *   -> public/battle/stage-<stage>.png and public/battle/arena-<stage>.webp
 *
 * Sprites are made at twice the map's resolution, each sized by the height its first frame should stand, both
 * frames of a row at the same scale; each stands on its bottom middle.
 */
import sharp from "sharp";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { load, outline, paste, quantize, save, sheet, shrink } from "./sprite-kit.mjs";

const SRC = "art/battle-src";
const OUT = "public/battle";

/** per stage, each sheet's rows: the monster's id and the height of its first frame, in sprite pixels (null: a row of another stage's) */
const STAGES = {
  ice: {
    monsters: [["iceslime", 22], ["icebat", 34], ["icegolem", 38], ["frostwolf", 30]],
    bosses: [["snowman", 34], ["yeti", 92], ["frostgiant", 104]],
  },
  lava: {
    monsters: [["lavaslime", 20], ["firebat", 34], ["magmagolem", 38], ["hellhound", 30], ["imp", 32]],
    bosses: [["titan", 100], ["phoenix", 100]],
  },
  desert: {
    monsters: [["sandslime", 20], ["vulture", 34], ["sandgolem", 38], ["fennec", 28], ["cactus", 32]],
    "bosses-sands": [["sphinx", 96], ["djinn", 100], null, null],
  },
  tomb: {
    monsters: [["scarab", 22], ["falcon", 34], ["guardian", 40], ["jackal", 28], ["mummy", 32]],
    "bosses-sands": [null, null, ["pharaoh", 104], ["anubis", 104]],
  },
  swamp: {
    monsters: [["bogslime", 22], ["mosquito", 32], ["zombie", 36], ["croc", 22], ["shaman", 34]],
    "bosses-dark": [["hydra", 100], ["witch", 100], null, null],
  },
  // the beach's own, out in the lands only (no arena: not a stage of the wood's)
  coast: {
    monsters: [["crab", 22], ["jellyfish", 32], ["seagull", 30], ["seaturtle", 28], ["pirate", 36]],
    bosses: [["kingcrab", 92], ["kraken", 100]],
  },
  castle: {
    monsters: [["shadowslime", 22], ["vampire", 32], ["darkknight", 40], ["wraith", 38], ["archer", 34]],
    "bosses-dark": [null, null, ["demonlord", 108], ["blackdragon", 104]],
  },
};
const only = process.argv[2];
/** sheets whose rows come closer than usual: the clear lines needed between two rows */
const GAPS = { "monsters-tomb": 4 };
/** grounds drawn so dark the monsters on them are hard to see: how much to lighten them */
const LIFT = { castle: 1.3 };
/** sheets whose rows overlap a little: where to cut them */
const CUTS = { "monsters-castle": [340, 640, 1009, 1309], "bosses-sands": [407, 785, 1178], "bosses-dark": [423, 786, 1222] };

/** the rows of a sheet: bands of drawn pixels split by clear lines, each cut in a left and a right half */
function cells(img, minGap = 18, cuts = null) {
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
    } else if (start >= 0 && ++gap > minGap) {
      bands.push([start, y - gap]);
      start = -1;
    }
  }
  if (start >= 0) bands.push([start, h - 1]);
  // rows that reach into each other: each drawn piece goes, whole, to the row and the half its middle is in
  if (cuts) return piecesByCut(img, cuts);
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

/** the pieces of a sheet (runs of touching pixels), each given to the row between cut lines and the half its middle is in; per row its two frames, each a box with an image holding only its own pieces */
function piecesByCut(img, cuts) {
  const { data, w, h } = img;
  const seen = new Int32Array(w * h).fill(-1);
  const groups = new Map();
  const stack = [];
  for (let p = 0; p < w * h; p++) {
    if (seen[p] >= 0 || !data[p * 4 + 3]) continue;
    const pix = [];
    let sx = 0;
    let sy = 0;
    seen[p] = 1;
    stack.push(p);
    while (stack.length) {
      const q = stack.pop();
      pix.push(q);
      const x = q % w;
      const y = (q - x) / w;
      sx += x;
      sy += y;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const n = ny * w + nx;
          if (seen[n] < 0 && data[n * 4 + 3]) {
            seen[n] = 1;
            stack.push(n);
          }
        }
    }
    const cy = sy / pix.length;
    const row = cuts.filter((c) => c <= cy).length;
    const key = row * 2 + (sx / pix.length < w / 2 ? 0 : 1);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(...pix);
  }
  const rows = [];
  for (let row = 0; row <= cuts.length; row++) {
    const frames = [];
    for (const half of [0, 1]) {
      const pix = groups.get(row * 2 + half);
      // specks a generator leaves are not frames
      if (!pix || pix.length < 400) continue;
      const own = Buffer.alloc(data.length);
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (const q of pix) {
        for (let c = 0; c < 4; c++) own[q * 4 + c] = data[q * 4 + c];
        const x = q % w;
        const y = (q - x) / w;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      frames.push({ x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1, img: { ...img, data: own } });
    }
    if (frames.length) rows.push(frames);
  }
  return rows;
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
// the atlas kept for the stages not made this time (node scripts/stage-sprites.mjs <stage> remakes only that one)
const OLD = existsSync("src/components/battle/stage-sheets.ts")
  ? JSON.parse(readFileSync("src/components/battle/stage-sheets.ts", "utf8").match(/STAGE_SHEETS = (\{.*\}) as const/s)[1])
  : {};
Object.assign(atlas, OLD);
for (const [stage, sheets] of Object.entries(STAGES)) {
  if (only && stage !== only) continue;
  const rows = [];
  for (const [kind, ids] of Object.entries(sheets)) {
    const file = kind.includes("-") ? `${SRC}/${kind}.png` : `${SRC}/${kind}-${stage}.png`;
    if (!existsSync(file)) {
      console.log("no", file);
      continue;
    }
    const img = await load(file, { strict: true });
    const name = file.slice(SRC.length + 1, -4);
    const found = cells(img, GAPS[name], CUTS[name]);
    if (found.length !== ids.length) throw new Error(`${file}: ${found.length} rows, wanted ${ids.length}`);
    for (const [r, row] of ids.entries()) {
      if (!row) continue;
      const [id, tall] = row;
      const f = tall / found[r][0].h;
      const frames = [];
      for (const b of found[r].slice(0, 2)) {
        const s = await shrink(b.img ?? img, b, b.w * f, b.h * f);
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
  if (!existsSync(src)) {
    console.log("no", src);
    atlas[stage] = { mobs };
    continue;
  }
  const patch = await sharp(src).extract({ left: 1590, top: 1212, width: 280, height: 58 }).toBuffer();
  const clean = await sharp(src).composite([{ input: patch, left: 1590, top: 1154 }]).toBuffer();
  // two pixels a map pixel, as the sprites are: the camera shows them pixel for pixel
  const edge = 80;
  const lit = await sharp(clean).resize(1920, 1280, { kernel: "lanczos3" }).modulate({ brightness: LIFT[stage] ?? 1 }).toBuffer();
  await sharp(lit)
    .extend({ top: edge, bottom: edge, left: edge, right: edge, extendWith: "mirror" })
    .webp({ quality: 90, effort: 6 })
    .toFile(`${OUT}/arena-${stage}.webp`);
  atlas[stage] = { mobs, arena: { x: -edge / 2, y: -edge / 2, w: 960 + edge, h: 640 + edge } };
}

writeFileSync(
  "src/components/battle/stage-sheets.ts",
  `/** Where each frame of the later stages sits in public/battle/stage-<stage>.png, written by scripts/stage-sprites.mjs: do not edit by hand. Per frame [x, y, w, h, ax, ay] in sprite pixels (two to a map pixel); each arena in map pixels. */\nexport const STAGE_SHEETS = ${JSON.stringify(atlas)} as const;\n`,
);
