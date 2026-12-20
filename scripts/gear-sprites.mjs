/**
 * The armour and rings' icons, from art/battle-src/gear.webp (two rows of three, on magenta: leather armor, chain
 * mail, dragon scale armor; then the rings of power, wisdom and fortune) into public/battle/armor-<id>.png and
 * ring-<id>.png, 32 × 32 like the weapons' icons.
 *
 *   node scripts/gear-sprites.mjs
 */
import sharp from "sharp";
import { blobs, outline, paste, quantize, save, sheet, shrink } from "./sprite-kit.mjs";

const ROWS = [
  ["armor-leather", "armor-chain", "armor-dragon"],
  ["ring-power", "ring-wisdom", "ring-fortune"],
];
const { data, info } = await sharp("art/battle-src/gear.webp").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const w = info.width;
const h = info.height;
const at = (i) => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]];
for (let i = 0; i < w * h; i++) {
  const [r, g, b] = at(i);
  if (r > 190 && b > 190 && g < 90) data[i * 4 + 3] = 0;
}
// the magenta's soft edge, a few pixels in
for (let pass = 0; pass < 3; pass++) {
  const clear = [];
  for (let i = 0; i < w * h; i++) {
    if (!data[i * 4 + 3]) continue;
    const [r, g, b] = at(i);
    if (!(r > 150 && b > 150 && g < Math.min(r, b) - 60)) continue;
    const x = i % w;
    if ((x > 0 && !data[(i - 1) * 4 + 3]) || (x < w - 1 && !data[(i + 1) * 4 + 3]) || (i >= w && !data[(i - w) * 4 + 3]) || (i < w * (h - 1) && !data[(i + w) * 4 + 3])) clear.push(i);
  }
  for (const i of clear) data[i * 4 + 3] = 0;
}
const img = { data, w, h };
// the generator's mark in the bottom right corner is not an item
const found = blobs(img, 10, 60).filter((b) => !(b.x0 > w * 0.86 && b.y0 > h * 0.86));
const cw = w / 3;
const ch = h / 2;
for (let row = 0; row < 2; row++) {
  for (let col = 0; col < 3; col++) {
    const mine = found.filter((b) => b.cx >= col * cw && b.cx < (col + 1) * cw && b.cy >= row * ch && b.cy < (row + 1) * ch);
    if (!mine.length) throw new Error(`nothing at ${row},${col}`);
    const x0 = Math.min(...mine.map((b) => b.x0));
    const y0 = Math.min(...mine.map((b) => b.y0));
    const x1 = Math.max(...mine.map((b) => b.x1));
    const y1 = Math.max(...mine.map((b) => b.y1));
    const box = { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
    const k = 30 / Math.max(box.w, box.h);
    const icon = outline(quantize(await shrink(img, box, box.w * k, box.h * k), 24));
    const out = sheet(32, 32);
    paste(out, icon, Math.round((32 - icon.w) / 2), Math.round((32 - icon.h) / 2));
    await save(out, `public/battle/${ROWS[row][col]}.png`);
  }
}
console.log("done");
