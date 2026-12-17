/**
 * The farm's pixel art, drawn in code: each sprite is rows of palette letters ("." is clear), turned into a
 * small canvas once and outlined automatically. All the art here is original to this site.
 */
import { LOOK_OPTIONS } from "@/content/farm";
import type { Look } from "@/lib/farm";

export const INK = "#1f1b2e";

const BASE: Record<string, string> = {
  x: "#ffffff",
  z: "#c9ccd6",
  Z: "#9a9eab",
  K: "#2a2733",
  k: INK,
  L: "#3c9a3a",
  M: "#6fc64b",
  y: "#f0cf5c",
  Y: "#c9a23c",
  o: "#f28a2e",
  O: "#c96a1c",
  r: "#e0453a",
  R: "#a8302a",
  p: "#c99a5b",
  q: "#9c7240",
  f: "#ffd23f",
  b: "#7a4a22",
  P: "#e8476a",
  u: "#f07f1e",
  U: "#c75f12",
  i: "#f4a3b4",
  n: "#b77a45",
  N: "#8a5a32",
  B: "#8fd3ff",
  W: "#f3e3c3",
  g: "#58b448",
  e: "#3b2a20",
};

/* ---- plants (drawn four to a plot) */
const SPROUT_A = ["........", "........", "...M....", "..MLM.M.", "...L.ML.", "...LL...", "...L....", "..qqq..."];
const SPROUT_B = ["..M..M..", ".MLM.LM.", "..LMLL..", "...LL...", ".M.L.M..", "MLML.LM.", "..LLL...", "...L....", "..qqq..."];
export const CROP_ART: Record<string, string[]> = {
  wheat: ["..y..y..y.", ".yYy.yYy.y", "..y.yYy.yY", "..L..y..y.", "..L..L..L.", ".LL.LL.LL.", "..L..L..L.", "..L..L..L."],
  carrot: ["..M.M.M...", "..LMLML...", "...LLL....", "...LL.....", "..oooo....", "..oOoo....", "...oo.....", "...o......"],
  corn: ["...y......", "..LyL.....", ".LMyLL....", "..LyML....", "..MyL.....", "...L......", "..LL......", "...L......"],
  tomato: ["...LML....", "..LMLLM...", ".LrLLMrL..", ".LLrrLLL..", "..LLLrrL..", "..rrLLL...", "...LLL....", "....L....."],
  potato: ["..M.M.....", ".MLMLM....", "..LLLL....", "...LL.....", ".pp.pp....", "ppqpppp...", ".pppqp...."],
  sunflower: ["..fff.....", ".ffbff....", ".fbbbf....", ".ffbff....", "..fff.....", "...L.M....", "...LML....", "...L......", "..LL......"],
  strawberry: ["..LML.....", ".LMLLM....", ".LPLLP....", "..LPPL....", ".PxP.L....", ".PPP......", "..L......."],
  pumpkin: ["....L.....", "...LM.....", ".uuUuuu...", "uuUuuUuu..", "uuUuuUuu..", ".uuUuuu..."],
};

/* ---- animals, facing right */
const ANIMAL_ART: Record<string, string[]> = {
  chicken: ["....rr....", "...xxxx...", "..xxkxxo..", "..xxxxx...", ".xxxxxxx..", "xxxxxxxxx.", "xxxzxxxx..", ".xxxxxx...", "..o..o...."],
  sheep: ["..xxxxxx....", ".xxxxxxxx...", "xxxxxxxxxzz.", "xxxxxxxxzkzz", "xxxxxxxxzzzz", ".xxxxxxx.zz.", "..K.K..K.K.."],
  cow: ["............zz", "xxKKxxxxxx.zKz", "xKKKxxxKxxxxxx", "xxxxxxKKKxxxii", "xxKxxxxxxxxxik", ".xxxxxxxxxxx..", ".K.K.....K.K.."],
  bee: ["..zz.zz.", "..zzzzz.", ".fKfKff.", "ffKfKfk.", ".fKfKf.."],
};

