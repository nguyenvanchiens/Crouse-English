/**
 * The Boss Tower's picture, from art/farm-src into public/battle: the generator's mark in the bottom right covered
 * with the ground beside it, then made smaller for the camp's tower card and the floor banners.
 *
 *   node scripts/tower-art.mjs
 */
import sharp from "sharp";

const src = "art/farm-src/tower-raw-1.webp";
const { width: w, height: h } = await sharp(src).metadata();
const box = { left: Math.round(w * 0.865), top: Math.round(h * 0.885), width: Math.round(w * 0.13), height: Math.round(h * 0.08) };
const patch = await sharp(src).extract({ ...box, left: box.left - box.width - 10 }).toBuffer();
// sharp resizes before it composites: the patch goes on first, in a pass of its own
const covered = await sharp(src).composite([{ input: patch, left: box.left, top: box.top }]).png().toBuffer();
await sharp(covered).resize(960, 480, { kernel: "lanczos3" }).webp({ quality: 86 }).toFile("public/battle/tower.webp");
console.log("tower 960x480");
