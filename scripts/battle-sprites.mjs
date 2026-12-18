/**
 * Turns the Monster Wood's source art (art/battle-src, large AI-made pictures) into the sprites the game draws
 * (public/battle), and writes where each frame sits to src/components/battle/battle-sheets.ts.
 *
 *   node scripts/battle-sprites.mjs
 *
 * monsters.png  six monsters, two frames each, in rows    -> monsters.png
 * bosses.png    the golem and the king slime, two frames   -> bosses.png
 * hero.png      the farmer swinging a sword: down, up, (left), right; three frames each -> hero.png
 * fx.png        slash, whirl, fireball, explosion, frost, lightning (four frames each); coin, heart, mana -> fx.png
 * arena.webp    the clearing, as the ground under the fight  -> arena.webp
 *
 * Sprites are made at twice the map's resolution (the game draws each sprite pixel as half a map pixel), like
 * the farm's. Each frame's rectangle goes in the atlas with the point it stands on: bottom middle for those
 * that stand (for the farmer, the middle of the legs, so the sword can swing either side), the middle for the
 * effects, the head for the fireball and the foot of the bolt for lightning.
 */
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { blobs, grid, load, outline, paste, quantize, save, sheet, shrink } from "./sprite-kit.mjs";

const SRC = "art/battle-src";
const OUT = "public/battle";
mkdirSync(OUT, { recursive: true });

/** one frame: a small RGBA picture and the point it stands on, in its own pixels */
const frame = (img, ax, ay) => ({ img, ax: Math.round(ax), ay: Math.round(ay) });

/** frames in rows on one sheet; the atlas gets [x, y, w, h, ax, ay] per frame */
async function pack(name, rows) {
  let y = 0;
  let width = 0;
  const placed = [];
  const atlas = {};
  for (const [id, frames] of rows) {
    let x = 0;
    let rh = 0;
    atlas[id] = frames.map((f) => {
      placed.push({ f, x, y });
      const r = [x, y, f.img.w, f.img.h, f.ax, f.ay];
      x += f.img.w + 1;
      rh = Math.max(rh, f.img.h);
      return r;
    });
    width = Math.max(width, x);
    y += rh + 1;
  }
  const out = sheet(width, y);
  for (const p of placed) paste(out, p.f.img, p.x, p.y);
  await save(out, `${OUT}/${name}.png`);
  console.log(name, `${width}x${y}`, Object.entries(atlas).map(([k, v]) => `${k}:${v.map((r) => `${r[2]}x${r[3]}`).join(",")}`).join(" "));
  return atlas;
}

/** a sprite cut out, sized by a factor, its colours reduced and (unless glowing) outlined */
async function cutOut(img, box, f, colours, ink = true) {
  const s = await shrink(img, box, box.w * f, box.h * f);
  quantize(s, colours);
  return ink ? outline(s) : s;
}

const atlas = {};

/* ---- the monsters: one size for the whole sheet, a slime about 16 map pixels across */
{
  const img = await load(`${SRC}/monsters.png`, { strict: true });
  const rows = grid(blobs(img, 16, 300));
  const ids = ["slime", "bat", "mushroom", "skeleton", "wolf", "ghost"];
  const f = 32 / rows[0][0].w;
  const out = [];
  for (const [r, row] of rows.entries()) {
    const frames = [];
    for (const b of row.slice(0, 2)) {
      const s = await cutOut(img, b, f, 24);
      frames.push(frame(s, s.w / 2, s.h));
    }
    out.push([ids[r], frames]);
  }
  Object.assign(atlas, { monsters: await pack("monsters", out) });
}

/* ---- the bosses: the golem about 44 map pixels tall */
{
  const img = await load(`${SRC}/bosses.png`, { strict: true });
  const rows = grid(blobs(img, 30, 2000));
  const f = 88 / rows[0][0].h;
  const out = [];
  for (const [r, row] of rows.entries()) {
    const frames = [];
    for (const b of row.slice(0, 2)) {
      const s = await cutOut(img, b, f, 32);
      frames.push(frame(s, s.w / 2, s.h));
    }
    out.push([["golem", "kingslime"][r], frames]);
  }
  Object.assign(atlas, { bosses: await pack("bosses", out) });
}

