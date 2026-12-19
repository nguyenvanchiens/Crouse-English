/**
 * The fish ponds' drawn sprites, from art/farm-src (large AI-made pictures, background removed) into public/farm,
 * with their sizes in src/components/farm/pond-sheets.ts. Kept apart from farm-sprites.mjs so the rest of the
 * farm's sprites are not made again.
 *
 *   node scripts/pond-sprites.mjs
 *
 * fish-ponds.png: a fish pond and the ground staked out for one (ponds.png, side by side, each the width of a
 * pond's lot); pond-fish.png: tilapia, salmon and lobster, two swimming frames each, facing right (pond-fish.png,
 * one row each);
 * ice-box.png: the open ice box in the barn's corner (ice-box.png).
 *
 * Sprites are at twice the map's resolution, like the rest of the farm's.
 */
import { writeFileSync } from "node:fs";
import { blobs, finish, grid, load, outline, paste, quantize, report, save as put, sheet, shrink } from "./sprite-kit.mjs";

const SRC = "art/farm-src";
const OUT = "public/farm";
const save = (img, name) => put(img, `${OUT}/${name}.png`);
const cutOut = async (img, box, w, h, colours) => outline(quantize(await shrink(img, box, w, h), colours));

const sizes = {};

// the pond and its lot: as wide as a pond's place (52 map pixels), the lot just as wide
{
  const img = await load(`${SRC}/fish-ponds.png`, { strict: true });
  const boxes = grid(blobs(img, 30, 5000))[0].slice(0, 2);
  report("fish-ponds", [boxes]);
  const W = 108;
  const cells = [];
  for (const b of boxes) cells.push(await cutOut(img, b, W, (b.h * W) / b.w, 40));
  const h = Math.max(...cells.map((c) => c.h));
  const out = sheet(W * 2, h);
  cells.forEach((c, k) => paste(out, c, k * W, h - c.h));
  await save(out, "ponds");
  sizes.ponds = { w: W, h, pond: [0, h - cells[0].h, cells[0].w, cells[0].h], lot: [W, h - cells[1].h, cells[1].w, cells[1].h] };
}

// the fish: one size for all (a tilapia 40 sprite pixels long, 20 on the map), two frames each; their icons stay the
// ones drawn in code, which read better at 12 map pixels than these made smaller
{
  const img = await load(`${SRC}/pond-fish.png`, { strict: true });
  const rows = grid(blobs(img, 24, 3000)).map((r) => r.slice(0, 2));
  report("pond-fish", rows);
  const f = 40 / rows[0][0].w;
  const all = rows.flat();
  const cw = Math.max(...all.map((b) => Math.round(b.w * f))) + 2;
  const ch = Math.max(...all.map((b) => Math.round(b.h * f))) + 2;
  const out = sheet(cw * 2, ch * rows.length);
  for (const [r, row] of rows.entries())
    for (const [c, b] of row.entries()) {
      const s = await shrink(img, b, b.w * f, b.h * f);
      // the head kept in one place from frame to frame: the fish face right, so by the right edge
      paste(out, s, c * cw + cw - 1 - s.w, r * ch + Math.round((ch - s.h) / 2));
    }
  await save(await finish(out, 56), "pond-fish");
  sizes.fish = { cw, ch, ids: ["tilapia", "salmon", "lobster"] };
}

// the ice box: 32 map pixels across, just wider than its place in the barn
{
  const img = await load(`${SRC}/ice-box.png`, { strict: true });
  const b = blobs(img, 30, 5000)[0];
  report("ice-box", [[b]]);
  const W = 64;
  const s = await cutOut(img, b, W, (b.h * W) / b.w, 32);
  await save(s, "ice-box");
  sizes.ice = { w: s.w, h: s.h };
}

writeFileSync(
  "src/components/farm/pond-sheets.ts",
  `/** Sizes of the fish ponds' sprite sheets in public/farm, written by scripts/pond-sprites.mjs: do not edit by hand. Sprite pixels, two to a map pixel pond and lot: [x, y, w, h] on ponds.png. */\nexport const POND_SHEETS = ${JSON.stringify(sizes, null, 2)} as const;\n`,
);
console.log(sizes);