/* ---- little icons for speech bubbles */
export const ICON_ART: Record<string, string[]> = {
  egg: [".xx.", "xxxx", "xxxx", "xxxx", ".xx."],
  wool: [".zxz.", "zxzxz", "xzxzx", "zxzxz", ".zxz."],
  milk: [".zz.", ".xx.", "xBBx", "xxxx", "xxxx"],
  honey: [".nn.", "ffff", "fyyf", "ffff", "ffff"],
  drop: ["..B..", ".BBB.", "BBxBB", "BBBBB", ".BBB."],
  bang: ["rr", "rr", "rr", "..", "rr"],
};

/* ---- decorations */
const DECOR_ART: Record<string, string[]> = {
  tree: ["....MMMM....", "..MMLMMMMM..", ".MMLLMMLMMM.", "MMLMMMLLMMMM", "MLMMLMMMMLMM", ".MMMMLMMMMM.", "..MMMMMMMM..", ".....nn.....", ".....nn.....", "....NnnN...."],
  flowers: [".r...P...f.", "rfr.PfP.fbf", ".r...P...f.", ".L.L.L.L.L.", "LML.LML.LML"],
  scarecrow: ["...yyyy...", "..yyyyyy..", "...WWWW...", "...WkWk...", "...WWWW...", "nnnrrrrnnn", "...rrrr...", "...rrrr...", "....nn....", "....nn....", "....nn...."],
  dog: [".n........", "nnn.......", "nkn.nnnnn.", "nnnnnnnnnn", ".nnnnnnnn.", ".nn....nn.", ".N.....N.."],
};

/* ---- the farmer: down, up and right (left is right mirrored), two walking frames each */
const HEAD_DOWN = ["...HHHHHH...", "..HHHHHHHH..", "..HhFFFFhH..", "..HFkFFkFH..", "...FFFFFF...", "....FiiF...."];
const HEAD_UP = ["...HHHHHH...", "..HHHHHHHH..", "..HHHHHHHH..", "..HHHHHHHH..", "...HHHHHH...", "....FFFF...."];
const HEAD_RIGHT = ["...HHHHHH...", "..HHHHHHHH..", "..HHHHFFFH..", "..HHHFFFkF..", "...HFFFFFF..", "....FFFF...."];
const BODY = ["...CCCCCC...", "..CCCCCCCC..", "..FCCCCCCF..", "...CccccC...", "...TTTTTT..."];
const BODY_SIDE = ["....CCCC....", "...CCCCCC...", "...CCFCCC...", "...CccccC...", "....TTTT...."];
const LEGS = {
  a: ["...TT..TT...", "...TT..TT...", "...SS..SS..."],
  b: ["...TT...TT..", "..TT....TT..", "..SS.....SS."],
  c: ["..TT...TT...", "..TT....TT..", ".SS.....SS.."],
  sa: ["....TTTT....", "....T..T....", "....S..S...."],
  sb: ["...TT..TT...", "...T....T...", "..SS....SS.."],
};
export const FARMER_ART = {
  down: [[...HEAD_DOWN, ...BODY, ...LEGS.a], [...HEAD_DOWN, ...BODY, ...LEGS.b], [...HEAD_DOWN, ...BODY, ...LEGS.a], [...HEAD_DOWN, ...BODY, ...LEGS.c]],
  up: [[...HEAD_UP, ...BODY, ...LEGS.a], [...HEAD_UP, ...BODY, ...LEGS.b], [...HEAD_UP, ...BODY, ...LEGS.a], [...HEAD_UP, ...BODY, ...LEGS.c]],
  right: [[...HEAD_RIGHT, ...BODY_SIDE, ...LEGS.sa], [...HEAD_RIGHT, ...BODY_SIDE, ...LEGS.sb], [...HEAD_RIGHT, ...BODY_SIDE, ...LEGS.sa], [...HEAD_RIGHT, ...BODY_SIDE, ...LEGS.sb]],
};
export type Facing = "down" | "up" | "left" | "right";