/* ---- the farmer's swing: the same size as the walking farmer (about 40 sprite pixels from hair to feet) */
{
  const img = await load(`${SRC}/hero.png`, { strict: true });
  const rows = grid(blobs(img, 16, 300));
  const f = 40 / 280;
  // the legs' middle: the blue of the trousers, across the frame
  const legsX = (b) => {
    let sum = 0;
    let n = 0;
    for (let y = b.y0; y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++) {
        const i = (y * img.w + x) * 4;
        if (!img.data[i + 3]) continue;
        const [r, g, bl] = [img.data[i], img.data[i + 1], img.data[i + 2]];
        if (bl > 120 && bl > r * 1.6 && bl > g * 1.3) {
          sum += x;
          n++;
        }
      }
    return n ? sum / n - b.x0 : b.w / 2;
  };
  const out = [];
  // the third row (facing left) is drawn inconsistently in the source: the game mirrors the fourth instead
  for (const [id, r] of [["down", 0], ["up", 1], ["right", 3]]) {
    const frames = [];
    for (const b of rows[r].slice(0, 3)) {
      const s = await cutOut(img, b, f, 32);
      frames.push(frame(s, legsX(b) * f, s.h));
    }
    out.push([id, frames]);
  }
  Object.assign(atlas, { hero: await pack("hero", out) });
}

/* ---- the effects: a 4 × 7 grid of cells; what is in each cell is one frame */
{
  const img = await load(`${SRC}/fx.png`, { strict: true });
  const cw = img.w / 4;
  const ch = img.h / 7;
  const all = blobs(img, 4, 20);
  const cell = (c, r) => {
    const mine = all.filter((b) => Math.floor(b.cx / cw) === c && Math.floor(b.cy / ch) === r);
    const x0 = Math.min(...mine.map((b) => b.x0));
    const y0 = Math.min(...mine.map((b) => b.y0));
    const x1 = Math.max(...mine.map((b) => b.x1));
    const y1 = Math.max(...mine.map((b) => b.y1));
    return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };
  // per row: its name, how big its largest frame becomes (sprite pixels), where a frame stands, colours, outline
  const ROWS = [
    ["slash", 56, "middle", 12, false],
    ["whirl", 176, "middle", 16, false],
    ["fireball", 56, "head", 20, false],
    ["boom", 128, "middle", 20, false],
    ["frost", 256, "middle", 16, false],
    ["bolt", 160, "foot", 14, false],
  ];
  const out = [];
  for (const [r, [id, size, stand, colours, ink]] of ROWS.entries()) {
    const boxes = [0, 1, 2, 3].map((c) => cell(c, r));
    const f = Math.min(1, size / Math.max(...boxes.map((b) => Math.max(b.w, b.h))));
    const frames = [];
    for (const b of boxes) {
      const s = await cutOut(img, b, f, colours, ink);
      frames.push(stand === "head" ? frame(s, s.w - s.h / 2, s.h / 2) : stand === "foot" ? frame(s, s.w / 2, s.h) : frame(s, s.w / 2, s.h / 2));
    }
    out.push([id, frames]);
  }
  // the things on the ground: about 9 map pixels tall
  const picks = [];
  for (const [c, id] of ["coin", "heart", "mana"].entries()) {
    const b = cell(c, 6);
    const s = await cutOut(img, b, 18 / b.h, 16);
    picks.push([id, [frame(s, s.w / 2, s.h)]]);
  }
  Object.assign(atlas, { fx: await pack("fx", [...out, ...picks]) });
}

/* ---- the ground: the clearing over map (-60,-40)..(540,360), at two pixels a map pixel, edged by its own mirror */
{
  const src = `${SRC}/arena.webp`;
  // the generator's mark in the bottom-right trees, covered by the leaves just below it
  const patch = await sharp(src).extract({ left: 1590, top: 1212, width: 280, height: 58 }).toBuffer();
  const clean = await sharp(src).composite([{ input: patch, left: 1590, top: 1154 }]).toBuffer();
  const edge = 80;
  await sharp(await sharp(clean).resize(1200, 800, { kernel: "lanczos3" }).toBuffer())
    .extend({ top: edge, bottom: edge, left: edge, right: edge, extendWith: "mirror" })
    .webp({ quality: 88 })
    .toFile(`${OUT}/arena.webp`);
  atlas.arena = { x: -60 - edge / 2, y: -40 - edge / 2, w: 600 + edge, h: 400 + edge };
  console.log("arena", atlas.arena);
}

writeFileSync(
  "src/components/battle/battle-sheets.ts",
  `/** Where each frame sits in public/battle, written by scripts/battle-sprites.mjs: do not edit by hand. Per frame [x, y, w, h, ax, ay] in sprite pixels (two to a map pixel), (ax, ay) the point it stands on; the arena in map pixels. */\nexport const BATTLE_SHEETS = ${JSON.stringify(atlas)} as const;\n`,
);
