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
 * The land (land.png, from soil, pens, pond and nature): the plots (dry, watered, still wild), a pen and the
 * ground staked out for one, the lake with its jetty, and the trees, bushes, rocks, flowers, signs, hay and
 * scarecrow; where each sits goes in LAND, [x, y, w, h, ax, ay] with (ax, ay) the point it stands on.
 *
 * The village (village-houses, orchard-houses, village-lot): five cottages, one for each villager (three by the
 * road, two by the orchard), and the staked-out lot waiting for the next; in LAND (cottage, lot). The way into
 * the Monster Wood (wood-gate): a gate of logs at the road's east end; in LAND (gate).
 *
 * The barn's inside: barn-room.webp (the room, at two pixels a map pixel, the generator's mark painted out),
 * its wall shelf and floor crate in LAND (shelf), the fruit baskets by the door in LAND (basket), and the egg,
 * wool, milk, honey and the orchard's fruit as 12 × 12 icons (goods.png, from barn-goods and fruit-icons).
 *
 * The sprites are made at twice the map's resolution: the game draws each sprite pixel as half a map pixel,
 * on whole screen pixels, so the characters keep their faces.
 */
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { blobs, blobsOf, finish, grid, load, outline, paste, prepare as prep, quantize, report, save as put, sheet, shrink, sized } from "./sprite-kit.mjs";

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

/* ---- the land: one sheet of everything on the ground, its frames in an atlas */

const land = {};

/** a sprite cut out at a size, its colours reduced and its edge outlined */
async function cutOut(img, box, w, h, colours) {
  const s = await shrink(img, box, w, h);
  return outline(quantize(s, colours));
}

/** where a thing stands: the middle of the bottom of what is drawn (a tree's trunk, a post) */
function footX(img, b) {
  let sum = 0;
  let n = 0;
  for (let y = Math.round(b.y1 - Math.max(2, b.h * 0.06)); y <= b.y1; y++)
    for (let x = b.x0; x <= b.x1; x++)
      if (img.data[(y * img.w + x) * 4 + 3]) {
        sum += x;
        n++;
      }
  return n ? sum / n - b.x0 : b.w / 2;
}