function farmerPalette(look: Look): Record<string, string> {
  const [, skin, skinShade] = LOOK_OPTIONS.skin[look.skin];
  const [, hair, hairShade] = LOOK_OPTIONS.hair[look.hair];
  const [, shirt, shirtShade] = LOOK_OPTIONS.shirt[look.shirt];
  const [, pants, pantsShade] = LOOK_OPTIONS.pants[look.pants];
  return { ...BASE, F: skin, i: skinShade, H: hair, h: hairShade, C: shirt, c: shirtShade, T: pants, t: pantsShade, S: "#3b2a20" };
}

/** Rows of letters to a canvas, with a 1px outline around the shape when asked. */
function makeSprite(rows: string[], palette: Record<string, string>, outline = true, flip = false): HTMLCanvasElement {
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const pad = outline ? 1 : 0;
  const c = document.createElement("canvas");
  c.width = w + pad * 2;
  c.height = h + pad * 2;
  const ctx = c.getContext("2d")!;
  const at = (x: number, y: number) => {
    const ch = rows[y]?.[flip ? w - 1 - x : x];
    return ch && ch !== "." ? palette[ch] : undefined;
  };
  if (outline) {
    ctx.fillStyle = INK;
    for (let y = -1; y <= h; y++)
      for (let x = -1; x <= w; x++) {
        if (at(x, y)) continue;
        if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) ctx.fillRect(x + pad, y + pad, 1, 1);
      }
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const col = at(x, y);
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x + pad, y + pad, 1, 1);
    }
  return c;
}

export interface Sprites {
  sproutA: HTMLCanvasElement;
  sproutB: HTMLCanvasElement;
  crops: Record<string, HTMLCanvasElement>;
  animals: Record<string, { right: HTMLCanvasElement; left: HTMLCanvasElement }>;
  icons: Record<string, HTMLCanvasElement>;
  decor: Record<string, HTMLCanvasElement>;
}

let shared: Sprites | null = null;

/** The sprites that never change, made once per page. */
export function sprites(): Sprites {
  if (shared) return shared;
  const map = <T,>(o: Record<string, string[]>, f: (rows: string[]) => T) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)])) as Record<string, T>;
  shared = {
    sproutA: makeSprite(SPROUT_A, BASE),
    sproutB: makeSprite(SPROUT_B, BASE),
    crops: map(CROP_ART, (r) => makeSprite(r, BASE)),
    animals: map(ANIMAL_ART, (r) => ({ right: makeSprite(r, BASE), left: makeSprite(r, BASE, true, true) })),
    icons: map(ICON_ART, (r) => makeSprite(r, BASE)),
    decor: map(DECOR_ART, (r) => makeSprite(r, BASE)),
  };
  return shared;
}

/** The farmer's frames in a look: four walking frames per facing. */
export function farmerSprites(look: Look): Record<Facing, HTMLCanvasElement[]> {
  const pal = farmerPalette(look);
  return {
    down: FARMER_ART.down.map((r) => makeSprite(r, pal)),
    up: FARMER_ART.up.map((r) => makeSprite(r, pal)),
    right: FARMER_ART.right.map((r) => makeSprite(r, pal)),
    left: FARMER_ART.right.map((r) => makeSprite(r, pal, true, true)),
  };
}

/* ---- ground and buildings, drawn with rectangles */

