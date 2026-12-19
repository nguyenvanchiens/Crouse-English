/**
 * The pet shop and the pets, drawn in code until drawn art comes: the shop by the road (a sky-blue cottage with a
 * striped awning, a paw on its sign and a shop window with a kennel in it) and each pet at two pixels a map pixel,
 * outlined like the drawn sprites, in three poses: two steps of a walk and sitting. Facing right; flipped for left.
 */
import type { TrickMove } from "@/content/pets";
import { drawShadow } from "./pixel-art";

const INK = "#1f1b2e";
type Box = { x: number; y: number; w: number; h: number };
type Ctx = CanvasRenderingContext2D;
const px = (ctx: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

/* ---- the shop */

let shopCache: { key: string; img: HTMLCanvasElement } | null = null;
export function drawPetShop(ctx: Ctx, r: Box, t: number) {
  const key = `${r.x},${r.y},${r.w},${r.h}`;
  if (shopCache?.key !== key) {
    const img = document.createElement("canvas");
    img.width = r.w + 8;
    img.height = r.h + 8;
    const c = img.getContext("2d")!;
    c.translate(4 - r.x, 4 - r.y);
    petShop(c, r);
    shopCache = { key, img };
  }
  ctx.drawImage(shopCache.img, r.x - 4, r.y - 4);
  // the hanging sign over the door swings a little
  const sx = r.x + r.w / 2;
  const sw = Math.round(Math.sin(t / 700) * 1);
  px(ctx, INK, sx - 8 + sw, r.y + 25, 16, 11);
  px(ctx, "#fff6e0", sx - 7 + sw, r.y + 26, 14, 9);
  paw(ctx, sx - 3 + sw, r.y + 27, "#e0607e");
}
/** a paw print: four toes over a pad, 7 by 7 */
function paw(ctx: Ctx, x: number, y: number, color: string) {
  px(ctx, color, x, y + 1, 1, 2);
  px(ctx, color, x + 2, y, 1, 2);
  px(ctx, color, x + 4, y, 1, 2);
  px(ctx, color, x + 6, y + 1, 1, 2);
  px(ctx, color, x + 1, y + 3, 5, 3);
  px(ctx, color, x + 2, y + 6, 3, 1);
}
function petShop(ctx: Ctx, r: Box) {
  const wallY = r.y + 24;
  const wallH = r.h - 24;
  // the walls: sky-blue boards
  px(ctx, INK, r.x + 3, wallY, r.w - 6, wallH + 1);
  px(ctx, "#9fd8e8", r.x + 4, wallY, r.w - 8, wallH);
  for (let y = wallY + 4; y < r.y + r.h - 2; y += 5) px(ctx, "#7fc0d4", r.x + 4, y, r.w - 8, 1);
  px(ctx, "#6aa9bd", r.x + 4, r.y + r.h - 2, r.w - 8, 2);
  // the roof: warm shingles, narrowing to the ridge
  const h = 25;
  for (let row = 0; row < h; row++) {
    const inset = Math.round(((h - 1 - row) / h) * (r.w / 2 - 5));
    px(ctx, INK, r.x + inset - 1, r.y + row, r.w - inset * 2 + 2, 1);
    for (let x = r.x + inset; x < r.x + r.w - inset; x++) {
      const tile = (Math.floor((x - r.x + (Math.floor(row / 4) % 2) * 3) / 6) + row) % 7 === 0;
      px(ctx, row % 4 === 3 ? "#c0563f" : tile ? "#f08a64" : "#e46e4e", x, r.y + row, 1, 1);
    }
  }
  px(ctx, INK, r.x - 2, r.y + h, r.w + 4, 1);
  px(ctx, "#a8442f", r.x - 1, r.y + h - 2, r.w + 2, 2);
  // a round window in the gable, with a heart in it
  const gx = r.x + r.w / 2;
  px(ctx, INK, gx - 5, r.y + 9, 10, 9);
  px(ctx, INK, gx - 4, r.y + 8, 8, 11);
  px(ctx, "#fff1c9", gx - 4, r.y + 9, 8, 9);
  px(ctx, "#fff1c9", gx - 3, r.y + 8, 6, 1);
  px(ctx, "#e0607e", gx - 3, r.y + 11, 2, 2);
  px(ctx, "#e0607e", gx + 1, r.y + 11, 2, 2);
  px(ctx, "#e0607e", gx - 2, r.y + 13, 4, 2);
  px(ctx, "#e0607e", gx - 1, r.y + 15, 2, 1);
  // the door: green, half glass
  const dw = 14;
  const dx = Math.round(gx - dw / 2);
  const dy = r.y + r.h - 20;
  px(ctx, INK, dx - 1, dy - 1, dw + 2, 21);
  px(ctx, "#4f9e5a", dx, dy, dw, 20);
  px(ctx, "#3b8247", dx, dy + 18, dw, 2);
  px(ctx, INK, dx + 2, dy + 2, dw - 4, 8);
  px(ctx, "#bfe9ff", dx + 3, dy + 3, dw - 6, 6);
  px(ctx, "#ffffff", dx + 4, dy + 4, 2, 2);
  px(ctx, "#ffd23f", dx + dw - 4, dy + 12, 2, 2);
  // the shop window on the left, under its awning: a kennel and a ball inside
  const wx = r.x + 7;
  const wy = wallY + 15;
  px(ctx, INK, wx - 1, wy - 1, 18, 15);
  px(ctx, "#cfeffd", wx, wy, 16, 13);
  px(ctx, "#ffffff", wx + 1, wy + 1, 3, 1);
  px(ctx, INK, wx + 2, wy + 5, 9, 8);
  px(ctx, "#d9534a", wx + 3, wy + 4, 7, 2);
  px(ctx, "#c98a4f", wx + 3, wy + 6, 7, 6);
  px(ctx, INK, wx + 5, wy + 8, 3, 4);
  px(ctx, "#ffd23f", wx + 12, wy + 10, 3, 3);
  px(ctx, "#7a5a3a", wx - 2, wy + 13, 20, 2);
  // a little window on the right, with a fish bowl
  const rx = r.x + r.w - 21;
  px(ctx, INK, rx - 1, wy - 1, 16, 15);
  px(ctx, "#cfeffd", rx, wy, 14, 13);
  px(ctx, "#ffffff", rx + 1, wy + 1, 3, 1);
  px(ctx, INK, rx + 3, wy + 5, 8, 8);
  px(ctx, "#8fd3ff", rx + 4, wy + 6, 6, 6);
  px(ctx, "#ff9a3c", rx + 5, wy + 8, 3, 2);
  px(ctx, "#7a5a3a", rx - 2, wy + 13, 18, 2);
  // the awnings, in pink and white stripes, scalloped
  for (const [ax, aw] of [
    [wx - 3, 22],
    [rx - 3, 20],
  ]) {
    px(ctx, INK, ax - 1, wy - 7, aw + 2, 6);
    for (let k = 0; k < aw; k++) px(ctx, Math.floor(k / 3) % 2 ? "#ffffff" : "#f07c98", ax + k, wy - 6, 1, 4);
    for (let k = 0; k < aw; k += 3) {
      px(ctx, INK, ax + k, wy - 2, 3, 2);
      px(ctx, Math.floor(k / 3) % 2 ? "#ffffff" : "#f07c98", ax + k + 1, wy - 2, 1, 1);
    }
  }
  // flower boxes by the door
  for (const fx of [dx - 6, dx + dw + 2]) {
    px(ctx, INK, fx - 1, r.y + r.h - 6, 6, 6);
    px(ctx, "#a8683a", fx, r.y + r.h - 5, 4, 5);
    px(ctx, "#5aa83c", fx - 1, r.y + r.h - 9, 6, 3);
    px(ctx, "#ffd23f", fx, r.y + r.h - 10, 1, 1);
    px(ctx, "#f07c98", fx + 3, r.y + r.h - 10, 1, 1);
  }
}

/* ---- the pets */

type Pose = 0 | 1 | 2; // a step, the other step, sitting
interface Look {
  draw: (c: Ctx, pose: Pose) => void;
  ink: string;
}
/** a filled oval, in pixels */
function oval(c: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  c.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01))));
    if (half > 0) c.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, 1);
  }
}
const eye = (c: Ctx, x: number, y: number) => {
  px(c, INK, x, y, 2, 2);
  px(c, "#ffffff", x, y, 1, 1);
};
/** four short legs: each pair steps in turn; sitting, only the front pair stands */
function legs(c: Ctx, pose: Pose, back: number, front: number, top: number, h: number, color: string, paw = color) {
  const lift = (k: number) => (pose === 0 ? (k % 2 ? 1 : 0) : pose === 1 ? (k % 2 ? 0 : 1) : 0);
  const at = pose === 2 ? [front, front + 4] : [back, back + 4, front, front + 4];
  at.forEach((x, k) => {
    const dx = pose === 2 ? 0 : (k % 2 ? 1 : -1) * (pose === 0 ? 1 : -1);
    px(c, color, x + dx, top, 3, h - lift(k));
    px(c, paw, x + dx, top + h - lift(k) - 1, 3, 1);
  });
}

