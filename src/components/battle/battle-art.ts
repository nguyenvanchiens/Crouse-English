/**
 * The Monster Wood's pixel art, drawn in code: the monsters (two frames each, facing right, with a white copy
 * for the flash of a hit and a blue one for frost), and the clearing with its ring of trees, drawn once.
 */
import { MONSTERS, type MonsterId } from "@/content/battle";
import { ARENA, BOUNDS, ROCKS } from "@/lib/battle";
import { INK, drawShadow, makeSprite, sceneryArt } from "../farm/pixel-art";
import type { MobSet, Sprite } from "./battle-sheet-art";

const PAL: Record<string, string> = {
  k: INK,
  x: "#ffffff",
  g: "#7ed957",
  G: "#3f9a34",
  p: "#8a5cc4",
  P: "#4b2d73",
  r: "#e0453a",
  R: "#a8302a",
  W: "#f3e3c3",
  z: "#ece7da",
  Z: "#b4ad9a",
  n: "#8f95a3",
  N: "#5b606d",
  w: "#f4f6ff",
  v: "#c3c9e6",
  s: "#a3a392",
  S: "#6b6b5e",
  m: "#6fa04a",
  e: "#ffd23f",
  f: "#ffcf3a",
};

const SLIME_A = ["............", "....gggg....", "..ggxggggg..", ".ggxxgggggg.", ".gggkggkggg.", "gggggggggggG", "GgggggggggGG", ".GGGGGGGGGG."];
const SLIME_B = ["....gggg....", "...gxgggg...", "..gxxggggg..", "..ggkggkgg..", ".gggggggggg.", ".Gggggggggg.", ".GGgggggGGG.", "..GGGGGGGG.."];
const KING = [
  "........f..f..f.........",
  "........ffffffff........",
  "........frfffrff........",
  "......gggggggggggg......",
  "....gggxxggggggggggg....",
  "...ggxxxggggggggggggg...",
  "..ggxxgggggggggggggggg..",
  "..gggggkkggggggkkggggg..",
  ".ggggggkkggggggkkgggggg.",
  ".gggggggggggggggggggggg.",
  "gggggggggggkkkkgggggggGg",
  "Gggggggggggggggggggggggg",
  "GGgggggggggggggggggggGGG",
  ".GGGGGGGGGGGGGGGGGGGGGG.",
];
const GOLEM = [
  "........ssssssss........",
  ".......ssSssssSss.......",
  "......sssssssssssm......",
  "......sseesssseess......",
  "......sssssssssssS......",
  ".......SsssSSsssS.......",
  "..sss...SSSSSSSS...sss..",
  ".ssssssssssssssssssssss.",
  "sssSsssssmmssssssssSssss",
  "sssSssssmmmsssssssSssss.",
  "sssSsssssssssssssssSsss.",
  ".sss.ssssssssssssss.sss.",
  ".sss.sssssSSsssssss.sss.",
  "..S..ssssssssssssss..S..",
  ".....ssssssssssssss.....",
  ".....sssss....sssss.....",
  ".....sssss....sssss.....",
  "....SSSSSS....SSSSSS....",
];
const ART: Partial<Record<MonsterId, [string[], string[]]>> = {
  slime: [SLIME_A, SLIME_B],
  bat: [
    ["P...........P", "PP.........PP", "PPp..ppp..pPP", ".PPppprprpPP.", "..PPpppppPP..", "....ppppp....", ".....p.p....."],
    [".............", ".....ppp.....", "....prprp....", "..ppppppppp..", ".PPPpppppPPP.", "PPP..ppp..PPP", "P.....p.....P"],
  ],
  mushroom: [
    ["...rrrr...", ".rrxrrxrr.", "rrrrrrrrxr", "rxrrrrrrrr", "RRRRRRRRRR", "..WWWWWW..", "..WkWWkW..", "..WWWWWW..", "..W....W.."],
    ["...rrrr...", ".rrxrrxrr.", "rrrrrrrrxr", "rxrrrrrrrr", "RRRRRRRRRR", "..WWWWWW..", "..WkWWkW..", "..WWWWWW..", "...W..W..."],
  ],
  skeleton: [
    ["...zzzz...", "..zzzzzz..", "..zkzzkz..", "..zzzzzz..", "...zkkz...", "....zz....", ".zzzzzzzz.", "z.zZzzZz.z", "z..zZZz..z", "...zzzz...", "...z..z...", "...z..z...", "..zz..zz.."],
    ["...zzzz...", "..zzzzzz..", "..zkzzkz..", "..zzzzzz..", "...zkkz...", "....zz....", ".zzzzzzzz.", "z.zZzzZz.z", "z..zZZz..z", "...zzzz...", "..z....z..", "..z....z..", ".zz....zz."],
  ],
  wolf: [
    ["............N...", "...........NnN..", "N.........Nnnnn.", "NN.nnnnnnnnnknnk", ".Nnnnnnnnnnnnnn.", "..nnnnnnnnnnxx..", "..nnxxxxxxnn....", "..n.n....n.n....", "..N.N....N.N...."],
    ["............N...", "...........NnN..", "N.........Nnnnn.", "NN.nnnnnnnnnknnk", ".Nnnnnnnnnnnnnn.", "..nnnnnnnnnnxx..", "..nnxxxxxxnn....", "...n.n..n...n...", "..N...N.N....N.."],
  ],
  ghost: [
    ["...wwwww...", "..wwwwwwww.", ".wwwwwwwwww", ".wwkwwwkwww", ".wwkwwwkwww", ".wwwwwwwwww", ".wwwwkkwwww", ".wwwwwwwwww", ".vwwwwwwwwv", ".vwwwwwwwwv", ".v.vw.wv.v."],
    ["...wwwww...", "..wwwwwwww.", ".wwwwwwwwww", ".wwkwwwkwww", ".wwkwwwkwww", ".wwwwwwwwww", ".wwwwkkwwww", ".wwwwwwwwww", ".vwwwwwwwwv", ".vwwwwwwwwv", ".vv.wvw.vv."],
  ],
  golem: [GOLEM, ["........................", ...GOLEM.slice(0, -1)]],
  kingslime: [KING, ["........................", ...KING.slice(0, 3), ...KING.slice(4)]],
};