/** A cheap repeatable noise, so the grass speckles stay put from frame to frame. */
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The grass, paths and the field's border, drawn once into a canvas the size of the world. */
export function drawGround(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#86cf62";
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const n = hash(x, y);
      if (n > 0.93) {
        ctx.fillStyle = "#6fbd4f";
        ctx.fillRect(x, y, 1, 2);
      } else if (n < 0.03) {
        ctx.fillStyle = "#a6e07f";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  // the dirt path along the buildings and down between the field and the pens
  ctx.fillStyle = "#e3c58f";
  ctx.fillRect(0, 80, w, 14);
  ctx.fillRect(250, 80, 14, h - 80);
  ctx.fillStyle = "#d2b07a";
  for (let x = 0; x < w; x += 7) ctx.fillRect(x + (hash(x, 1) * 5) | 0, 82 + ((hash(x, 2) * 10) | 0), 2, 1);
  for (let y = 94; y < h; y += 7) ctx.fillRect(252 + ((hash(3, y) * 10) | 0), y, 1, 2);
  // a few flowers in the grass
  for (let k = 0; k < 40; k++) {
    const x = (hash(k, 9) * w) | 0;
    const y = (hash(9, k) * h) | 0;
    if (y > 76 && y < 96) continue;
    ctx.fillStyle = k % 3 ? "#ffffff" : "#ffd23f";
    ctx.fillRect(x, y, 1, 1);
  }
  return c;
}

const px = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

/** A roof: rows narrowing to the top, with a darker eave. */
function roof(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, shade: string) {
  for (let r = 0; r < h; r++) {
    const inset = Math.round(((h - 1 - r) / h) * (w / 2 - 4));
    px(ctx, INK, x + inset - 1, y + r, w - inset * 2 + 2, 1);
    px(ctx, r % 4 === 3 ? shade : color, x + inset, y + r, w - inset * 2, 1);
  }
  px(ctx, INK, x - 2, y + h, w + 4, 1);
  px(ctx, shade, x - 1, y + h - 2, w + 2, 2);
}

function walls(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, shade: string) {
  px(ctx, INK, x - 1, y, w + 2, h + 1);
  px(ctx, color, x, y, w, h);
  px(ctx, shade, x, y + h - 2, w, 2);
}

function windowAt(ctx: CanvasRenderingContext2D, x: number, y: number) {
  px(ctx, INK, x - 1, y - 1, 10, 9);
  px(ctx, "#8fd3ff", x, y, 8, 7);
  px(ctx, "#ffffff", x + 1, y + 1, 2, 2);
  px(ctx, INK, x + 4, y, 1, 7);
}

export function drawHome(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }) {
  walls(ctx, r.x + 4, r.y + 26, r.w - 8, r.h - 26, "#f3e3c3", "#d8c29b");
  roof(ctx, r.x, r.y, r.w, 28, "#d9534a", "#a83a32");
  px(ctx, INK, r.x + r.w / 2 - 6, r.y + r.h - 19, 12, 19);
  px(ctx, "#8a5a32", r.x + r.w / 2 - 5, r.y + r.h - 18, 10, 18);
  px(ctx, "#ffd23f", r.x + r.w / 2 + 2, r.y + r.h - 10, 2, 2);
  windowAt(ctx, r.x + 10, r.y + 36);
  windowAt(ctx, r.x + r.w - 18, r.y + 36);
  // the chimney
  px(ctx, INK, r.x + r.w - 20, r.y + 2, 8, 12);
  px(ctx, "#9a9eab", r.x + r.w - 19, r.y + 3, 6, 10);
}

export function drawBarn(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }) {
  walls(ctx, r.x + 3, r.y + 28, r.w - 6, r.h - 28, "#c9483c", "#9c3229");
  for (let x = r.x + 6; x < r.x + r.w - 6; x += 6) px(ctx, "#b13d33", x, r.y + 30, 1, r.h - 32);
  roof(ctx, r.x, r.y, r.w, 30, "#6b4a3a", "#4e3529");
  // the big door with its white cross
  const dx = r.x + r.w / 2 - 12;
  const dy = r.y + r.h - 24;
  px(ctx, INK, dx - 1, dy - 1, 26, 25);
  px(ctx, "#8a2e26", dx, dy, 24, 24);
  px(ctx, "#ffffff", dx, dy, 24, 2);
  px(ctx, "#ffffff", dx, dy, 2, 24);
  px(ctx, "#ffffff", dx + 22, dy, 2, 24);
  for (let k = 0; k < 22; k++) {
    px(ctx, "#ffffff", dx + 1 + k, dy + 1 + k, 2, 1);
    px(ctx, "#ffffff", dx + 21 - k, dy + 1 + k, 2, 1);
  }
  px(ctx, INK, r.x + r.w / 2 - 6, r.y + 12, 12, 10);
  px(ctx, "#f3e3c3", r.x + r.w / 2 - 5, r.y + 13, 10, 8);
}

