/**
 * Cuts the weapons' skill icons out of AI-made sheets on a clear background (art/battle-src) into the buttons' icons,
 * public/battle/skill-<id>.png: 80 pixels square, each icon fitted to 76 and centred.
 *
 *   node scripts/skill-icon-sprites.mjs
 *
 * Each sheet is a grid of icons, read cell by cell (left to right, top to bottom); a cell named null is skipped.
 *
 * Then the skills' effects, from art/battle-src/skill-fx*.png (2 rows of 3 each), each into public/battle/fx-<id>.png at
 * its longest side's size (twice what the canvas draws), pointing right (the sword and the falling arrow down); the wave
 * is turned to lead with its curve.
 */
import { blobs, load, paste, quantize, save, sheet, shrink } from "./sprite-kit.mjs";

const SHEETS = [
  {
    file: "art/battle-src/skill-icons-2.png",
    rows: 4,
    cols: 4,
    ids: [null, null, null, null, null, "quake", "whirlwind", null, null, null, null, null, "slashwave", "axethrow", null, null],
  },
  {
    file: "art/battle-src/skill-icons-3.png",
    rows: 2,
    cols: 5,
    ids: ["swordrain", "titanchop", "thrust", "charge", "dragonfury", "multishot", "arrowrain", "icearrow", "phoenix", "meteor"],
  },
  {
    file: "art/battle-src/skill-fx-4.png",
    rows: 2,
    cols: 3,
    ids: ["flyswords", "fireaxes", null, null, null, null],
  },
];

/** the box of what is drawn inside a part of the picture */
function boxIn(img, x0, y0, x1, y1) {
  let bx0 = x1, by0 = y1, bx1 = -1, by1 = -1;
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      if (!img.data[(y * img.w + x) * 4 + 3]) continue;
      bx0 = Math.min(bx0, x);
      bx1 = Math.max(bx1, x);
      by0 = Math.min(by0, y);
      by1 = Math.max(by1, y);
    }
  return bx1 < 0 ? null : { x0: bx0, y0: by0, x1: bx1, y1: by1, w: bx1 - bx0 + 1, h: by1 - by0 + 1 };
}

/**
 * Each effect sheet (2 rows of 3) and, for each effect: its cell, its longest side, whether to mirror it, and whether to
 * turn its greenish fringe (left by the cut-out) gold.
 */
const FX = {
  "art/battle-src/skill-fx.png": [
    { id: "wave", cell: 0, size: 72, flip: true },
    { id: "axe", cell: 1, size: 48 },
    { id: "ice", cell: 2, size: 56 },
    { id: "phoenix", cell: 3, size: 120 },
    { id: "sword", cell: 4, size: 120 },
    { id: "bigaxe", cell: 5, size: 300 },
  ],
  "art/battle-src/skill-fx-2.png": [
    { id: "crack", cell: 1, size: 200 },
    { id: "flamering", cell: 3, size: 110 },
    { id: "meteor", cell: 5, size: 170 },
  ],
  "art/battle-src/skill-fx-3.png": [
    { id: "arrowdown", cell: 0, size: 56 },
    { id: "beam", cell: 1, size: 170 },
    { id: "gust", cell: 2, size: 110 },
    { id: "star", cell: 4, size: 100, gold: true },
    { id: "dust", cell: 5, size: 56 },
  ],
  "art/battle-src/skill-circles.png": [
    { id: "circle-sword", cell: 0, size: 240 },
    { id: "circle-fire", cell: 1, size: 240 },
    { id: "circle-dragon", cell: 2, size: 240 },
    { id: "circle-wind", cell: 3, size: 240 },
    { id: "circle-arcane", cell: 4, size: 240 },
    { id: "shock", cell: 5, size: 240 },
  ],
  "art/battle-src/skill-fx-4.png": [
    { id: "tornado", cell: 2, size: 120 },
    { id: "spikes", cell: 3, size: 110 },
    { id: "fireaxe", cell: 4, size: 64 },
    { id: "icicle", cell: 5, size: 64 },
  ],
};

function gild(img) {
  for (let i = 0; i < img.data.length; i += 4) {
    const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]];
    if (g > r + 8 && g > b) [img.data[i], img.data[i + 1], img.data[i + 2]] = [255, Math.min(230, g + 30), 80];
  }
}

function mirror(img) {
  const d = Buffer.from(img.data);
  for (let y = 0; y < img.h; y++)
    for (let x = 0; x < img.w; x++) {
      const a = (y * img.w + x) * 4;
      const b = (y * img.w + img.w - 1 - x) * 4;
      for (let k = 0; k < 4; k++) img.data[a + k] = d[b + k];
    }
}

for (const s of SHEETS) {
  let img;
  try {
    img = await load(s.file, { strict: true });
  } catch {
    console.log("no", s.file);
    continue;
  }
  const cw = img.w / s.cols;
  const ch = img.h / s.rows;
  for (const [k, id] of s.ids.entries()) {
    if (!id) continue;
    const c = k % s.cols;
    const r = Math.floor(k / s.cols);
    const b = boxIn(img, Math.round(c * cw), Math.round(r * ch), Math.round((c + 1) * cw), Math.round((r + 1) * ch));
    if (!b) throw new Error(`${s.file}: nothing in cell ${k}`);
    const f = 76 / Math.max(b.w, b.h);
    const icon = await shrink(img, b, b.w * f, b.h * f);
    quantize(icon, 32);
    const out = sheet(80, 80);
    paste(out, icon, Math.round((80 - icon.w) / 2), Math.round((80 - icon.h) / 2));
    await save(out, `public/battle/skill-${id}.png`);
    console.log(id, `${b.w}x${b.h}`);
  }
}

for (const [file, list] of Object.entries(FX)) {
  const fx = await load(file, { strict: true }).catch(() => null);
  if (!fx) {
    console.log("no", file);
    continue;
  }
  // the effects spill over the grid's lines, so each drawn piece goes to the cell its middle is in
  const cells = [];
  for (const p of blobs(fx, 6, 30)) {
    const k = Math.min(1, Math.floor((p.y0 + p.y1) / 2 / (fx.h / 2))) * 3 + Math.min(2, Math.floor((p.x0 + p.x1) / 2 / (fx.w / 3)));
    const b = cells[k];
    cells[k] = b ? { x0: Math.min(b.x0, p.x0), y0: Math.min(b.y0, p.y0), x1: Math.max(b.x1, p.x1), y1: Math.max(b.y1, p.y1) } : { ...p };
  }
  for (const e of list) {
    const c0 = cells[e.cell];
    const b = c0 && { ...c0, w: c0.x1 - c0.x0 + 1, h: c0.y1 - c0.y0 + 1 };
    if (!b) throw new Error(`${file}: nothing in cell ${e.cell}`);
    const f = e.size / Math.max(b.w, b.h);
    const img = await shrink(fx, b, b.w * f, b.h * f);
    if (e.gold) gild(img);
    quantize(img, 48);
    if (e.flip) mirror(img);
    await save(img, `public/battle/fx-${e.id}.png`);
    console.log("fx", e.id, `${img.w}x${img.h}`);
  }
}