/** a palette with every colour moved towards another (the outline kept) */
const tinted = (to: string, k: number): Record<string, string> => {
  const t = [parseInt(to.slice(1, 3), 16), parseInt(to.slice(3, 5), 16), parseInt(to.slice(5, 7), 16)];
  return Object.fromEntries(
    Object.entries(PAL).map(([ch, c]) => {
      if (ch === "k") return [ch, c];
      const v = [1, 3, 5].map((i, j) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + t[j] * k));
      return [ch, `rgb(${v[0]},${v[1]},${v[2]})`];
    }),
  );
};

export interface MobArt {
  /** by facing, two frames each */
  right: HTMLCanvasElement[];
  left: HTMLCanvasElement[];
  flash: { right: HTMLCanvasElement[]; left: HTMLCanvasElement[] };
  cold: { right: HTMLCanvasElement[]; left: HTMLCanvasElement[] };
}

let cache: Record<MonsterId, MobArt> | null = null;
/** The monsters' sprites, made once per page: the later stages' monsters drawn as the wood's they move like. */
export function mobArt(): Record<MonsterId, MobArt> {
  if (cache) return cache;
  const white = tinted("#ffffff", 1);
  const blue = tinted("#8fd3ff", 0.55);
  const set = (rows: [string[], string[]], pal: Record<string, string>) => ({
    right: rows.map((r) => makeSprite(r, pal)),
    left: rows.map((r) => makeSprite(r, pal, true, true)),
  });
  cache = Object.fromEntries(
    (Object.entries(ART) as [MonsterId, [string[], string[]]][]).map(([id, rows]) => [id, { ...set(rows, PAL), flash: set(rows, white), cold: set(rows, blue) }]),
  ) as Record<MonsterId, MobArt>;
  for (const m of Object.values(MONSTERS)) cache[m.id] ??= cache[m.base];
  return cache;
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** how far the woods run round the clearing, in map pixels */
export const WOODS = 220;

/**
 * The clearing, drawn once: dark grass with flowers and bare patches, the rocks, a ring of trees round the edge
 * and the woods thickening beyond. The canvas is the arena plus WOODS on each side.
 */
export function drawArena(): HTMLCanvasElement {
  const m = WOODS;
  const { w, h } = ARENA;
  const c = document.createElement("canvas");
  c.width = w + m * 2;
  c.height = h + m * 2;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#4f9a45";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = "#64b052";
  ctx.fillRect(m + BOUNDS.x0 - 6, m + BOUNDS.y0 - 10, BOUNDS.x1 - BOUNDS.x0 + 12, BOUNDS.y1 - BOUNDS.y0 + 18);
  for (let y = 0; y < c.height; y += 2)
    for (let x = 0; x < c.width; x += 2) {
      const n = hash(x, y);
      if (n > 0.94) {
        ctx.fillStyle = "#3f8237";
        ctx.fillRect(x, y, 1, 2);
      } else if (n < 0.025) {
        ctx.fillStyle = "#8fd06c";
        ctx.fillRect(x, y, 1, 1);
      } else if (n > 0.935 && n < 0.937) {
        ctx.fillStyle = ["#ffffff", "#ffd23f", "#ff8fb1", "#b48cff"][Math.floor(hash(y, x) * 4)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  // bare, trodden patches in the clearing
  for (let k = 0; k < 9; k++) {
    const cx = m + BOUNDS.x0 + 30 + hash(k, 3) * (BOUNDS.x1 - BOUNDS.x0 - 60);
    const cy = m + BOUNDS.y0 + 20 + hash(3, k) * (BOUNDS.y1 - BOUNDS.y0 - 40);
    const rw = 10 + hash(k, k) * 18;
    for (let y = -rw; y <= rw; y++)
      for (let x = -rw * 1.6; x <= rw * 1.6; x++) {
        const d = (x / (rw * 1.6)) ** 2 + (y / rw) ** 2;
        if (d < 1 - hash(x + k, y) * 0.35) {
          ctx.fillStyle = d < 0.5 && hash(x, y + k) > 0.8 ? "#a88a5a" : "#b99b68";
          ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1);
        }
      }
  }
  // the rocks
  for (const r of ROCKS) {
    const img = sceneryArt("rock", 70 + r.x);
    const s = Math.max(1, Math.round((r.r * 2.2) / img.width));
    drawShadow(ctx, m + r.x, m + r.y + 2, r.r * 2);
    ctx.drawImage(img, Math.round(m + r.x - (img.width * s) / 2), Math.round(m + r.y + 3 - img.height * s), img.width * s, img.height * s);
  }
  // the trees: a ring round the clearing, and thicker woods beyond
  const out = (x: number, y: number) => Math.max(BOUNDS.x0 - x, x - BOUNDS.x1, BOUNDS.y0 - y, y - BOUNDS.y1);
  const trees: { x: number; y: number; img: HTMLCanvasElement }[] = [];
  const step = 16;
  for (let gy = -m; gy < h + m + step; gy += step)
    for (let gx = -m; gx < w + m + step; gx += step) {
      const x = gx + (hash(gx, gy + 5) - 0.5) * step;
      const y = gy + (hash(gx + 9, gy) - 0.5) * step;
      const o = out(x, y);
      if (o < 4 || hash(gx + 3, gy + 1) > 0.55 + o / 60) continue;
      const r = hash(gx + 7, gy + 7);
      trees.push({ x, y, img: sceneryArt(r < 0.62 ? "pine" : r < 0.92 ? "tree" : "bush", 80 + (((gx * 31 + gy * 17) >>> 0) % 23)) });
    }
  trees.sort((p, q) => p.y - q.y);
  for (const t of trees) {
    const x = Math.round(t.x + m);
    const y = Math.round(t.y + m);
    drawShadow(ctx, x, y - 1, Math.min(18, t.img.width));
    ctx.drawImage(t.img, Math.round(x - t.img.width / 2), y - t.img.height);
  }
  // a darker wood further out, so the clearing is the place to look
  const g = ctx.createRadialGradient(m + w / 2, m + h / 2, Math.min(w, h) * 0.55, m + w / 2, m + h / 2, Math.max(w, h) * 0.95);
  g.addColorStop(0, "rgba(20,30,40,0)");
  g.addColorStop(1, "rgba(20,30,40,0.45)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

/** A coin on the ground, turning: a few frames of a spin. */
export function drawCoin(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const f = Math.floor(t / 110) % 4;
  const w = [5, 3, 1, 3][f];
  ctx.fillStyle = INK;
  ctx.fillRect(x - (w + 2) / 2, y - 6, w + 2, 7);
  ctx.fillStyle = "#ffd23f";
  ctx.fillRect(x - w / 2, y - 5, w, 5);
  if (w > 1) {
    ctx.fillStyle = "#fff3b0";
    ctx.fillRect(x - w / 2, y - 5, 1, 2);
  }
}

let pickCache: Record<"heart" | "mana", HTMLCanvasElement> | null = null;
/** A heart or a mana drop on the ground, standing on (x, y). */
export function drawPickup(ctx: CanvasRenderingContext2D, kind: "heart" | "mana", x: number, y: number) {
  pickCache ??= {
    heart: makeSprite([".r.r.", "rrrrr", "rrxrr", ".rrr.", "..r.."], { r: "#e0453a", x: "#ff9a8f" }),
    mana: makeSprite(["..b..", ".bbb.", "bbxbb", "bbbbb", ".bbb."], { b: "#4a90ff", x: "#ffffff" }),
  };
  const img = pickCache[kind];
  ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height));
}

const asSprite = (c: HTMLCanvasElement): Sprite => ({ img: c, w: c.width, h: c.height, ax: c.width / 2, ay: c.height });
/** The code-drawn monsters as sprites, standing on their bottom middle (until the drawn ones have loaded). */
export function codeMobs(): Record<MonsterId, MobSet> {
  const sides = (s: { right: HTMLCanvasElement[]; left: HTMLCanvasElement[] }) => ({ right: s.right.map(asSprite), left: s.left.map(asSprite) });
  return Object.fromEntries(
    (Object.entries(mobArt()) as [MonsterId, MobArt][]).map(([id, a]) => [id, { ...sides(a), flash: sides(a.flash), cold: sides(a.cold) }]),
  ) as Record<MonsterId, MobSet>;
}

let chestCache: HTMLCanvasElement | null = null;
/** A chest on the ground, standing on (x, y), with a soft beam of light so it is seen across the clearing (the drawn one once loaded). */
export function drawChest(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, drawn?: Sprite) {
  chestCache ??= makeSprite(
    [".kkkkkkkkkkkkk.", "kbbbbbbbbbbbbbk", "kbBBBBBBBBBBBbk", "kbbbbbbbbbbbbbk", "kyyyyyyyyyyyyyk", "kbbbbbbyybbbbbk", "kbbbbbbkkbbbbbk", "kbbbbbbbbbbbbbk", "kBBBBBBBBBBBBBk", ".kkkkkkkkkkkkk."],
    { k: INK, b: "#b06a2c", B: "#7a4519", y: "#ffd23f" },
    false,
  );
  const pulse = 0.5 + 0.5 * Math.sin(t / 260);
  const beam = ctx.createLinearGradient(0, y - 44, 0, y);
  beam.addColorStop(0, "rgba(255,230,120,0)");
  beam.addColorStop(1, `rgba(255,230,120,${0.25 + pulse * 0.2})`);
  ctx.fillStyle = beam;
  ctx.fillRect(x - 6, y - 44, 12, 44);
  const bob = Math.round(Math.sin(t / 300));
  if (drawn) {
    drawShadow(ctx, x, y, Math.round(drawn.w * 0.8));
    ctx.drawImage(drawn.img, Math.round((x - drawn.ax) * 2) / 2, Math.round((y - drawn.ay - bob) * 2) / 2, drawn.w, drawn.h);
  } else {
    drawShadow(ctx, x, y, 14);
    const img = chestCache;
    ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(y - img.height - bob));
  }
  // a glint going round
  const a = t / 400;
  ctx.fillStyle = "#fffbe0";
  ctx.fillRect(Math.round(x + Math.cos(a) * 9), Math.round(y - 7 - bob + Math.sin(a) * 6), 1, 1);
}
