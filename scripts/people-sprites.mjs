/**
 * The farm's people, each drawn on their own (art/farm-src/people/<id>.webp, made from the farmer's sheet as a
 * template: facing down, up, left, right × standing then four walking steps, on magenta), into one sheet:
 * public/farm/people.png, a band of three rows for each person (down, up, left; the game mirrors left for
 * right, which also keeps the generator's mark off the last row), five frames a row, feet on one line. Their
 * order and the cell's size go to src/components/farm/people-sheet.ts.
 *
 *   node scripts/people-sprites.mjs
 */
import sharp from "sharp";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { blobsOf, finish, grid, paste, prepare, report, save, sheet, sized } from "./sprite-kit.mjs";

const SRC = "art/farm-src/people";
const TMP = "art/farm-src/people/.tmp";
/** the villagers by their ids, then the customers */
const IDS = ["anna", "ben", "mia", "leo", "sara", "tom", "elder", "lady", "teen", "suit"];

/**
 * The magenta round the people is cleared by the sprite kit as any pink is; a pink inside a person (a dress,
 * a ribbon) is not background, so it is nudged off pink first: only pink reached from the picture's edge,
 * through pink, stays pink.
 */
async function keepInnerPink(src, dst) {
  const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const pink = (i) => data[i * 4] > 120 && data[i * 4 + 2] > 120 && data[i * 4 + 1] < Math.min(data[i * 4], data[i * 4 + 2]) - 50;
  const outside = new Uint8Array(w * h);
  const todo = [];
  for (let x = 0; x < w; x++) todo.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) todo.push(y * w, y * w + w - 1);
  while (todo.length) {
    const i = todo.pop();
    if (outside[i] || !pink(i)) continue;
    outside[i] = 1;
    const x = i % w;
    if (x > 0) todo.push(i - 1);
    if (x < w - 1) todo.push(i + 1);
    if (i >= w) todo.push(i - w);
    if (i < w * (h - 1)) todo.push(i + w);
  }
  for (let i = 0; i < w * h; i++) if (!outside[i] && pink(i)) data[i * 4 + 1] = Math.min(data[i * 4], data[i * 4 + 2]) - 49;
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toFile(dst);
}

mkdirSync(TMP, { recursive: true });
const cut = [];
for (const id of IDS) {
  const png = `${TMP}/${id}.png`;
  await keepInnerPink(`${SRC}/${id}.webp`, png);
  const p = await prepare(png);
  const rows = grid(blobsOf(p, 6, 400));
  report(id, rows);
  if (rows.length < 3 || rows.slice(0, 3).some((r) => r.length < 5)) throw new Error(`${id}: expected 3 rows of 5 frames`);
  // their true pixels are about 40 tall, as the farmer's: 20 map pixels
  const f = p.unit === 1 ? 40 / rows[0][0].h : 1;
  const frames = [];
  for (const row of rows.slice(0, 3)) {
    const line = [];
    for (const b of row.slice(0, 5)) line.push(await sized(p.img, b, b.w * f, b.h * f));
    frames.push(line);
  }
  cut.push(frames);
}
rmSync(TMP, { recursive: true, force: true });

const all = cut.flat(2);
const cw = Math.max(...all.map((s) => s.w)) + 2;
const ch = Math.max(...all.map((s) => s.h)) + 1;
// each person's colours reduced on their own, so one's palette never bends another's
const out = sheet(cw * 5, ch * 3 * IDS.length);
for (const [k, frames] of cut.entries()) {
  const band = sheet(cw * 5, ch * 3);
  frames.forEach((line, r) => line.forEach((s, c) => paste(band, s, c * cw + Math.round((cw - s.w) / 2), r * ch + ch - 1 - s.h)));
  paste(out, await finish(band, 32), 0, k * ch * 3);
}
await save(out, "public/farm/people.png");
writeFileSync(
  "src/components/farm/people-sheet.ts",
  `/** The farm's people in public/farm/people.png, written by scripts/people-sprites.mjs: do not edit by hand. Three rows each (down, up, left), five frames a row; sprite pixels, two to a map pixel. */\nexport const PEOPLE_SHEET = ${JSON.stringify({ cw, ch, ids: IDS })} as const;\n`,
);
console.log("people", cw, ch, out.w, out.h);