const LOOKS: Record<string, Look> = {
  hamster: {
    ink: "#4a2a14",
    draw: (c, pose) => {
      const sy = pose === 2 ? -1 : 0;
      legs(c, pose, 12, 21, 28, 3, "#f2c79a");
      oval(c, 18, 23 + sy, 11, pose === 2 ? 8 : 7, "#e9a55a");
      oval(c, 20, 26 + sy, 8, 3, "#fbe8c8");
      px(c, "#c9823d", 9, 21 + sy, 4, 3);
      oval(c, 23, 16 + sy, 3, 3, "#e9a55a");
      oval(c, 23, 16 + sy, 1, 1, "#f2a0a8");
      oval(c, 27, 22 + sy, 3, 3, "#fbe8c8");
      eye(c, 25, 19 + sy);
      px(c, "#e0607e", 30, 21 + sy, 2, 2);
      px(c, INK, 29, 24 + sy, 2, 1);
    },
  },
  rabbit: {
    ink: "#4a3a30",
    draw: (c, pose) => {
      const sy = pose === 2 ? 1 : 0;
      legs(c, pose, 11, 21, 27, 4, "#e2d2bf", "#ffffff");
      oval(c, 17, 23 + sy, 10, 7, "#e8dccd");
      oval(c, 18, 26 + sy, 7, 3, "#fbf6ef");
      oval(c, 7, 21 + sy, 3, 3, "#ffffff");
      // the long ears, one leaning back
      px(c, "#e8dccd", 23, 3 + sy, 3, 11);
      px(c, "#f4b4bf", 24, 5 + sy, 1, 8);
      px(c, "#d9c8b4", 27, 5 + sy, 3, 10);
      px(c, "#f4b4bf", 28, 7 + sy, 1, 7);
      oval(c, 27, 17 + sy, 6, 5, "#e8dccd");
      oval(c, 30, 20 + sy, 3, 2, "#fbf6ef");
      eye(c, 28, 15 + sy);
      px(c, "#e0607e", 32, 18 + sy, 2, 1);
    },
  },
  cat: {
    ink: "#4a2410",
    draw: (c, pose) => {
      const sit = pose === 2;
      // the tail, up and curling at the tip; lying round the feet when sitting
      if (sit) {
        px(c, "#f0a04b", 6, 28, 16, 3);
        px(c, "#c8782e", 6, 28, 3, 3);
      } else
        for (let k = 0; k < 13; k++) px(c, k % 4 === 3 ? "#c8782e" : "#f0a04b", 6 - Math.round(Math.sin(k / 4) * 3), 22 - k, 3, 1);
      legs(c, pose, 10, 21, 25, 6, "#f0a04b", "#fde2bf");
      if (sit) oval(c, 17, 22, 8, 7, "#f0a04b");
      else oval(c, 17, 22, 11, 5, "#f0a04b");
      oval(c, 19, sit ? 24 : 25, sit ? 5 : 8, 2, "#fde2bf");
      for (const x of sit ? [13, 16] : [10, 14, 18]) px(c, "#c8782e", x, sit ? 16 : 18, 2, 4);
      // the head, with pointed ears
      const hy = sit ? 12 : 15;
      oval(c, 27, hy, 6, 5, "#f0a04b");
      for (const ex of [22, 29]) {
        px(c, "#f0a04b", ex, hy - 7, 4, 3);
        px(c, "#f0a04b", ex + 1, hy - 9, 2, 2);
        px(c, "#f4b4bf", ex + 1, hy - 6, 2, 2);
      }
      oval(c, 29, hy + 2, 3, 2, "#fde2bf");
      eye(c, 28, hy - 2);
      px(c, "#e0607e", 32, hy, 2, 1);
      px(c, "#ffffff", 34, hy + 1, 3, 1);
    },
  },
  dog: {
    ink: "#3a2210",
    draw: (c, pose) => {
      const sit = pose === 2;
      // the tail, up and wagging with the steps
      const wag = pose === 0 ? 0 : pose === 1 ? 2 : -1;
      for (let k = 0; k < 8; k++) px(c, "#9c6234", 5 + wag - Math.round(k / 3) + (sit ? 0 : 0), (sit ? 24 : 19) - k, 3, 1);
      legs(c, pose, 10, 21, 24, 7, "#c98a4f", "#f3dcc0");
      if (sit) oval(c, 16, 22, 8, 7, "#c98a4f");
      else oval(c, 17, 21, 11, 6, "#c98a4f");
      oval(c, 18, sit ? 25 : 24, sit ? 5 : 7, 2, "#f3dcc0");
      px(c, "#9c6234", 12, sit ? 16 : 16, 6, 3);
      // the head: a square snout and floppy ears
      const hy = sit ? 11 : 13;
      oval(c, 27, hy, 6, 6, "#c98a4f");
      px(c, "#f3dcc0", 30, hy + 1, 7, 5);
      px(c, INK, 35, hy, 3, 3);
      px(c, "#7a4a26", 22, hy - 5, 5, 10);
      px(c, "#5e361a", 22, hy + 3, 5, 2);
      eye(c, 29, hy - 3);
      px(c, "#e0607e", 32, hy + 5, 3, 2);
    },
  },
  parrot: {
    ink: "#123a1c",
    draw: (c, pose) => {
      const hop = pose === 1 ? -2 : 0;
      // the long tail feathers, blue and red
      for (let k = 0; k < 9; k++) {
        px(c, "#2f7fd6", 12 - k, 24 + k + hop, 3, 1);
        px(c, "#e0453a", 11 - k, 25 + k + hop, 2, 1);
      }
      oval(c, 19, 20 + hop, 7, 9, "#3dbb4f");
      oval(c, 21, 23 + hop, 4, 5, "#ffd23f");
      // the wing, held in, or up when sitting proud
      if (pose === 2) {
        px(c, "#2b9a3d", 10, 8, 6, 9);
        px(c, "#2f7fd6", 10, 6, 4, 3);
      } else oval(c, 16, 20 + hop, 4, 6, "#2b9a3d");
      px(c, "#2f7fd6", 14, 24 + hop, 3, 2);
      oval(c, 22, 10 + hop, 5, 5, "#e0453a");
      px(c, "#ffffff", 24, 9 + hop, 3, 3);
      eye(c, 24, 9 + hop);
      // the hooked beak
      px(c, "#f2e3c3", 27, 9 + hop, 3, 3);
      px(c, "#3a3a3a", 28, 12 + hop, 2, 2);
      px(c, "#8a8a8a", 17, 29, 2, 3);
      px(c, "#8a8a8a", 21, 29, 2, 3);
    },
  },
  hedgehog: {
    ink: "#2a1a10",
    draw: (c, pose) => {
      const sy = pose === 2 ? -1 : 0;
      legs(c, pose, 12, 22, 28, 3, "#d9b48a");
      oval(c, 17, 23 + sy, 12, 7, "#6e4c33");
      // the spines: little dark points all over the back
      for (let k = 0; k < 13; k++) {
        const x = 6 + k * 2;
        const top = 23 + sy - Math.round(7 * Math.sqrt(Math.max(0, 1 - ((x - 17) / 12) ** 2)));
        px(c, k % 2 ? "#4a3020" : "#8a6446", x, top - 2, 1, 3);
        px(c, "#e8d6c0", x, top + 2 + (k % 3), 1, 1);
      }
      oval(c, 18, 27 + sy, 8, 2, "#e8c9a0");
      // the pointed face
      oval(c, 28, 24 + sy, 5, 4, "#e8c9a0");
      px(c, "#e8c9a0", 32, 24 + sy, 3, 3);
      px(c, INK, 34, 24 + sy, 2, 2);
      eye(c, 28, 22 + sy);
      px(c, "#d9a080", 26, 19 + sy, 2, 2);
    },
  },
};

