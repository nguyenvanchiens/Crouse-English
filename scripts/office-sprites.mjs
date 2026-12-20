/**
 * The office's drawn art, from art/farm-src into public/farm. Kept apart from the other sprite scripts so the
 * rest of the farm's sprites are not made again.
 *
 *   node scripts/office-sprites.mjs
 *
 * office.png: the dev office in the north clearing, at twice the map's resolution like the other buildings.
 */
import { blobs, load, outline, quantize, report, save, shrink } from "./sprite-kit.mjs";

const SRC = "art/farm-src";
const OUT = "public/farm";

// 72 map pixels across (its lot is 64), standing on the lot's foot
const img = await load(`${SRC}/office.png`);
const b = blobs(img, 30, 5000).sort((p, q) => q.w * q.h - p.w * p.h)[0];
report("office", [[b]]);
const office = outline(quantize(await shrink(img, b, 144, (b.h * 144) / b.w), 48));
await save(office, `${OUT}/office.png`);
console.log("done", office.w, office.h);
