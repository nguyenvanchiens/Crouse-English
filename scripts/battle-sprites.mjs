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
 * bow.png       the farmer with a longbow: down, up, left, right; drawing, drawn, loosed -> bow.png
 * chest.png     a chest: shut, opening, open; shots.png: arrow, blue dart, violet bolt, bone -> items.png
 * weapons.png   the five weapons' icons, for the page                     -> weapon-<id>.png
 * dragon.webp   the dragon skill on black: its head (four frames, facing right); a body ring, a ring with a fin,
 *               the tail (pointing left), a pearl; the summoning circle (four frames)  -> dragon.png
 * storm.webp    the storm on black: its cloud, its pillar of lightning, its strike on the ground (four frames each)
 *               -> storm.png
 * skill-icons.webp  the five skills' button icons in a row on black (dragon, fireball, frost, storm, dash)
 *               -> skill-<id>.png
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

/**
 * where a farmer frame stands, in its box: x the middle of the blue trousers; y the lowest boot pixel just under
 * them (not the bottom of the box, which an arrow or a blade can pass)
 */
function legs(img, b) {
  let sum = 0;
  let n = 0;
  let x0 = Infinity;
  let x1 = -1;
  let bottom = -1;
  const at = (x, y) => (y * img.w + x) * 4;
  for (let y = b.y0; y <= b.y1; y++)
    for (let x = b.x0; x <= b.x1; x++) {
      const i = at(x, y);
      if (!img.data[i + 3]) continue;
      const [r, g, bl] = [img.data[i], img.data[i + 1], img.data[i + 2]];
      if (bl > 120 && bl > r * 1.6 && bl > g * 1.3) {
        sum += x;
        n++;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        bottom = Math.max(bottom, y);
      }
    }
  if (!n) return { x: b.w / 2, y: b.h };
  // the boots: dark browns under the trousers
  let feet = bottom;
  for (let y = bottom; y <= Math.min(b.y1, bottom + 80); y++)
    for (let x = Math.max(b.x0, x0 - 12); x <= Math.min(b.x1, x1 + 12); x++) {
      const i = at(x, y);
      if (!img.data[i + 3]) continue;
      const [r, g, bl] = [img.data[i], img.data[i + 1], img.data[i + 2]];
      if (r > g && g >= bl && r < 200 && r - bl > 30) feet = Math.max(feet, y);
    }
  return { x: sum / n - b.x0, y: feet - b.y0 + 1 };
}