/** a box cut down to the opaque pixels in it */
function tight(img, b) {
  let x0 = b.x1, y0 = b.y1, x1 = b.x0, y1 = b.y0;
  for (let y = b.y0; y <= b.y1; y++)
    for (let x = b.x0; x <= b.x1; x++)
      if (img.data[(y * img.w + x) * 4 + 3]) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
  return { x0, y0, x1, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** two things drawn touching, split at the thinnest column in the middle part of their box */
function split(img, b) {
  let best = b.x0, least = Infinity;
  for (let x = Math.round(b.x0 + b.w * 0.3); x <= b.x0 + b.w * 0.6; x++) {
    let n = 0;
    for (let y = b.y0; y <= b.y1; y++) if (img.data[(y * img.w + x) * 4 + 3]) n++;
    if (n < least) { least = n; best = x; }
  }
  return [tight(img, { ...b, x1: best - 1 }), tight(img, { ...b, x0: best + 1 })];
}

const item = (img, ax, ay) => ({ img, ax: Math.round(ax), ay: Math.round(ay) });

async function landSheet() {
  const rows = [];
  // plots: dry, watered, wild; 34 map pixels square, so the planks sit just round the 32 of a plot
  {
    const img = await load(`${SRC}/soil.png`, { strict: true });
    const boxes = grid(blobs(img, 30, 5000))[0];
    report("soil", [boxes]);
    const plot = [];
    for (const b of boxes.slice(0, 3)) plot.push(item(await cutOut(img, b, 68, 68, 32), 0, 0));
    rows.push(["plot", plot]);
  }
  // a pen and the ground staked out for one: 58 map pixels across, fence posts and all
  {
    const img = await load(`${SRC}/pens.png`, { strict: true });
    const boxes = grid(blobs(img, 30, 5000))[0];
    report("pens", [boxes]);
    const pen = [];
    for (const b of boxes.slice(0, 2)) {
      const w = 116;
      pen.push(item(await cutOut(img, b, w, (b.h * w) / b.w, 40), 0, 0));
    }
    rows.push(["pen", pen]);
  }
  // the lake: sized so its water is the lake's 124 map pixels across; the water's and the jetty's boxes are told
  {
    const img = await load(`${SRC}/pond.png`, { strict: true });
    const b = blobs(img, 30, 5000).sort((p, q) => q.n - p.n)[0];
    // the water: the blue joined to the middle of the lake, lily pads and the jetty's shadow counted in by rows
    const isWater = (q) => {
      const i = q * 4;
      return img.data[i + 3] && img.data[i + 2] > 140 && img.data[i + 2] > img.data[i] + 50 && img.data[i + 2] > img.data[i + 1] + 10;
    };
    const seen = new Uint8Array(img.w * img.h);
    let start = Math.round(b.cy + b.h * 0.15) * img.w + Math.round(b.x0 + b.w * 0.5);
    while (!isWater(start)) start += 1;
    const stack = [start];
    seen[start] = 1;
    let wx0 = img.w, wx1 = 0, wy0 = img.h, wy1 = 0;
    while (stack.length) {
      const q = stack.pop();
      const x = q % img.w, y = (q / img.w) | 0;
      wx0 = Math.min(wx0, x); wx1 = Math.max(wx1, x); wy0 = Math.min(wy0, y); wy1 = Math.max(wy1, y);
      for (const r of [q - 1, q + 1, q - img.w, q + img.w]) if (!seen[r] && isWater(r)) { seen[r] = 1; stack.push(r); }
    }
    const f = 248 / (wx1 - wx0 + 1);
    const s = await cutOut(img, b, b.w * f, b.h * f, 48);
    const map = (v, o) => Math.round(((v - o) * f) / 2);
    console.log("pond", `${s.w}x${s.h}`, "water (map px in the sprite)", { x: map(wx0, b.x0), y: map(wy0, b.y0), w: map(wx1, wx0), h: map(wy1, wy0) });
    rows.push(["pond", [item(s, 0, 0)]]);
  }
  // nature: each thing to its own height (map pixels), standing on the middle of its foot
  {
    const img = await load(`${SRC}/nature.png`, { strict: true });
    const lines = grid(blobs(img, 3, 800));
    const last = lines[2];
    const merged = last.pop();
    last.push(...split(img, merged));
    report("nature", lines);
    const names = [
      ["oak", 46], ["oak", 46], ["pine", 48], ["pine", 44], ["apple", 44],
      ["bush", 14], ["bush", 15], ["rock", 13], ["rock", 7], ["stump", 12], ["flowers", 12],
      ["flowers", 11], ["grass", 9], ["grass", 11], ["sign", 24], ["signpost", 22], ["hay", 12], ["scarecrow", 26],
    ];
    const all = lines.flat();
    const byName = new Map();
    for (const [k, [id, h]] of names.entries()) {
      const b = all[k];
      const f = (h * 2) / b.h;
      const s = await cutOut(img, b, b.w * f, h * 2, id === "oak" || id === "pine" || id === "apple" ? 32 : 24);
      const list = byName.get(id) ?? [];
      list.push(item(s, footX(img, b) * f, s.h));
      byName.set(id, list);
    }
    rows.push(...byName);
  }
  // the barn's wall shelf (46 map pixels long) and floor crate (54)
  {
    const img = await load(`${SRC}/barn-shelves.png`, { strict: true });
    const boxes = grid(blobs(img, 30, 5000))[0];
    report("barn-shelves", [boxes]);
    const shelf = [];
    for (const [k, w] of [92, 108].entries()) {
      const b = boxes[k];
      shelf.push(item(await cutOut(img, b, w, (b.h * w) / b.w, 24), 0, 0));
    }
    rows.push(["shelf", shelf]);
  }
  // the village: three cottages (58 map pixels across, standing on the middle of their foot) and the lot
  // waiting for one (56 across)
  {
    const img = await load(`${SRC}/village-houses.png`, { strict: true });
    const boxes = grid(blobs(img, 30, 5000))[0];
    report("village-houses", [boxes]);
    const cottage = [];
    for (const b of boxes.slice(0, 3)) {
      const w = 116;
      const s = await cutOut(img, b, w, (b.h * w) / b.w, 32);
      cottage.push(item(s, s.w / 2, s.h));
    }
    // the orchard's two, after the road's
    const orchard = await load(`${SRC}/orchard-houses.png`, { strict: true });
    const more = grid(blobs(orchard, 30, 5000))[0];
    report("orchard-houses", [more]);
    for (const b of more.slice(0, 2)) {
      const w = 116;
      const s = await cutOut(orchard, b, w, (b.h * w) / b.w, 32);
      cottage.push(item(s, s.w / 2, s.h));
    }
    rows.push(["cottage", cottage]);
    const lotImg = await load(`${SRC}/village-lot.png`, { strict: true });
    const lb = blobs(lotImg, 30, 5000).sort((p, q) => q.n - p.n)[0];
    const w = 112;
    rows.push(["lot", [item(await cutOut(lotImg, lb, w, (lb.h * w) / lb.w, 24), 0, 0)]]);
  }
  // a fruit basket in the barn (30 map pixels across)
  {
    const img = await load(`${SRC}/fruit-baskets.png`, { strict: true });
    const boxes = grid(blobs(img, 30, 5000))[0];
    report("fruit-baskets", [boxes]);
    const b = boxes[0];
    const w = 60;
    rows.push(["basket", [item(await cutOut(img, b, w, (b.h * w) / b.w, 24), 0, 0)]]);
  }
  // the gate into the Monster Wood: 64 map pixels across, standing on the middle of its foot
  {
    const img = await load(`${SRC}/wood-gate.png`, { strict: true });
    const b = blobs(img, 60, 5000).sort((p, q) => q.n - p.n)[0];
    report("wood-gate", [[b]]);
    const w = 128;
    const s = await cutOut(img, b, w, (b.h * w) / b.w, 40);
    rows.push(["gate", [item(s, s.w / 2, s.h)]]);
  }
  // in rows on one sheet
  let y = 0;
  let width = 0;
  const placed = [];
  for (const [id, frames] of rows) {
    let x = 0;
    let rh = 0;
    land[id] = frames.map((f) => {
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
  await save(out, "land");
  console.log("land", `${width}x${y}`, Object.entries(land).map(([k, v]) => `${k}:${v.map((r) => `${r[2]}x${r[3]}`).join(",")}`).join(" "));
}

/** the barn's room, 208 × 144 map pixels at two pixels each: the picture fitted to the room's height, its sides trimmed */
async function barnRoom() {
  const src = `${SRC}/barn-room.webp`;
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  // the generator's mark, bottom right over the hay: its pale, grey pixels filled in from round them
  const box = { x0: 1590, y0: 1150, x1: 1865, y1: 1218 };
  const mark = new Uint8Array(w * info.height);
  for (let y = box.y0; y <= box.y1; y++)
    for (let x = box.x0; x <= box.x1; x++) {
      const i = (y * w + x) * 3;
      const mx = Math.max(data[i], data[i + 1], data[i + 2]);
      const mn = Math.min(data[i], data[i + 1], data[i + 2]);
      if (mx > 110 && (mx - mn) / mx < 0.42) mark[y * w + x] = 1;
    }
  // grow the mark a little, so its soft edge goes too
  const grown = mark.slice();
  for (let y = box.y0; y <= box.y1; y++)
    for (let x = box.x0; x <= box.x1; x++)
      if (mark[y * w + x]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) grown[(y + dy) * w + x + dx] = 1;
  let left = grown.reduce((a, v) => a + v, 0);
  while (left) {
    const fill = [];
    for (let y = box.y0 - 3; y <= box.y1 + 3; y++)
      for (let x = box.x0 - 3; x <= box.x1 + 3; x++) {
        const q = y * w + x;
        if (!grown[q]) continue;
        let r = 0, g = 0, b = 0, n = 0;
        for (const o of [q - 1, q + 1, q - w, q + w]) if (!grown[o]) { r += data[o * 3]; g += data[o * 3 + 1]; b += data[o * 3 + 2]; n++; }
        if (n) fill.push([q, r / n, g / n, b / n]);
      }
    for (const [q, r, g, b] of fill) { data[q * 3] = r; data[q * 3 + 1] = g; data[q * 3 + 2] = b; grown[q] = 0; }
    left -= fill.length;
    if (!fill.length) break;
  }
  const H = 288;
  const W = Math.round((w * H) / info.height);
  await sharp(data, { raw: { width: w, height: info.height, channels: 3 } })
    .resize(W, H, { kernel: "lanczos3" })
    .extract({ left: Math.round((W - 416) / 2), top: 0, width: 416, height: H })
    .sharpen({ sigma: 0.6 })
    .webp({ quality: 90 })
    .toFile(`${OUT}/barn-room.webp`);
  console.log("barn-room", `416x${H}`, `(from ${W}, trimmed ${(W - 416) / 2} each side)`);
}

/** the animals' goods and the orchard's fruit as 12 × 12 icons at the map's own size, like the crops' */
async function goods() {
  const img = await load(`${SRC}/barn-goods.png`, { strict: true });
  const row = grid(blobs(img, 30, 2000))[0].slice(0, 4);
  report("barn-goods", [row]);
  const fruitImg = await load(`${SRC}/fruit-icons.png`, { strict: true });
  const fruit = grid(blobs(fruitImg, 30, 2000))[0].slice(0, 4);
  report("fruit-icons", [fruit]);
  const all = [...row.map((b) => [img, b]), ...fruit.map((b) => [fruitImg, b])];
  const iw = 12;
  const out = sheet(iw, iw * all.length);
  for (const [r, [from, b]] of all.entries()) {
    const k = iw / Math.max(b.w, b.h);
    const s = await shrink(from, b, b.w * k, b.h * k);
    paste(out, s, Math.round((iw - s.w) / 2), r * iw + iw - s.h);
  }
  await save(await finish(out, 24), "goods");
  sizes.goods = { icon: iw, ids: ["egg", "wool", "milk", "honey", "apple", "orange", "lemon", "peach"] };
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
  await landSheet();
  await barnRoom();
  await goods();
}
if (!dry) {
  writeFileSync(
    "src/components/farm/farm-sheets.ts",
    `/** Sizes of the sprite sheets in public/farm, written by scripts/farm-sprites.mjs: do not edit by hand. Sprite pixels, two to a map pixel (the crop icons and the mascot are at their own size). */\nexport const SHEETS = ${JSON.stringify(sizes, null, 2)} as const;\n\n/** The land's frames on land.png: [x, y, w, h, ax, ay] in sprite pixels, (ax, ay) the point each stands on. */\nexport const LAND = ${JSON.stringify(land)} as const;\n`,
  );
  console.log(sizes);
}
