/**
 * The farmhouse kitchen's picture, from art/farm-src into public/farm: made smaller for the head of the kitchen.
 *
 *   node scripts/kitchen-art.mjs
 */
import sharp from "sharp";

await sharp("art/farm-src/kitchen-raw-1.webp").resize(960, 480, { kernel: "lanczos3" }).webp({ quality: 84 }).toFile("public/farm/kitchen.webp");
console.log("kitchen 960x480");