export function drawShop(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }) {
  // counter
  walls(ctx, r.x + 4, r.y + 30, r.w - 8, r.h - 30, "#b77a45", "#8a5a32");
  for (let x = r.x + 8; x < r.x + r.w - 6; x += 8) px(ctx, "#8a5a32", x, r.y + 32, 1, r.h - 34);
  px(ctx, INK, r.x + 3, r.y + 29, r.w - 6, 1);
  // posts
  px(ctx, INK, r.x + 5, r.y + 10, 4, 20);
  px(ctx, INK, r.x + r.w - 9, r.y + 10, 4, 20);
  px(ctx, "#8a5a32", r.x + 6, r.y + 10, 2, 20);
  px(ctx, "#8a5a32", r.x + r.w - 8, r.y + 10, 2, 20);
  // striped awning
  px(ctx, INK, r.x - 1, r.y + 1, r.w + 2, 12);
  for (let k = 0; k < r.w; k += 8) {
    px(ctx, (k / 8) % 2 ? "#ffffff" : "#ff8a3d", r.x + k, r.y + 2, Math.min(8, r.w - k), 9);
    px(ctx, INK, r.x + k + 3, r.y + 11, 2, 1);
  }
  // goods on the counter
  px(ctx, INK, r.x + 12, r.y + 24, 10, 6);
  px(ctx, "#f28a2e", r.x + 13, r.y + 25, 8, 4);
  px(ctx, INK, r.x + 26, r.y + 24, 10, 6);
  px(ctx, "#e0453a", r.x + 27, r.y + 25, 8, 4);
  px(ctx, INK, r.x + 40, r.y + 24, 10, 6);
  px(ctx, "#f0cf5c", r.x + 41, r.y + 25, 8, 4);
}

/** The order board: a sign on two posts with one note per waiting order. */
export function drawBoard(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }, notes: number) {
  px(ctx, INK, r.x + 6, r.y + 18, 4, 16);
  px(ctx, INK, r.x + r.w - 10, r.y + 18, 4, 16);
  px(ctx, "#8a5a32", r.x + 7, r.y + 18, 2, 16);
  px(ctx, "#8a5a32", r.x + r.w - 9, r.y + 18, 2, 16);
  px(ctx, INK, r.x, r.y, r.w, 22);
  px(ctx, "#b77a45", r.x + 1, r.y + 1, r.w - 2, 20);
  px(ctx, "#8a5a32", r.x + 1, r.y + 19, r.w - 2, 2);
  for (let k = 0; k < notes; k++) {
    const nx = r.x + 4 + k * 10;
    px(ctx, INK, nx - 1, r.y + 4, 9, 11);
    px(ctx, "#ffffff", nx, r.y + 5, 7, 9);
    px(ctx, "#9a9eab", nx + 1, r.y + 7, 5, 1);
    px(ctx, "#9a9eab", nx + 1, r.y + 9, 4, 1);
    px(ctx, "#e0453a", nx + 3, r.y + 5, 1, 1);
  }
}

export function drawPlot(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }, wet: boolean) {
  px(ctx, INK, r.x - 1, r.y - 1, r.w + 2, r.h + 2);
  px(ctx, wet ? "#7a4c2c" : "#a86b3c", r.x, r.y, r.w, r.h);
  for (let y = r.y + 3; y < r.y + r.h; y += 6) px(ctx, wet ? "#5e3920" : "#8a5430", r.x + 2, y, r.w - 4, 2);
}