const PW = 40;
const PH = 34;
const petCache = new Map<string, HTMLCanvasElement>();
/** a pet's picture in a pose and facing, at two pixels a map pixel, outlined */
function petImage(kind: string, pose: Pose, left: boolean): HTMLCanvasElement {
  const key = `${kind}:${pose}:${left ? 1 : 0}`;
  let img = petCache.get(key);
  if (img) return img;
  const look = LOOKS[kind] ?? LOOKS.dog;
  img = document.createElement("canvas");
  img.width = PW;
  img.height = PH;
  const c = img.getContext("2d")!;
  if (left) {
    c.translate(PW, 0);
    c.scale(-1, 1);
  }
  look.draw(c, pose);
  // the outline, one pixel round
  const d = c.getImageData(0, 0, PW, PH).data;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < PW && y < PH && d[(y * PW + x) * 4 + 3] > 100;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = look.ink;
  for (let y = 0; y < PH; y++)
    for (let x = 0; x < PW; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) c.fillRect(x, y, 1, 1);
  petCache.set(key, img);
  return img;
}

/** a pet's picture for a card: sitting, facing right, at two pixels a map pixel */
export const petStill = (kind: string): HTMLCanvasElement => petImage(kind, 2, false);

/** what a pet is doing as it is drawn: walking or not, which way, and a trick under way */
export interface PetPose {
  left: boolean;
  moving: boolean;
  walk: number;
  /** a trick being shown: which, and how far through (0 to 1) */
  trick?: { move: TrickMove; k: number; hearts: boolean } | null;
}
/** drawn sprites for the pets, when they have come: per kind, the walk's steps and the sit, facing right */
export type PetSprites = Record<string, { walk: HTMLCanvasElement[]; sit: HTMLCanvasElement }>;
/** a pet standing with its feet at (x, y) */
export function drawPet(ctx: Ctx, kind: string, x: number, y: number, p: PetPose, drawn: PetSprites | null = null) {
  const tr = p.trick;
  let pose: Pose = p.moving ? ((Math.floor(p.walk * 8) % 2) as Pose) : 2;
  let left = p.left;
  let lift = 0;
  let turn = 0;
  if (tr) {
    const k = tr.k;
    if (tr.move === "hop") {
      lift = Math.abs(Math.sin(k * Math.PI * 3)) * 5;
      pose = lift > 1 ? 1 : 2;
    } else if (tr.move === "spin") {
      left = Math.floor(k * 8) % 2 === 1 ? !p.left : p.left;
      pose = Math.floor(k * 8) % 2 as Pose;
    } else if (tr.move === "roll") {
      turn = Math.min(1, k * 1.3) * Math.PI * 2 * (p.left ? -1 : 1);
      lift = Math.sin(Math.min(1, k * 1.3) * Math.PI) * 3;
      pose = 0;
    } else if (tr.move === "sit") pose = 2;
    else if (tr.move === "fly") {
      lift = Math.sin(k * Math.PI) * 12;
      pose = Math.floor(k * 10) % 2 ? 2 : 1;
    } else if (tr.move === "wave") {
      pose = 2;
      lift = Math.floor(k * 6) % 2 ? 2 : 0;
    }
  }
  const art = drawn?.[kind];
  let img: CanvasImageSource;
  let w = PW / 2;
  let h = PH / 2;
  if (art) {
    const c = pose === 2 ? art.sit : art.walk[(tr ? pose * 2 : Math.floor(p.walk * 10)) % art.walk.length];
    img = c;
    w = c.width / 2;
    h = c.height / 2;
  } else img = petImage(kind, pose, false);
  drawShadow(ctx, x, y - 1, Math.max(8, w * 0.55) * (1 - Math.min(0.5, lift / 24)));
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y - lift));
  if (left) ctx.scale(-1, 1);
  if (turn) {
    ctx.translate(0, -h / 2);
    ctx.rotate(turn);
    ctx.translate(0, h / 2);
  }
  ctx.drawImage(img, -w / 2, -h + 1, w, h);
  ctx.restore();
  // hearts float up over a pet that is pleased
  if (tr?.hearts) {
    for (let k = 0; k < 3; k++) {
      const q = tr.k * 1.4 - k * 0.2;
      if (q <= 0 || q >= 1) continue;
      heart(ctx, Math.round(x - 6 + k * 6 + Math.sin(q * 6 + k) * 2), Math.round(y - h - 2 - q * 14), 1 - q);
    }
  }
}
function heart(ctx: Ctx, x: number, y: number, a: number) {
  ctx.globalAlpha = Math.max(0, Math.min(1, a * 2));
  px(ctx, INK, x - 1, y - 1, 7, 5);
  px(ctx, INK, x, y + 4, 5, 1);
  px(ctx, INK, x + 1, y + 5, 3, 1);
  px(ctx, "#f05a7e", x, y, 2, 2);
  px(ctx, "#f05a7e", x + 3, y, 2, 2);
  px(ctx, "#f05a7e", x, y + 2, 5, 2);
  px(ctx, "#f05a7e", x + 1, y + 4, 3, 1);
  px(ctx, "#ffffff", x, y, 1, 1);
  ctx.globalAlpha = 1;
}
/** a question mark over a pet that did not understand */
export function drawPuzzled(ctx: Ctx, x: number, y: number, k: number) {
  const yy = Math.round(y - 22 - Math.sin(k * Math.PI) * 3);
  ctx.globalAlpha = Math.min(1, (1 - k) * 4);
  px(ctx, INK, x - 3, yy - 1, 7, 10);
  px(ctx, "#ffffff", x - 2, yy, 5, 8);
  px(ctx, INK, x - 1, yy + 1, 3, 1);
  px(ctx, INK, x + 1, yy + 2, 1, 2);
  px(ctx, INK, x, yy + 4, 1, 1);
  px(ctx, INK, x, yy + 6, 1, 1);
  ctx.globalAlpha = 1;
}