/* ---- the farmer's swing: the same size as the walking farmer (about 40 sprite pixels from hair to feet) */
{
  const img = await load(`${SRC}/hero.png`, { strict: true });
  const rows = grid(blobs(img, 16, 300));
  const f = 40 / 280;
  const legsX = (b) => legs(img, b).x;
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

/* ---- the farmer with a longbow: the same size, standing on its boots */
{
  const img = await load(`${SRC}/bow.png`, { strict: true });
  const rows = grid(blobs(img, 16, 300));
  const f = 40 / 280;
  const out = [];
  for (const [r, id] of ["down", "up", "left", "right"].entries()) {
    const frames = [];
    for (const b of rows[r].slice(0, 3)) {
      const s = await cutOut(img, b, f, 32);
      const l = legs(img, b);
      frames.push(frame(s, l.x * f, l.y * f));
    }
    out.push([id, frames]);
  }
  Object.assign(atlas, { bow: await pack("bow", out) });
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

/* ---- a chest (about 22 map pixels across shut) and the shots */
{
  // the chest has no purple of its own: every pink is fringe (its opening glow left some)
  const chestImg = await load(`${SRC}/chest.png`);
  // and the soft pink of the glow as it opens (gold and wood have little blue)
  for (let i = 0; i < chestImg.w * chestImg.h; i++) {
    const [r, g, bl] = [chestImg.data[i * 4], chestImg.data[i * 4 + 1], chestImg.data[i * 4 + 2]];
    if (r > 180 && bl > 140 && g < r - 40) chestImg.data[i * 4 + 3] = 0;
  }
  const boxes = grid(blobs(chestImg, 30, 2000))[0].slice(0, 3);
  const f = 44 / boxes[0].w;
  // where a chest stands: the middle of its base (an open lid reaches to one side)
  const base = (img, b) => {
    let sum = 0;
    let n = 0;
    for (let y = Math.round(b.y1 - b.h * 0.15); y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++)
        if (img.data[(y * img.w + x) * 4 + 3]) {
          sum += x;
          n++;
        }
    return n ? sum / n - b.x0 : b.w / 2;
  };
  const chest = [];
  for (const b of boxes) {
    const s = await cutOut(chestImg, b, f, 28);
    chest.push(frame(s, base(chestImg, b) * f, s.h));
  }
  const shotImg = await load(`${SRC}/shots.png`, { strict: true });
  const shots = grid(blobs(shotImg, 40, 300))[0].slice(0, 4);
  // lengths in sprite pixels; arrows and bolts stand on their head, the bone on its middle
  const out = [["chest", chest]];
  for (const [k, [id, len, ink]] of [["arrow", 28, true], ["dart", 26, false], ["orb", 22, false], ["bone", 16, true]].entries()) {
    const b = shots[k];
    const s = await cutOut(shotImg, b, len / b.w, 16, ink);
    out.push([id, [id === "bone" ? frame(s, s.w / 2, s.h / 2) : frame(s, s.w - s.h / 2, s.h / 2)]]);
  }
  Object.assign(atlas, { items: await pack("items", out) });
}

/* ---- the weapons' icons for the page: 32 × 32 each, the weapon fitted in */
{
  // they lie at a slant, close enough that their boxes overlap: each is taken as its own joined pixels
  const img = await load(`${SRC}/weapons.png`, { strict: true });
  const { w, h, data } = img;
  const label = new Int32Array(w * h).fill(-1);
  const parts = [];
  const stack = new Int32Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (label[start] >= 0 || !data[start * 4 + 3]) continue;
    const id = parts.length;
    let top = 0;
    let n = 0;
    let sx = 0;
    stack[top++] = start;
    label[start] = id;
    while (top) {
      const q = stack[--top];
      n++;
      sx += q % w;
      for (const r of [q - 1, q + 1, q - w, q + w]) {
        if (r < 0 || r >= w * h || label[r] >= 0 || !data[r * 4 + 3]) continue;
        if ((r === q - 1 && q % w === 0) || (r === q + 1 && q % w === w - 1)) continue;
        label[r] = id;
        stack[top++] = r;
      }
    }
    parts.push({ id, n, cx: sx / n });
  }
  const five = parts.sort((p, q) => q.n - p.n).slice(0, 5).sort((p, q) => p.cx - q.cx);
  for (const [k, id] of ["sword", "axe", "spear", "bow", "staff"].entries()) {
    const mine = { data: Buffer.alloc(w * h * 4), w, h };
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let i = 0; i < w * h; i++) {
      if (label[i] !== five[k].id) continue;
      data.copy(mine.data, i * 4, i * 4, i * 4 + 4);
      const x = i % w, y = (i / w) | 0;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    const box = { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    const icon = await cutOut(mine, box, 30 / Math.max(box.w, box.h), 20);
    const out = sheet(32, 32);
    paste(out, icon, Math.round((32 - icon.w) / 2), Math.round((32 - icon.h) / 2));
    await save(out, `${OUT}/weapon-${id}.png`);
  }
  console.log("weapon icons", 5);
}

/**
 * a picture made on black, the black made clear (below `dark` in every channel) and the generator's mark too (in
 * the bottom-right corner: given as fractions of the picture, x from, y from, y to)
 */
async function onBlack(file, dark, mark = [0.8, 0.89, 0.96]) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  for (let i = 0; i < w * h; i++) {
    const x = i % w;
    const y = Math.floor(i / w);
    const clear = Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < dark;
    const signed = x > w * mark[0] && y > h * mark[1] && y < h * mark[2];
    data[i * 4 + 3] = clear || signed ? 0 : 255;
  }
  return { data, w, h };
}
/**
 * the box round everything in cell (c, r) of a picture cut into cols × rows: by its blobs, or (`strict`, when the
 * frames overflow the grid or their sparks reach the next) by the pixels between the edges given, per row its top
 * and bottom and its columns' edges
 */
function cellsOf(img, cols, rows, strict = null) {
  const cw = img.w / cols;
  const ch = img.h / rows;
  if (strict)
    return (c, r) => {
      let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
      const [top, bottom] = strict.rows[r];
      const xs = strict.cols[r];
      for (let y = top; y < bottom; y++)
        for (let x = xs[c]; x < xs[c + 1]; x++) {
          if (!img.data[(y * img.w + x) * 4 + 3]) continue;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
      return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    };
  const all = blobs(img, 6, 60);
  return (c, r) => {
    const mine = all.filter((b) => Math.floor(b.cx / cw) === c && Math.floor(b.cy / ch) === r);
    const x0 = Math.min(...mine.map((b) => b.x0));
    const y0 = Math.min(...mine.map((b) => b.y0));
    const x1 = Math.max(...mine.map((b) => b.x1));
    const y1 = Math.max(...mine.map((b) => b.y1));
    return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };
}

/* ---- the dragon: a 4 × 3 grid on black */
{
  const img = await onBlack(`${SRC}/dragon.webp`, 34);
  const cell = cellsOf(img, 4, 3);
  // the head about 24 map pixels across, standing on its neck; a ring about 13 across; the parts at the ring's scale
  const heads = [0, 1, 2, 3].map((c) => cell(c, 0));
  const hf = 48 / Math.max(...heads.map((b) => b.w));
  const head = [];
  for (const b of heads) {
    const sp = await cutOut(img, b, hf, 24);
    head.push(frame(sp, sp.w * 0.3, sp.h * 0.68));
  }
  const ring = cell(0, 1);
  const rf = 26 / ring.w;
  const part = async (c, ax, ay, colours, ink = true) => {
    const sp = await cutOut(img, cell(c, 1), rf, colours, ink);
    return [frame(sp, sp.w * ax, sp.h * ay)];
  };
  const body = await part(0, 0.5, 0.5, 16);
  // the finned ring stands on its ring's middle: the fin rises above
  const finBox = cell(1, 1);
  const fin = await part(1, 0.5, 1 - (ring.h / finBox.h) * 0.5, 16);
  const tail = await part(2, 0.9, 0.62, 18);
  const pearlBox = cell(3, 1);
  const pearlSp = await cutOut(img, pearlBox, 22 / pearlBox.w, 14, false);
  const summons = [0, 1, 2, 3].map((c) => cell(c, 2));
  const sf = 150 / Math.max(...summons.map((b) => b.w));
  const summon = [];
  for (const b of summons) {
    const sp = await cutOut(img, b, sf, 18, false);
    summon.push(frame(sp, sp.w / 2, sp.h / 2));
  }
  atlas.dragon = await pack("dragon", [
    ["head", head],
    ["body", body],
    ["fin", fin],
    ["tail", tail],
    ["pearl", [frame(pearlSp, pearlSp.w / 2, pearlSp.h / 2)]],
    ["summon", summon],
  ]);
}

/* ---- the storm: a 4 × 3 grid on black (its cloud a deep navy, so only the blackest is clear) */
{
  const img = await onBlack(`${SRC}/storm.webp`, 20);
  // the edges between the frames, where the picture is empty (or, between the two strikes, nearly)
  const cell = cellsOf(img, 4, 3, {
    rows: [[0, 385], [385, 887], [887, 1200]],
    cols: [
      [0, 325, 718, 1155, 1600],
      [0, 318, 715, 1198, 1600],
      [0, 326, 728, 1167, 1600],
    ],
  });
  // per row: its name, how big its largest frame becomes (sprite pixels, across; the pillar, down), where it stands
  const ROWS = [
    ["cloud", 140, "middle", 20],
    ["pillar", 190, "foot", 16],
    ["impact", 110, "middle", 16],
  ];
  const rows = [];
  for (const [r, [id, size, stand, colours]] of ROWS.entries()) {
    const boxes = [0, 1, 2, 3].map((c) => cell(c, r));
    const f = size / Math.max(...boxes.map((b) => (id === "pillar" ? b.h : b.w)));
    const frames = [];
    for (const b of boxes) {
      const sp = await cutOut(img, b, f, colours, false);
      frames.push(stand === "foot" ? frame(sp, sp.w / 2, sp.h) : frame(sp, sp.w / 2, sp.h / 2));
    }
    rows.push([id, frames]);
  }
  atlas.storm = await pack("storm", rows);
}

/* ---- the skill buttons' icons: five in a row, each about 40 pixels in an 80 square (shown at half) */
{
  const img = await onBlack(`${SRC}/skill-icons.webp`, 24, [0.8, 0.85, 0.99]);
  const cell = cellsOf(img, 5, 1);
  for (const [c, id] of ["dragon", "fireball", "frost", "storm", "dash"].entries()) {
    const b = cell(c, 0);
    const icon = await cutOut(img, b, 76 / Math.max(b.w, b.h), 32, false);
    const out = sheet(80, 80);
    paste(out, icon, Math.round((80 - icon.w) / 2), Math.round((80 - icon.h) / 2));
    await save(out, `${OUT}/skill-${id}.png`);
  }
  console.log("skill icons", 5);
}

/* ---- the ground: the clearing over map (0,0)..(960,640), snapped to one pixel a map pixel in a small palette (so it
   shows crisp at any whole zoom), a little calmer in colour, edged by its own mirror */
{
  const src = `${SRC}/arena.webp`;
  // the generator's mark in the bottom-right trees, covered by the leaves just below it
  const patch = await sharp(src).extract({ left: 1590, top: 1212, width: 280, height: 58 }).toBuffer();
  const clean = await sharp(src).composite([{ input: patch, left: 1590, top: 1154 }]).toBuffer();
  const edge = 40;
  const snapped = await sharp(clean)
    .resize(960, 640, { kernel: "lanczos3" })
    .modulate({ saturation: 0.85, brightness: 0.94 })
    .png({ palette: true, colours: 96, dither: 0 })
    .toBuffer();
  await sharp(snapped)
    .extend({ top: edge, bottom: edge, left: edge, right: edge, extendWith: "mirror" })
    .webp({ lossless: true, effort: 6 })
    .toFile(`${OUT}/arena.webp`);
  atlas.arena = { x: -edge, y: -edge, w: 960 + 2 * edge, h: 640 + 2 * edge };
  console.log("arena", atlas.arena);
}

writeFileSync(
  "src/components/battle/battle-sheets.ts",
  `/** Where each frame sits in public/battle, written by scripts/battle-sprites.mjs: do not edit by hand. Per frame [x, y, w, h, ax, ay] in sprite pixels (two to a map pixel), (ax, ay) the point it stands on; the arena in map pixels. */\nexport const BATTLE_SHEETS = ${JSON.stringify(atlas)} as const;\n`,
);