/** A pen: straw floor inside a wooden fence. */
export function drawPen(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }) {
  px(ctx, "#e9d58f", r.x, r.y, r.w, r.h);
  for (let k = 0; k < 18; k++) px(ctx, "#d3bb6c", r.x + ((hash(k, r.x) * (r.w - 3)) | 0), r.y + ((hash(r.y, k) * (r.h - 2)) | 0), 3, 1);
  const rail = (y: number) => {
    px(ctx, INK, r.x - 1, y - 1, r.w + 2, 4);
    px(ctx, "#b77a45", r.x, y, r.w, 2);
  };
  rail(r.y);
  rail(r.y + r.h - 3);
  for (const x of [r.x - 1, r.x + r.w - 3]) {
    px(ctx, INK, x, r.y - 3, 4, r.h + 4);
    px(ctx, "#8a5a32", x + 1, r.y - 2, 2, r.h + 2);
  }
}

export function drawWindmill(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  px(ctx, INK, x + 9, y + 12, 14, 30);
  px(ctx, "#f3e3c3", x + 10, y + 13, 12, 28);
  px(ctx, "#8a5a32", x + 13, y + 32, 6, 9);
  const cx = x + 16;
  const cy = y + 12;
  const a = t / 900;
  for (let k = 0; k < 4; k++) {
    const ang = a + (k * Math.PI) / 2;
    for (let s = 2; s < 14; s++) {
      const bx = Math.round(cx + Math.cos(ang) * s);
      const by = Math.round(cy + Math.sin(ang) * s);
      px(ctx, INK, bx - 1, by - 1, 3, 3);
    }
    for (let s = 2; s < 14; s++) px(ctx, "#ffffff", Math.round(cx + Math.cos(ang) * s), Math.round(cy + Math.sin(ang) * s), 1, 1);
  }
  px(ctx, INK, cx - 2, cy - 2, 4, 4);
}

export function drawPond(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const w = 44;
  const h = 26;
  for (let r = 0; r < h; r++) {
    const half = Math.round(Math.sqrt(1 - ((r - h / 2 + 0.5) / (h / 2)) ** 2) * (w / 2));
    px(ctx, INK, x + w / 2 - half - 1, y + r, half * 2 + 2, 1);
    px(ctx, r < 3 || r > h - 4 ? "#4fa3d9" : "#6cc0ef", x + w / 2 - half, y + r, half * 2, 1);
  }
  const fx = x + 10 + Math.round((Math.sin(t / 700) + 1) * 10);
  px(ctx, "#f28a2e", fx, y + 12, 5, 3);
  px(ctx, "#f28a2e", fx - 2, y + 11, 2, 5);
  px(ctx, "#ffffff", x + 30, y + 6, 4, 1);
}

export function drawRainbow(ctx: CanvasRenderingContext2D, w: number) {
  const colors = ["#e0453a", "#f28a2e", "#ffd23f", "#6fc64b", "#3e8fe0", "#8e6ce8"];
  ctx.globalAlpha = 0.45;
  colors.forEach((c, k) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, 150, 210 - k * 3, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;
}

export function drawFarmhouse(ctx: CanvasRenderingContext2D, x: number, y: number) {
  walls(ctx, x + 3, y + 16, 34, 18, "#b77a45", "#8a5a32");
  for (let k = y + 19; k < y + 33; k += 4) px(ctx, "#8a5a32", x + 3, k, 34, 1);
  roof(ctx, x, y, 40, 17, "#3e8fe0", "#2a6cb0");
  px(ctx, INK, x + 16, y + 24, 8, 10);
  px(ctx, "#5a3a20", x + 17, y + 25, 6, 9);
}

/** A speech bubble with an icon inside, for something that needs the farmer. */
export function drawBubble(ctx: CanvasRenderingContext2D, x: number, y: number, icon: HTMLCanvasElement) {
  const w = Math.max(icon.width + 6, 12);
  const h = icon.height + 6;
  px(ctx, INK, x - w / 2 - 1, y - h - 4, w + 2, h + 2);
  px(ctx, "#ffffff", x - w / 2, y - h - 3, w, h);
  px(ctx, INK, x - 2, y - 3, 4, 2);
  px(ctx, "#ffffff", x - 1, y - 3, 2, 1);
  ctx.drawImage(icon, Math.round(x - icon.width / 2), y - h);
}

export { px as fillPx };
