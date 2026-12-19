/**
 * The signposts' drawn art, from art/farm-src/signpost.png (a wide blank board on two posts) into
 * public/farm/signpost.png, cut so a board can be made as wide as its words: its left end (with the nails), a
 * stretch of the middle (made as wide as needed), its right end, and a post with its grass; the board in two
 * kinds, with the seam between its two planks (for a name and a line under it) and without (for a name alone).
 * Where each piece is goes to src/components/farm/sign-sheet.ts. Twice the map's resolution, like the land's art.
 *
 *   node scripts/sign-sprites.mjs
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { blobs, paste, report, save, sheet, shrink } from "./sprite-kit.mjs";

const SRC = "art/farm-src/signpost.png";
/** the board's height on the sheet (14 map pixels) */
const BOARD_H = 28;

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const at = (x, y) => (y * W + x) * 4;
// the faint pixels, the magenta fringe and the purple shadow under it all made clear
for (let i = 0; i < W * H; i++) {
  const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
  if (a < 128 || (r > g + 25 && b > g + 20)) data[i * 4 + 3] = 0;
  else data[i * 4 + 3] = 255;
}
const img = { data, w: W, h: H };
const solid = (x, y) => data[at(x, y) + 3] > 0;

// the board: the rows down the middle until the gap above the shadow, the columns along its middle row
const mx = W >> 1;
let y0 = 0;
while (!solid(mx, y0)) y0++;
let y1 = y0;
while (solid(mx, y1 + 1)) y1++;
const midRow = (y0 + y1) >> 1;
let x0 = 0;
while (!solid(x0, midRow)) x0++;
let x1 = W - 1;
while (!solid(x1, midRow)) x1--;
// the seam between the planks: the dark rows about the board's middle
const lum = (x, y) => 0.3 * data[at(x, y)] + 0.59 * data[at(x, y) + 1] + 0.11 * data[at(x, y) + 2];
const seam = [];
for (let y = midRow - 30; y <= midRow + 30; y++) if (lum(mx, y) < 150) seam.push(y);
if (!seam.length) throw new Error("no seam found");
// with the shading either side of it
const s0 = Math.min(...seam) - 4;
const s1 = Math.max(...seam) + 4;
console.log("board", { x0, x1, y0, y1, seam: [s0, s1] });

// the board without its seam: the plank above copied down over it (the grain runs along, so it matches)
const plain = Buffer.from(data);
const n = s1 - s0 + 1;
for (let y = s0; y <= s1; y++) data.copy(plain, at(0, y), at(0, y - n - 2), at(0, y - n - 2) + W * 4);
const plainImg = { data: plain, w: W, h: H };

// the pieces, in the picture's pixels: the ends just past the nails, a stretch from the middle
const bw = x1 - x0 + 1;
const capW = Math.round(bw * 0.075);
const ends = {
  left: { x0, y0, x1: x0 + capW - 1, y1 },
  mid: { x0: mx - 60, y0, x1: mx + 59, y1 },
  right: { x0: x1 - capW + 1, y0, x1, y1 },
};
const box = (b) => ({ ...b, w: b.x1 - b.x0 + 1, h: b.y1 - b.y0 + 1 });
const k = BOARD_H / (y1 - y0 + 1);
const made = {};
for (const [name, b] of Object.entries(ends)) {
  made[`${name}Seam`] = await shrink(img, box(b), box(b).w * k, BOARD_H);
  made[name] = await shrink(plainImg, box(b), box(b).w * k, BOARD_H);
}
// a post with its grass: the left one, from under the board down
const below = { data: Buffer.from(data), w: W, h: H };
for (let y = 0; y <= y1; y++) below.data.fill(0, at(0, y), at(0, y) + W * 4);
// the dark specks of the shadow's rim: dark pixels with nothing but dark or clear within two pixels (a post's or
// a blade's outline lies against its colour)
const bd = below.data;
const dark = (x, y) => Math.max(bd[at(x, y)], bd[at(x, y) + 1], bd[at(x, y) + 2]) < 60;
const specks = [];
for (let y = y1 + 1; y < H; y++)
  for (let x = 0; x < W; x++) {
    if (!bd[at(x, y) + 3] || !dark(x, y)) continue;
    let near = false;
    for (let dy = -2; dy <= 2 && !near; dy++)
      for (let dx = -2; dx <= 2 && !near; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny > y1 && nx < W && ny < H && bd[at(nx, ny) + 3] && !dark(nx, ny)) near = true;
      }
    if (!near) specks.push(at(x, y) + 3);
  }
for (const i of specks) bd[i] = 0;
const posts = blobs(below, 20, 2000).sort((a, b) => a.cx - b.cx);
report("posts", [posts]);
if (posts.length !== 2) throw new Error(`expected two posts, found ${posts.length}`);
made.post = await shrink(below, posts[0], posts[0].w * k, posts[0].h * k);
// where the post stands on the board, as a share of the board's width from its end
const postAt = (posts[0].cx - x0) / bw;

const order = ["left", "mid", "right", "leftSeam", "midSeam", "rightSeam", "post"];
const rects = {};
let x = 0;
for (const id of order) {
  rects[id] = [x, 0, made[id].w, made[id].h];
  x += made[id].w + 2;
}
const out = sheet(x, Math.max(...order.map((id) => made[id].h)));
for (const id of order) paste(out, made[id], rects[id][0], 0);
await save(out, "public/farm/signpost.png");

const seamAt = ((s0 + s1) / 2 - y0) * k;
writeFileSync(
  "src/components/farm/sign-sheet.ts",
  `/** made by scripts/sign-sprites.mjs: where each piece of the signpost is on public/farm/signpost.png ([x, y, w, h],\n * twice the map's resolution), the seam's height down the board and the post's place along it (as a share of its width) */\nexport const SIGN_SHEET = ${JSON.stringify({ pieces: rects, seam: +seamAt.toFixed(2), postAt: +postAt.toFixed(3) })} as const;\n`,
);
console.log("done", rects, seamAt, postAt);
