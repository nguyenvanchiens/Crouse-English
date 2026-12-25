/**
 * The farm's pixel art, drawn in code: each sprite is rows of palette letters ("." is clear), turned into a
 * small canvas once and outlined automatically. All the art here is original to this site.
 */
import { LOOK_OPTIONS } from "@/content/farm";
import type { Look } from "@/lib/farm";
import { CLEARING, FARM_H, FARM_W, FIELD_MAX, FX, FY, GROVE_PATH, JETTY, LAKE, MEADOW, ORCHARD, ORCHARD_LANE, PENS_MAX, ROAD, ROAD_END, SOUTH_TRAIL } from "@/lib/farm-world";
import type { Land, LandSprite, SheetArt } from "./sheet-art";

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
  // a customer's speech bubble: waiting to talk, or their order is ready to hand over
  chat: ["o.o.o"],
  ready: ["....g", "...g.", "g.g..", ".g..."],
  heart: [".r.r.", "rrrrr", "rrrrr", ".rrr.", "..r.."],
  // a villager's question for the learner, and a villager resting at home
  ask: [".uuu.", "u...u", "...u.", "..u..", ".....", "..u.."],
  // the orchard's fruit
  apple: ["....nL..", "...nLL..", ".rrrnrr.", "rrxrrrrr", "rxrrrrrr", "rrrrrrRr", ".rrrrRR.", "..rRRR.."],
  orange: ["...LL...", "..oLoo..", ".oooooo.", "ooxooooo", "oxoooooO", "ooooooOO", ".ooooOO.", "..oOOO.."],
  lemon: ["....LL..", "..ffff..", ".fxffff.", "fxfffffY", "fffffffY", ".ffffYY.", "..fYYY.."],
  peach: ["....LL..", "...LL...", ".iiiPii.", "ixiiPiii", "iiiiPiii", "iiiPiiiP", ".iiPiPP.", "..PPPP.."],
  sleep: ["BBB....", "..B....", ".B..BB.", "BBB..B.", "....BB."],
  // the gardener at work
  axe: [".zzz...", "zzZz...", "zZzn...", ".z.n...", "...n...", "...n...", "...n..."],
  // the garden's logs and stones
  log: ["..nnnnnn.", ".pWpnnnnN", "pWqWpnnnN", ".pWpnnnNN", "..nNNNNN."],
  stone: ["..zzz...", ".zxzzZ..", "zzzzzZZ.", "zzzZZZZ.", ".ZZZZZ.."],
};

/* ---- what is found up the Snowy Peaks, in the icons' own cold colours */
const FIND_PAL: Record<string, string> = { ...BASE, D: "#4aa3e0", d: "#2c6fae", E: "#d6f3ff", s: "#e3ecf6" };
const FIND_ART: Record<string, string[]> = {
  snowberry: ["...LL.....", "..LMLL.b..", "...LL.b...", ".xxx.bxxx.", "xxxsxbxxsx", "xsxxxxsxxx", ".xxxsxxxx.", "..xxxxxs..", "...xsxx...", "....xx...."],
  icicle: ["xxxxxxxxxx", "sEBDsEBDEs", ".EBD.EBD.B", "..BD.EBD.D", "..BD.EBD..", "...D..BD..", "......BD..", "......B...", "......D..."],
  frostflower: ["...E.E....", "..EBEBE...", ".EBBEBBE..", "..BEDEB...", ".EBBEBBE..", "..EBEBE...", "...E.E....", "....L.....", "...ML.....", "....LM....", "....L....."],
  icecrystal: ["....E.....", "...EBD....", "..EBBDd...", ".EBBEDdd..", "EBBEBDDdd.", ".BBBDDdd..", "..BDDdd...", "...Ddd....", "....d....."],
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
export function makeSprite(rows: string[], palette: Record<string, string>, outline = true, flip = false): HTMLCanvasElement {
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
    // the crops, and the fish the ponds give (as goods: in the barn, over a pond, in a customer's order)
    crops: { ...map(CROP_ART, (r) => makeSprite(r, BASE)), ...Object.fromEntries(POND_GOODS.map((k) => [k, makeSprite(FISH_ART[k], FISH_PAL)])) },
    animals: map(ANIMAL_ART, (r) => ({ right: makeSprite(r, BASE), left: makeSprite(r, BASE, true, true) })),
    icons: { ...map(ICON_ART, (r) => makeSprite(r, BASE)), ...map(FIND_ART, (r) => makeSprite(r, FIND_PAL)) },
    decor: map(DECOR_ART, (r) => makeSprite(r, BASE)),
  };
  return shared;
}

/* ---- what bites at the lake, seen from the side, facing right */
const FISH_PAL: Record<string, string> = {
  k: INK,
  L: "#8fa39a",
  J: "#5d7068",
  u: "#d3ddd8",
  V: "#ec8a6e",
  v: "#f9c3ab",
  z: "#a3aec0",
  Z: "#6a7488",
  x: "#ffffff",
  a: "#e0a040",
  A: "#a8682a",
  c: "#f8dc8a",
  r: "#e0603a",
  s: "#7a7f8e",
  S: "#50535f",
  w: "#d7d9e0",
  t: "#7fa860",
  T: "#557a40",
  i: "#f08aa0",
  e: "#6c7b40",
  E: "#46522a",
  y: "#d8d070",
  o: "#f7893a",
  O: "#c9561c",
  f: "#ffd23f",
  p: "#f0d98a",
  P: "#c9a85a",
  b: "#b07a3a",
  h: "#f79a80",
  H: "#d86a52",
  R: "#a8302a",
  q: "#e0453a",
  n: "#9a6a3a",
  N: "#6e4824",
  d: "#3b2a20",
  l: "#e8d8b0",
  g: "#5fae4a",
  G: "#3c7a30",
  m: "#b8d86a",
};
export const FISH_ART: Record<string, string[]> = {
  carp: [".....AAAA.....", "A...AaaaaaA...", "AA.Aaaaaaaaaa.", "AAAaaaAaaaakaa", "AA.Acccccccca.", "A...AcccccA...", ".....rr.r....."],
  catfish: ["......SSSS......", "S...SSssssSS....", "SS.Sssssssssss..", "SSSssSssssssskss", "SS.SwwwwwwwwsssS", "S...SwwwwwwS.S.S", "......S..S......"],
  shrimp: ["...........H", "...hhhhhH.H.", "..hHhHhhhkh.", "HhhhhhhhhhH.", "HHhHhhhhhh..", "H..H.H.H...."],
  boot: ["..nnnn....", "..nlnN....", "..nnln....", "..nlnN....", "..nnnn....", "..nnnnn...", ".nnnnnnnn.", "nnnnnnnnnn", "NNNNNNNNNN", "dddddddddd"],
  crab: ["RR.......RR", "qR.x...x.Rq", ".q.k...k.q.", "..qqqqqqq..", ".qqqqqqqqq.", "qqRRRRRRRqq", "q.q.q.q.q.q"],
  trout: ["....TTTTTT.....", "T..TtktttkTT...", "TTTtttttkttttt.", "TiTiiiiiiiiiikt", "TT.Twwwwwwwwtt.", "T...TTwwwTT...."],
  eel: ["......EEEE.........", "EE..EEeeeeEE...EEE.", "eeEEeeyyyyeeEEeeeke", ".EeeeEE..EEeeeyyyE.", "..EEE......EEEE...."],
  goldfish: ["O.....ooo...", "OO..ooooooo.", "OOOoooooookf", "OOOoofffoooo", "OO..ooooooo.", "O.....oOo..."],
  pufferfish: ["...P.P.P...", "..ppppppp..", ".PppbppbpP.", "PppppppppkP", ".ppbpppppp.", "Pppppxxxpp.", ".pxxxxxxxP.", "..xxxxxxx..", "...P.P.P..."],
  turtle: ["....GGGGG.....", "...GgGgGgG....", "..GgggggggG.mm", "..GgGgggGgGmkm", "..GgggggggGmm.", "...GGGGGGG....", "..mm.....mm..."],
  // the fish ponds' fish
  tilapia: ["....JJJJ.....", "J..JLLLLJJ...", "JJJLJLJLLLL..", "JJLLJLJLLLkL.", "JJ.Luuuuuuu..", "J...JJuuJ...."],
  salmon: [".....zzzzz......", "Z..zzZzzzzzz....", "ZZzVVVVVVVVVVk..", "ZZVVvVVVVVVVVVV.", "ZZ.vvvvvvvvvvv..", "Z....vvv.vv....."],
  lobster: ["..........qq.", "R.R.R....qRq.", ".qqqqqqqq.q..", "RqqRqqRqqqkqq", ".qqqqqqqq.q..", "R.R.R....qRq.", "..........qq."],
};
/** the goods of the fish ponds, drawn like the fish at the lake */
const POND_GOODS = ["tilapia", "salmon", "lobster"];
/** the sign to the Monster Wood: crossed swords and an arrow east, on a post */
let gateSign: HTMLCanvasElement | null = null;
export function drawGateSign(ctx: CanvasRenderingContext2D, x: number, y: number) {
  gateSign ??= makeSprite(
    [
      "..........NR..........",
      "..........NRRR........",
      "..........NRRRRR......",
      "..........NRRR........",
      "..........NR..........",
      "..........N...........",
      "nnnnnnnnnnnnnnnnnnnnnn",
      "nWWWWWWWWWWWWWWWWWWWWn",
      "nWzWWWWzWWWWWWWRWWWWWn",
      "nWzzWWzzWWWWWWWRRWWWWn",
      "nWWzzzzWWWWRRRRRRRWWWn",
      "nWWWzzWWWWWRRRRRRRRWWn",
      "nWWzzzzWWWWRRRRRRRWWWn",
      "nWzzWWzzWWWWWWWRRWWWWn",
      "nWNWWWWNWWWWWWWRWWWWWn",
      "nWWWWWWWWWWWWWWWWWWWWn",
      "nnnnnnnnnnnnnnnnnnnnnn",
      "..........NN..........",
      "..........NN..........",
      "..........NN..........",
      "..........NN..........",
      ".........NNNN.........",
    ],
    { n: "#9a6a3a", N: "#6e4824", W: "#f3e3c3", z: "#7d8190", R: "#e0453a" },
  );
  drawShadow(ctx, x, y - 1, 9);
  ctx.drawImage(gateSign, Math.round(x - gateSign.width / 2), y - gateSign.height + 1);
}

let fishShared: Record<string, HTMLCanvasElement> | null = null;
/** The sprites of what bites, made once per page. */
export function fishSprites(): Record<string, HTMLCanvasElement> {
  fishShared ??= Object.fromEntries(Object.entries(FISH_ART).map(([k, v]) => [k, makeSprite(v, FISH_PAL)]));
  return fishShared;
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

/**
 * The wild land round the farm, seen when the view is wider than the map: the same grass, longer and darker
 * further out, the road along the buildings running off both ways, and woods thickening towards the edges.
 * A canvas the size of the world plus `m` on every side, drawn once; the world's ground is laid over its middle.
 */
export function drawWilds(w: number, h: number, m: number, land: Land | null = null): HTMLCanvasElement {
  // with the drawn trees, at two pixels a map pixel (their own), so they stay sharp
  const k = land ? 2 : 1;
  const c = document.createElement("canvas");
  c.width = (w + m * 2) * k;
  c.height = (h + m * 2) * k;
  const ctx = c.getContext("2d")!;
  ctx.scale(k, k);
  ctx.fillStyle = "#7cc459";
  ctx.fillRect(0, 0, w + m * 2, h + m * 2);
  /** how far outside the farm a point is, 0 on its edge to 1 at the canvas's */
  const out = (x: number, y: number) => Math.min(1, Math.max(0, -x, x - w, -y, y - h) / m);
  for (let y = -m; y < h + m; y += 2)
    for (let x = -m; x < w + m; x += 2) {
      const n = hash(x, y);
      const o = out(x, y);
      if (n > 0.93 - o * 0.25) {
        ctx.fillStyle = o > 0.35 && n > 0.97 ? "#5aa83f" : "#6fbd4f";
        ctx.fillRect(x + m, y + m, 1, 2);
      } else if (n < 0.03) {
        ctx.fillStyle = "#9ad977";
        ctx.fillRect(x + m, y + m, 1, 1);
      }
    }
  // the road comes in from the west, and ends at the Monster Wood's gate
  ctx.fillStyle = "#cfae78";
  ctx.fillRect(0, m + ROAD.y0 - 1, m + ROAD_END + 1, 16);
  ctx.fillStyle = "#e3c58f";
  ctx.fillRect(0, m + ROAD.y0, m + ROAD_END, 14);
  // and the sandy trail runs on south, to the beach
  ctx.fillStyle = "#d8bf8a";
  ctx.fillRect(m + SOUTH_TRAIL.x - 1, m + h - 1, SOUTH_TRAIL.w + 2, m + 1);
  ctx.fillStyle = "#efdcae";
  ctx.fillRect(m + SOUTH_TRAIL.x, m + h - 1, SOUTH_TRAIL.w, m + 1);
  /** on the trail south, or close by it */
  const southward = (x: number, y: number, pad: number) => y > h - 20 && x > SOUTH_TRAIL.x - pad && x < SOUTH_TRAIL.x + SOUTH_TRAIL.w + pad;
  // woods: a tree here and there near the farm, closer together further out; none on the road
  const trees: { x: number; y: number; art: Scenic }[] = [];
  const step = 18;
  for (let gy = -m; gy < h + m + step; gy += step)
    for (let gx = -m; gx < w + m + step; gx += step) {
      const x = gx + (hash(gx, gy + 5) - 0.5) * step;
      const y = gy + (hash(gx + 9, gy) - 0.5) * step;
      const o = out(x, y);
      if (o < 0.02 || (x < ROAD_END && y > ROAD.y0 - 14 && y < ROAD.y1 + 50) || southward(x, y, 22) || hash(gx + 3, gy + 1) > 0.45 + o) continue;
      const r = hash(gx + 7, gy + 7);
      const kind = r < 0.5 ? "pine" : r < 0.85 ? "tree" : "bush";
      trees.push({ x, y, art: sceneryOf(kind, 40 + (((gx * 31 + gy * 17) >>> 0) % 23), land) });
    }
  // and among them, with the drawn art, tall grass and wild flowers
  if (land)
    for (let k2 = 0; k2 < 260; k2++) {
      const x = hash(k2, 31) * (w + m * 2) - m;
      const y = hash(31, k2) * (h + m * 2) - m;
      if (out(x, y) < 0.04 || (x < ROAD_END && y > ROAD.y0 - 10 && y < ROAD.y1 + 6) || southward(x, y, 4)) continue;
      const kind = hash(k2, 5) > 0.8 ? land.flowers : land.grass;
      trees.push({ x, y, art: scenic(kind[k2 % kind.length], 0) });
    }
  trees.sort((p, q) => p.y - q.y);
  for (const t of trees) {
    // the farm's ground is drawn over this canvas: a tree whose crown (or shadow) reached in over the farm would be cut
    // off along its edge in a straight line, so only those clear of it are drawn
    const a = t.art;
    if (t.x - a.ax < w + 1 && t.x - a.ax + a.w > -1 && t.y - a.ay < h + 1 && t.y + Math.max(2, a.h - a.ay) > -1) continue;
    const x = Math.round(t.x + m), y = Math.round(t.y + m);
    putScenic(ctx, t.art, x, y);
  }
  return c;
}

/* ---- scenery: the drawn trees and things once loaded, else the ones made in code */

/** a piece of scenery as it is drawn: its picture, its size and the point it stands on (map pixels), and its shadow's width */
export interface Scenic {
  img: CanvasImageSource;
  w: number;
  h: number;
  ax: number;
  ay: number;
  shadow: number;
}
const scenic = (s: LandSprite, shadow: number): Scenic => ({ img: s.img, w: s.w, h: s.h, ax: s.ax, ay: s.ay, shadow });

export type SceneryKind = "tree" | "pine" | "apple" | "bush" | "rock" | "stump" | "hay";

/** a piece of scenery: drawn when the land's art is there (a variant by seed), else made in code */
export function sceneryOf(kind: SceneryKind, seed: number, land: Land | null): Scenic {
  if (land) {
    const pick = (list: LandSprite[]) => list[seed % list.length];
    if (kind === "tree") return scenic(pick(land.oak), 20);
    if (kind === "pine") return scenic(pick(land.pine), 16);
    if (kind === "apple") return scenic(land.apple[0], 20);
    if (kind === "bush") return scenic(pick(land.bush), 14);
    if (kind === "rock") return scenic(land.rock[seed % 3 === 0 ? 1 : 0], 12);
    if (kind === "stump") return scenic(land.stump[0], 14);
    return scenic(land.hay[0], 13);
  }
  const img = sceneryArt(kind === "hay" ? "bush" : kind === "apple" ? "tree" : kind, seed);
  const big = kind === "tree" || kind === "pine" || kind === "apple";
  return { img, w: img.width, h: img.height, ax: img.width / 2, ay: img.height - (big ? 0 : 1), shadow: big ? 18 : img.width };
}

/* ---- recolouring the drawn art: an orchard tree's fruit, a cottage's roof */

const hsv = (r: number, g: number, b: number): [number, number, number] => {
  const mx = Math.max(r, g, b);
  const d = mx - Math.min(r, g, b);
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx / 255];
};
const rgbOf = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
const fromHsv = (h: number, s: number, v: number) => {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
};
/** a drawn sprite's pixels, changed by `paint`, as a new canvas of the same size */
function repaint(s: LandSprite, paint: (d: Uint8ClampedArray, w: number, h: number) => void, shadow: number): Scenic {
  const c = document.createElement("canvas");
  c.width = s.img.width;
  c.height = s.img.height;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(s.img, 0, 0);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  paint(data.data, c.width, c.height);
  ctx.putImageData(data, 0, 0);
  return { img: c, w: s.w, h: s.h, ax: s.ax, ay: s.ay, shadow };
}

/** the apple tree's leaves, darkest first: what its fruit turns to while it is still green */
const LEAF = ["#114929", "#1b6123", "#2d771d", "#479118", "#62a716", "#7dbc14"].map(rgbOf);
const fruitTrees = new WeakMap<Land, Map<string, Scenic>>();
/**
 * An orchard tree as drawn: the apple tree, its apples in a fruit's colours (light, main, shade) when ripe, or green
 * among the leaves while the fruit grows (colours null)
 */
export function fruitTree(land: Land | null, colours: readonly [string, string, string] | null, seed: number): Scenic {
  if (!land) return sceneryOf("apple", seed, null);
  const mine = fruitTrees.get(land) ?? new Map<string, Scenic>();
  fruitTrees.set(land, mine);
  const key = colours ? colours.join() : "green";
  const known = mine.get(key);
  if (known) return known;
  const [light, main, shade] = (colours ?? []).map(rgbOf);
  const made = repaint(
    land.apple[0],
    (d) => {
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) continue;
        const [h, s, v] = hsv(d[i], d[i + 1], d[i + 2]);
        // the apples: red, not the brown of the trunk
        if (!((h >= 335 || h <= 13) && s > 0.55 && v > 0.3)) continue;
        let c = colours ? (v > 0.93 ? light : v > 0.62 ? main : shade) : LEAF[Math.min(5, Math.floor(v * 6))];
        if (colours && v < 0.45) c = c.map((n) => n * 0.65);
        [d[i], d[i + 1], d[i + 2]] = c;
      }
    },
    20,
  );
  mine.set(key, made);
  return made;
}

const cottages = new WeakMap<Land, Map<string, Scenic>>();
/** a drawn cottage with its roof in another colour: the first cottage's blue roof, turned to the colour's hue */
export function tintedCottage(land: Land, roof: string): Scenic {
  const mine = cottages.get(land) ?? new Map<string, Scenic>();
  cottages.set(land, mine);
  const known = mine.get(roof);
  if (known) return known;
  const [hue] = hsv(...(rgbOf(roof) as [number, number, number]));
  const made = repaint(
    land.cottage[0],
    (d, w, h) => {
      const blue = (p: number) => {
        if (d[p * 4 + 3] < 128) return false;
        const [hh, s] = hsv(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]);
        return hh >= 195 && hh <= 250 && s > 0.3;
      };
      // the roof: the blue that joins the top of the picture (the windows' blue glass is apart from it)
      const roofPx = new Uint8Array(w * h);
      const todo: number[] = [];
      for (let p = 0; p < Math.floor(h * 0.3) * w; p++)
        if (blue(p)) {
          roofPx[p] = 1;
          todo.push(p);
        }
      while (todo.length) {
        const p = todo.pop()!;
        const x = p % w;
        for (const n of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w])
          if (n >= 0 && n < w * h && !roofPx[n] && blue(n)) {
            roofPx[n] = 1;
            todo.push(n);
          }
      }
      for (let p = 0; p < w * h; p++) {
        if (!roofPx[p]) continue;
        const [, s, v] = hsv(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]);
        [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]] = fromHsv(hue, s, v);
      }
    },
    0,
  );
  mine.set(roof, made);
  return made;
}

/** draws a piece of scenery standing on (x, y), with its shadow */
export function putScenic(ctx: CanvasRenderingContext2D, s: Scenic, x: number, y: number) {
  if (s.shadow) drawShadow(ctx, x, y - 1, s.shadow);
  ctx.drawImage(s.img, Math.round((x - s.ax) * 2) / 2, Math.round((y - s.ay) * 2) / 2, s.w, s.h);
}

/** The grass, paths and the field's border, drawn once into a canvas the size of the world. */
export function drawGround(w: number, h: number, land: Land | null = null): HTMLCanvasElement {
  const k = land ? 2 : 1;
  const c = document.createElement("canvas");
  c.width = w * k;
  c.height = h * k;
  const ctx = c.getContext("2d")!;
  ctx.scale(k, k);
  ctx.fillStyle = "#7cc459";
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2) {
      const n = hash(x, y);
      if (n > 0.93) {
        ctx.fillStyle = "#6fbd4f";
        ctx.fillRect(x, y, 1, 2);
      } else if (n < 0.03) {
        ctx.fillStyle = "#9ad977";
        ctx.fillRect(x, y, 1, 1);
      }
    }
  // darker, longer grass in the wild land: everywhere but the farm's tended lawns (and the orchard's mown rows)
  const tended = (x: number, y: number) =>
    (x >= FX && x <= FX + PENS_MAX.x + PENS_MAX.w && y >= FY - 10 && y <= FY + PENS_MAX.y + PENS_MAX.h) || (x >= ORCHARD.x && x <= ORCHARD.x + ORCHARD.w && y >= ORCHARD.y && y <= ORCHARD.y + ORCHARD.h);
  for (let y = 0; y < h; y += 3)
    for (let x = 0; x < w; x += 3) {
      if (tended(x, y) || hash(x + 1, y + 7) < 0.55) continue;
      ctx.fillStyle = hash(x, y + 3) > 0.5 ? "#6fbd4f" : "#5aa83f";
      ctx.fillRect(x, y, 1, 2);
    }
  // the orchard's grass mown in stripes along its rows
  for (let y = ORCHARD.y; y < ORCHARD.y + ORCHARD.h; y++)
    if (Math.floor((y - ORCHARD.y) / 23) % 2 === 0) {
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(ORCHARD.x, y, ORCHARD.w, 1);
    }
  // the dirt road through the farm, the path down between the field and the pens to the jetty, and a lane
  // into the orchard
  const path = (x: number, y: number, pw: number, ph: number) => {
    ctx.fillStyle = "#cfae78";
    ctx.fillRect(x - 1, y - 1, pw + 2, ph + 2);
    ctx.fillStyle = "#e3c58f";
    ctx.fillRect(x, y, pw, ph);
  };
  const jx = FX + 250;
  const lane = ORCHARD_LANE;
  path(0, ROAD.y0, ROAD_END, 14);
  // past the gate the road thins to a trail into the wood
  path(ROAD_END, ROAD.y0 + 3, 12, 8);
  path(ROAD_END + 12, ROAD.y0 + 5, 10, 4);
  path(jx, ROAD.y0, 14, JETTY.y + 4 - ROAD.y0);
  // the lane runs on past the orchard to the path along the orchard houses' doors
  path(lane.x, ROAD.y1, lane.w, GROVE_PATH.y - ROAD.y1);
  path(GROVE_PATH.x, GROVE_PATH.y, GROVE_PATH.w, GROVE_PATH.h);
  // a sandy trail from the lake's south shore off the map, down to the beach
  ctx.fillStyle = "#d8bf8a";
  ctx.fillRect(SOUTH_TRAIL.x - 1, SOUTH_TRAIL.y - 1, SOUTH_TRAIL.w + 2, h - SOUTH_TRAIL.y + 1);
  ctx.fillStyle = "#efdcae";
  ctx.fillRect(SOUTH_TRAIL.x, SOUTH_TRAIL.y, SOUTH_TRAIL.w, h - SOUTH_TRAIL.y);
  ctx.fillStyle = "#e3c58f";
  ctx.fillRect(jx, ROAD.y0, 14, 14);
  ctx.fillRect(lane.x, ROAD.y0, lane.w, 14);
  ctx.fillStyle = "#d2b07a";
  for (let x = 0; x < ROAD_END - 6; x += 7) ctx.fillRect(x + (hash(x, 1) * 5) | 0, ROAD.y0 + 2 + ((hash(x, 2) * 10) | 0), 2, 1);
  for (let y = ROAD.y1; y < JETTY.y; y += 7) ctx.fillRect(jx + 2 + ((hash(3, y) * 10) | 0), y, 1, 2);
  for (let y = ROAD.y1; y < GROVE_PATH.y - 2; y += 7) ctx.fillRect(lane.x + 2 + ((hash(5, y) * (lane.w - 4)) | 0), y, 1, 2);
  for (let x = GROVE_PATH.x + 3; x < GROVE_PATH.x + GROVE_PATH.w - 3; x += 7) ctx.fillRect(x, GROVE_PATH.y + 2 + ((hash(x, 9) * (GROVE_PATH.h - 4)) | 0), 2, 1);
  // pebbles on the paths
  for (let k2 = 0; k2 < 260; k2++) {
    const across = hash(k2, 41) < 0.75;
    const x = across ? (hash(k2, 43) * (ROAD_END - 2)) | 0 : jx + 1 + ((hash(k2, 47) * 12) | 0);
    const y = across ? ROAD.y0 + 1 + ((hash(k2, 45) * 12) | 0) : ROAD.y1 + 1 + ((hash(k2, 49) * (JETTY.y - ROAD.y1 - 6)) | 0);
    ctx.fillStyle = hash(k2, 51) > 0.5 ? "#bfa06c" : "#f1dcad";
    ctx.fillRect(x, y, hash(k2, 53) > 0.7 ? 2 : 1, 1);
  }
  if (land) {
    groundLife(ctx, w, h, land);
    return c;
  }
  // flowers in the grass, in little clumps
  const flowers = ["#ffffff", "#ffd23f", "#ff8fb1", "#b48cff"];
  for (let k = 0; k < 220; k++) {
    const x = (hash(k, 9) * w) | 0;
    const y = (hash(9, k) * h) | 0;
    if ((y > ROAD.y0 - 6 && y < ROAD.y1 + 4) || (x > jx - 6 && x < jx + 20 && y > ROAD.y0)) continue;
    const col = flowers[k % 4];
    for (let j = 0; j < 3; j++) {
      const fx = x + (((hash(k, j) * 6) | 0) - 3);
      const fy = y + (((hash(j, k) * 4) | 0) - 2);
      ctx.fillStyle = "#3c9a3a";
      ctx.fillRect(fx, fy + 1, 1, 1);
      ctx.fillStyle = col;
      ctx.fillRect(fx, fy, 1, 1);
    }
  }
  return c;
}

/**
 * The drawn grass tufts and wild flowers on the ground: a few in the farm's lawns (never on a plot, a pen, a
 * path, a building's step or the lake: where the farm can grow, the land stays clear), more in the wild land,
 * and the clearing in the north wood and the meadow south of the lake full of flowers.
 */
function groundLife(ctx: CanvasRenderingContext2D, w: number, h: number, land: Land) {
  // in the farm's own coordinates, what is kept clear
  const busy = (wx: number, wy: number) => {
    if (wx < ROAD_END + 24 && wy > ROAD.y0 - 4 && wy < ROAD.y1 + 6) return true; // the road and its trail
    if (wx > ORCHARD_LANE.x - 3 && wx < ORCHARD_LANE.x + ORCHARD_LANE.w + 3 && wy > ROAD.y1 && wy < GROVE_PATH.y) return true;
    // the path along the orchard houses, and their lots above it
    if (wx > GROVE_PATH.x - 4 && wx < GROVE_PATH.x + GROVE_PATH.w + 4 && wy > ORCHARD.y + ORCHARD.h + 10 && wy < GROVE_PATH.y + GROVE_PATH.h + 4) return true;
    const x = wx - FX;
    const y = wy - FY;
    if (x < -4 || x > FARM_W + 4 || y < -4 || y > FARM_H + 14) return false;
    return (
      (y < 78 && x < 300) || // the buildings
      (x > 246 && x < 268 && y > 70) || // the path to the jetty
      (x > FIELD_MAX.x && x < FIELD_MAX.x + FIELD_MAX.w && y > FIELD_MAX.y && y < FIELD_MAX.y + FIELD_MAX.h) || // the field, as big as it can grow
      (x > PENS_MAX.x && x < PENS_MAX.x + PENS_MAX.w && y > PENS_MAX.y && y < PENS_MAX.y + PENS_MAX.h) || // the pens and the fish ponds, as many as can be built
      (x > LAKE.x - FX - 28 && x < LAKE.x - FX + LAKE.w + 28 && y > LAKE.y - FY - 16) // the lake
    );
  };
  const flowery = (x: number, y: number) =>
    ((x - CLEARING.x) / CLEARING.rx) ** 2 + ((y - CLEARING.y) / CLEARING.ry) ** 2 < 1 || (x >= MEADOW.x && x <= MEADOW.x + MEADOW.w && y >= MEADOW.y && y <= MEADOW.y + MEADOW.h);
  const inFarm = (x: number, y: number) => x > FX && x < FX + FARM_W && y > FY && y < FY + FARM_H;
  const things: { x: number; y: number; s: LandSprite }[] = [];
  for (let k = 0; k < 2600; k++) {
    const x = 4 + hash(k, 61) * (w - 8);
    const y = 8 + hash(61, k) * (h - 8);
    if (busy(x, y)) continue;
    const bloom = flowery(x, y);
    // how likely a tuft is here: sparse on the lawns, more in the wild, thick where the flowers grow
    const keep = bloom ? 1 : inFarm(x, y) ? 0.09 : 0.2;
    if (hash(k, 63) > keep) continue;
    const list = hash(k, 67) > (bloom ? 0.25 : 0.75) ? land.flowers : land.grass;
    things.push({ x, y, s: list[k % list.length] });
  }
  // grass at the road's edges where nothing stands by it: outside the farm, and past the shop and the pens
  for (let k = 0; k < 60; k++) {
    const x = hash(k, 71) * ROAD_END;
    const below = hash(k, 73) > 0.5;
    const fx = x - FX;
    if (fx > -6 && fx < (below ? PENS_MAX.x + PENS_MAX.w + 4 : 304)) continue;
    if (below && x > ORCHARD_LANE.x - 6 && x < ORCHARD_LANE.x + ORCHARD_LANE.w + 6) continue;
    things.push({ x, y: below ? ROAD.y1 + 5 : ROAD.y0 + 1, s: land.grass[k % 2] });
  }
  things.sort((a, b) => a.y - b.y);
  for (const t of things) ctx.drawImage(t.s.img, Math.round(t.x - t.s.ax), Math.round(t.y - t.s.ay), t.s.w, t.s.h);
}

/* ---- scenery: trees, pines, bushes, rocks and stumps, made in code (each a little different) */

const sceneryCache = new Map<string, HTMLCanvasElement>();

/** fills a shape given by a test, shaded from the top left, with an ink outline */
function blob(w: number, h: number, inside: (x: number, y: number) => boolean, shade: (x: number, y: number) => string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && inside(x, y);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (at(x, y)) {
        ctx.fillStyle = shade(x, y);
        ctx.fillRect(x, y, 1, 1);
      } else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) {
        ctx.fillStyle = INK;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  return c;
}

/** A piece of scenery, drawn with its foot at the bottom middle of the canvas. */
export function sceneryArt(kind: "tree" | "pine" | "bush" | "rock" | "stump", seed: number): HTMLCanvasElement {
  const key = `${kind}:${seed}`;
  const hit = sceneryCache.get(key);
  if (hit) return hit;
  let c: HTMLCanvasElement;
  const n = (x: number, y: number) => hash(x + seed * 13, y + seed * 7);
  if (kind === "tree" || kind === "pine") {
    const w = kind === "tree" ? 28 : 22;
    const h = kind === "tree" ? 34 : 38;
    c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    // the trunk
    const tx = Math.floor(w / 2) - 2;
    px(ctx, INK, tx - 1, h - 13, 6, 13);
    px(ctx, "#8a5a32", tx, h - 12, 4, 12);
    px(ctx, "#6b4426", tx + 3, h - 12, 1, 12);
    px(ctx, "#a8723f", tx, h - 12, 1, 12);
    let crown: HTMLCanvasElement;
    if (kind === "tree") {
      const lean = Math.round((n(1, 1) - 0.5) * 4);
      const balls = [
        [14 + lean, 10, 9.5],
        [8, 15, 7],
        [20, 15, 7],
        [14, 18, 7],
      ] as const;
      crown = blob(
        w,
        h - 8,
        (x, y) => balls.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r),
        (x, y) => {
          const l = ((x - 14) * -0.55 + (y - 12) * -0.85) / 10 + (n(x, y) - 0.5) * 0.5;
          return l > 0.55 ? "#a6e47a" : l > 0.1 ? "#6fc64b" : l > -0.45 ? "#4fae45" : "#2f8a3a";
        },
      );
      // fruit on some trees
      if (n(5, 5) > 0.6) {
        const cctx = crown.getContext("2d")!;
        for (let k = 0; k < 5; k++) px(cctx, "#e0453a", 6 + ((n(k, 2) * 16) | 0), 8 + ((n(2, k) * 12) | 0), 1, 1);
      }
    } else {
      crown = blob(
        w,
        h - 6,
        (x, y) => {
          // three tiers, each wider at its foot
          const tiers = [
            [2, 13],
            [10, 22],
            [18, 31],
          ];
          return tiers.some(([top, foot]) => y >= top && y <= foot && Math.abs(x - w / 2 + 0.5) <= ((y - top) / (foot - top)) * (w / 2 - 1) + 1);
        },
        (x, y) => {
          const l = (w / 2 - x) / (w / 2) + (n(x, y) - 0.5) * 0.6 - ((y % 9) > 6 ? 0.4 : 0);
          return l > 0.5 ? "#6fbf6e" : l > 0 ? "#3f9a5c" : l > -0.5 ? "#2e7d4f" : "#225f3c";
        },
      );
    }
    ctx.drawImage(crown, 0, 0);
  } else if (kind === "bush") {
    c = blob(
      16,
      11,
      (x, y) => [[5, 6, 4.5], [10, 5, 5], [8, 7, 4]].some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r) && y < 10,
      (x, y) => {
        const l = ((8 - x) * 0.5 + (5 - y) * 0.9) / 5 + (n(x, y) - 0.5) * 0.5;
        return l > 0.5 ? "#8fd65e" : l > -0.1 ? "#5cb447" : "#38893a";
      },
    );
    if (n(3, 3) > 0.5) {
      const cctx = c.getContext("2d")!;
      for (let k = 0; k < 4; k++) px(cctx, k % 2 ? "#ff8fb1" : "#ffffff", 3 + ((n(k, 4) * 10) | 0), 2 + ((n(4, k) * 5) | 0), 1, 1);
    }
  } else if (kind === "rock") {
    c = blob(
      11,
      8,
      (x, y) => ((x - 5) / 5) ** 2 + ((y - 4.5) / 3.6) ** 2 <= 1 && y < 7,
      (x, y) => {
        const l = ((5 - x) * 0.6 + (4 - y) * 0.9) / 4;
        return l > 0.5 ? "#e4e6ee" : l > -0.2 ? "#b9bdc9" : "#8f94a3";
      },
    );
  } else {
    c = blob(
      11,
      8,
      (x, y) => ((x - 5) / 5) ** 2 + ((y - 4) / 3.4) ** 2 <= 1 && y < 7,
      (x, y) => {
        if (y >= 4) return "#7a4c2a";
        const r = Math.hypot(x - 5, (y - 2.5) * 1.6);
        return r < 1.2 ? "#a8723f" : r < 2.6 ? "#e3b77a" : r < 3.4 ? "#c8945a" : "#e3b77a";
      },
    );
  }
  sceneryCache.set(key, c);
  return c;
}

/** a soft shadow on the ground, under a tree or a walker */
const shadowCache = new Map<number, HTMLCanvasElement>();
export function drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  // made once per width, then pasted: a path filled each frame for every walker costs the GPU far more
  const key = Math.round(w * 2) / 2;
  let img = shadowCache.get(key);
  if (!img) {
    const h = Math.max(1.5, key / 6);
    img = document.createElement("canvas");
    img.width = Math.ceil(key) + 2;
    img.height = Math.ceil(h * 2) + 2;
    const c = img.getContext("2d")!;
    c.globalAlpha = 0.18;
    c.fillStyle = INK;
    c.beginPath();
    c.ellipse(img.width / 2, img.height / 2, key / 2, h, 0, 0, Math.PI * 2);
    c.fill();
    shadowCache.set(key, img);
  }
  ctx.drawImage(img, x - img.width / 2, y - img.height / 2);
}

/* ---- the lake and its jetty */

/** The lake, drawn once: water in an oval with a sandy shore, reeds and lily pads, and the jetty's planks. */
export function drawLake(r: { x: number; y: number; w: number; h: number }, jetty: { x: number; y: number; w: number; h: number }): HTMLCanvasElement {
  const pad = 4;
  const c = document.createElement("canvas");
  c.width = r.w + pad * 2;
  c.height = r.h + pad * 2;
  const ctx = c.getContext("2d")!;
  const cx = r.w / 2 + pad;
  const cy = r.h / 2 + pad;
  const d = (x: number, y: number, grow = 0) => ((x - cx) / (r.w / 2 + grow)) ** 2 + ((y - cy) / (r.h / 2 + grow)) ** 2;
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++) {
      const k = d(x + 0.5, y + 0.5);
      let col: string | null = null;
      if (k <= 1) col = k > 0.78 ? "#4fa3d9" : y < cy - r.h / 4 + hash(x, 3) * 2 ? "#7fcdf5" : "#6cc0ef";
      else if (d(x + 0.5, y + 0.5, 1.5) <= 1) col = INK;
      else if (d(x + 0.5, y + 0.5, 3.5) <= 1) col = hash(x, y) > 0.5 ? "#e8d29a" : "#dcc185";
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  // lily pads and reeds
  for (const [lx, ly] of [
    [r.w * 0.22, r.h * 0.62],
    [r.w * 0.3, r.h * 0.74],
    [r.w * 0.8, r.h * 0.55],
  ]) {
    px(ctx, INK, pad + lx - 3, pad + ly - 2, 7, 4);
    px(ctx, "#5cb447", pad + lx - 2, pad + ly - 1, 5, 2);
    px(ctx, "#3c9a3a", pad + lx, pad + ly - 1, 1, 1);
  }
  px(ctx, "#ff8fb1", pad + r.w * 0.8, pad + r.h * 0.55 - 2, 2, 1);
  for (const rx of [6, 9, r.w - 8, r.w - 5]) {
    const top = pad + r.h * 0.45 + hash(rx, 1) * 4;
    px(ctx, "#3c9a3a", pad + rx, top, 1, 8);
    px(ctx, "#7a4a22", pad + rx, top - 2, 1, 3);
  }
  // the jetty: planks across, posts at the corners
  const jx = jetty.x - r.x + pad;
  const jy = jetty.y - r.y + pad;
  px(ctx, INK, jx - 1, Math.max(0, jy), jetty.w + 2, jetty.h + 1);
  for (let y = Math.max(0, jy); y < jy + jetty.h; y += 3) {
    px(ctx, "#c8945a", jx, y, jetty.w, 2);
    px(ctx, "#a8723f", jx, y + 2, jetty.w, 1);
  }
  for (const [ox, oy] of [
    [-2, jetty.h - 3],
    [jetty.w, jetty.h - 3],
    [-2, 10],
    [jetty.w, 10],
  ]) {
    px(ctx, INK, jx + ox - 1, jy + oy - 1, 4, 6);
    px(ctx, "#7a4c2a", jx + ox, jy + oy, 2, 4);
  }
  return c;
}

/** a duck facing right, drawn at half size (two of its pixels to a map pixel) */
const DUCK = [
  "...........GGG...",
  "..........GgggG..",
  "..........GgkgGoo",
  "...........gggo..",
  "z...........ww...",
  "zwwwwwwwwwwwwww..",
  ".wwzzzzzzwwwwww..",
  "..wwwzzzwwwwww...",
  "...wwwwwwwwww....",
];
const DUCK_PAL = { w: "#ffffff", z: "#c9ccd6", g: "#2c8644", G: "#1f6a34", k: "#1f1b2e", o: "#f28a2e" };
let ducks: { right: HTMLCanvasElement; left: HTMLCanvasElement } | null = null;

/** The lake's life, each frame: sparkles drifting on the water and two ducks paddling round. */
export function drawLakeLife(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }, t: number, night: boolean) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  for (let k = 0; k < 6; k++) {
    const a = t / 2400 + k * 1.7;
    const sx = Math.round(cx + Math.cos(a) * r.w * 0.3 * (0.5 + hash(k, 1) / 2));
    const sy = Math.round(cy + Math.sin(a * 1.3) * r.h * 0.25);
    if (Math.sin(t / 300 + k * 2) > 0.2) px(ctx, night ? "#9fb8ff" : "#ffffff", sx, sy, 2, 1);
  }
  for (let k = 0; k < 2; k++) {
    const a = t / 9000 + k * Math.PI;
    const dx = Math.round(cx - 24 + Math.cos(a) * r.w * 0.18);
    const dy = Math.round(cy + 4 + Math.sin(a) * r.h * 0.16);
    const right = -Math.sin(a) > 0;
    const bobY = Math.round(Math.sin(t / 400 + k) * 0.6);
    // a duck at half-pixel detail, like the drawn art: white body, green head, orange beak
    ducks ??= { right: makeSprite(DUCK, DUCK_PAL), left: makeSprite(DUCK, DUCK_PAL, true, true) };
    const img = right ? ducks.right : ducks.left;
    ctx.drawImage(img, dx - Math.floor(img.width / 2) / 2, dy - Math.floor(img.height / 2) / 2 + 1 + bobY, img.width / 2, img.height / 2);
    px(ctx, "rgba(255,255,255,0.6)", dx - 5, dy + 2 + bobY, 2, 1);
  }
}

/* ---- land for sale: wild grass over the next plots or pens, and a sign with the price */

type Box = { x: number; y: number; w: number; h: number };
const memoCache = new Map<string, HTMLCanvasElement>();
/**
 * Draws something that does not move once, into a picture of its own, and after that only pastes the picture:
 * one drawImage a frame in place of hundreds of little rectangles, which is what keeps a weak laptop smooth.
 */
function memo(ctx: CanvasRenderingContext2D, key: string, r: Box, draw: (c: CanvasRenderingContext2D) => void, pad = 4) {
  let img = memoCache.get(key);
  if (!img) {
    img = document.createElement("canvas");
    img.width = Math.ceil(r.w) + pad * 2;
    img.height = Math.ceil(r.h) + pad * 2;
    const c = img.getContext("2d")!;
    c.translate(pad - r.x, pad - r.y);
    draw(c);
    memoCache.set(key, img);
  }
  ctx.drawImage(img, r.x - pad, r.y - pad);
}
const boxKey = (r: Box) => `${r.x},${r.y},${r.w},${r.h}`;

export function drawForSale(ctx: CanvasRenderingContext2D, r: Box, price: number) {
  memo(ctx, `sale:${boxKey(r)}:${price}`, r, (c) => forSale(c, r, price));
}
function forSale(ctx: CanvasRenderingContext2D, r: Box, price: number) {
  // the outline of what can be bought, staked out with a dashed rope
  ctx.globalAlpha = 0.5;
  for (let x = r.x; x < r.x + r.w; x += 4) {
    px(ctx, "#f3e3c3", x, r.y, 2, 1);
    px(ctx, "#f3e3c3", x, r.y + r.h - 1, 2, 1);
  }
  for (let y = r.y; y < r.y + r.h; y += 4) {
    px(ctx, "#f3e3c3", r.x, y, 1, 2);
    px(ctx, "#f3e3c3", r.x + r.w - 1, y, 1, 2);
  }
  ctx.globalAlpha = 1;
  // tufts of wild grass, a few leaning
  for (let k = 0; k < Math.floor((r.w * r.h) / 90); k++) {
    const gx = r.x + 3 + ((hash(k, r.x) * (r.w - 6)) | 0);
    const gy = r.y + 4 + ((hash(r.y, k) * (r.h - 6)) | 0);
    const sway = hash(k, r.y + 7) > 0.7 ? 1 : 0;
    px(ctx, "#4f9e3a", gx, gy - 2, 1, 3);
    px(ctx, "#5cb447", gx - 1 + sway, gy - 3, 1, 2);
    px(ctx, "#5cb447", gx + 1 + sway, gy - 3, 1, 2);
  }
  // the sign: a post and a board with a coin and the price
  const sx = Math.round(r.x + r.w / 2);
  const sy = Math.round(r.y + r.h / 2);
  px(ctx, INK, sx - 1, sy - 4, 3, 12);
  px(ctx, "#8a5a32", sx, sy - 3, 1, 10);
  const digits = String(price).length;
  const bw = 10 + digits * 4;
  px(ctx, INK, sx - bw / 2 - 1, sy - 12, bw + 2, 11);
  px(ctx, "#f3e3c3", sx - bw / 2, sy - 11, bw, 9);
  px(ctx, "#c8945a", sx - bw / 2, sy - 3, bw, 1);
  const cx = sx - bw / 2 + 2;
  px(ctx, INK, cx, sy - 10, 6, 6);
  px(ctx, "#ffd23f", cx + 1, sy - 9, 4, 4);
  px(ctx, "#c9a23c", cx + 3, sy - 8, 1, 2);
  drawDigits(ctx, cx + 8, sy - 9, String(price), INK);
}

const DIGITS: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "011", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
  "+": ["000", "010", "111", "010", "000"],
  "-": ["000", "000", "111", "000", "000"],
  X: ["101", "101", "010", "101", "101"],
  P: ["110", "101", "110", "100", "100"],
  "!": ["010", "010", "010", "000", "010"],
};

/** a coin, for floating labels */
export function coinIcon(): HTMLCanvasElement {
  return makeSprite([".yy.", "yfYy", "yfYy", ".yy."], { ...BASE, y: "#ffd23f", f: "#fff3b0", Y: "#c9a23c" });
}
/** digits in a 3×5 pixel font, left to right from (x, y) */
export function drawDigits(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string) {
  ctx.fillStyle = color;
  [...text].forEach((ch, k) => {
    const g = DIGITS[ch];
    if (!g) return;
    g.forEach((row, ry) => [...row].forEach((b, rx) => b === "1" && ctx.fillRect(x + k * 4 + rx, y + ry, 1, 1)));
  });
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

export function drawHome(ctx: CanvasRenderingContext2D, r: Box) {
  memo(ctx, `home:${boxKey(r)}`, r, (c) => home(c, r));
}
function home(ctx: CanvasRenderingContext2D, r: Box) {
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

export function drawBarn(ctx: CanvasRenderingContext2D, r: Box) {
  memo(ctx, `barn:${boxKey(r)}`, r, (c) => barn(c, r));
}
function barn(ctx: CanvasRenderingContext2D, r: Box) {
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

export function drawShop(ctx: CanvasRenderingContext2D, r: Box) {
  memo(ctx, `shop:${boxKey(r)}`, r, (c) => shop(c, r));
}
function shop(ctx: CanvasRenderingContext2D, r: Box) {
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
export function drawBoard(ctx: CanvasRenderingContext2D, r: Box, notes: number) {
  memo(ctx, `board:${boxKey(r)}:${notes}`, r, (c) => board(c, r, notes));
}
function board(ctx: CanvasRenderingContext2D, r: Box, notes: number) {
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

/** dry and watered soil: sunlit, its body, shade, the furrow's floor, light clods, dark specks, stones */
const SOIL = {
  dry: { lit: "#c98d5c", body: "#a86b3c", shade: "#8c5532", deep: "#6a3e20", clod: "#bb7e4d", speck: "#93582f", stone: "#dccab0" },
  wet: { lit: "#8f5b37", body: "#6c4125", shade: "#57331c", deep: "#3a2110", clod: "#7d4d2d", speck: "#5e381f", stone: "#a99682" },
};
const plotCache = new Map<string, HTMLCanvasElement>();

/**
 * A bed of tilled soil in the grass: rounded corners, a sunlit rim, two ridges heaped up where the plants grow
 * with a deep furrow between them, clods, specks and stones all over, a shadow on the grass and tufts of grass
 * creeping over its edge; darker, with water glinting in the furrows, once watered. Drawn once per place and
 * state, then reused every frame.
 */
function plotArt(w: number, h: number, wet: boolean, seed: number): HTMLCanvasElement {
  const o = 2; // room round the bed for its shadow and the grass
  const c = document.createElement("canvas");
  c.width = w + o * 2;
  c.height = h + o * 2 + 1;
  const ctx = c.getContext("2d")!;
  const soil = wet ? SOIL.wet : SOIL.dry;
  const inside = (x: number, y: number) => {
    // a rectangle with its corners cut, so the bed looks dug, not boxed
    const cx = Math.min(x, w - 1 - x);
    const cy = Math.min(y, h - 1 - y);
    return x >= 0 && y >= 0 && x < w && y < h && !(cx + cy < 2);
  };
  // shadow on the grass below and to the right
  ctx.globalAlpha = 0.2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (inside(x, y) && !inside(x - 1, y - 2)) px(ctx, INK, o + x + 1, o + y + 2, 1, 1);
  ctx.globalAlpha = 1;
  // the bed, pixel by pixel: rim, ridges, furrow, noise
  const ridge = (y: number) => {
    // two ridges, under the two rows of plants (their feet at y 15 and 31), the furrow between them
    if (y >= 15 && y <= 17) return "furrow";
    const top = y < 15 ? 2 : 18;
    const bottom = y < 15 ? 14 : h - 3;
    if (y <= top) return "lit";
    if (y >= bottom - 1) return "shade";
    return "body";
  };
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      let color: string;
      if (edge) color = INK;
      else if (!inside(x, y - 2) || !inside(x - 2, y)) color = soil.lit; // the sunlit rim, top and left
      else if (!inside(x, y + 2) || !inside(x + 2, y)) color = soil.deep; // the shaded rim, bottom and right
      else {
        const band = ridge(y);
        color = band === "lit" ? soil.lit : band === "shade" ? soil.shade : band === "furrow" ? (y === 16 ? soil.deep : soil.shade) : soil.body;
        const n = hash(x + seed * 3, y + seed);
        if (band !== "furrow") {
          if (n > 0.9) color = soil.clod;
          else if (n < 0.1) color = soil.speck;
          // the ridge's top is broken here and there
          if (band === "lit" && n > 0.55 && n < 0.7) color = soil.body;
        }
      }
      px(ctx, color, o + x, o + y, 1, 1);
    }
  // a few stones, each with its shadow
  for (let k = 0; k < 4; k++) {
    const x = 4 + Math.floor(hash(k + seed, 11) * (w - 8));
    const y = 4 + Math.floor(hash(11, k + seed) * (h - 8));
    if (y >= 14 && y <= 18) continue;
    px(ctx, soil.stone, o + x, o + y, k % 2 ? 2 : 1, 1);
    px(ctx, soil.deep, o + x, o + y + 1, k % 2 ? 2 : 1, 1);
  }
  if (wet) {
    // water standing in the furrow and on the ridges catches the light
    for (let x = 3; x < w - 4; x += 3) if (hash(x + seed, 5) > 0.35) px(ctx, "#79b3df", o + x, o + 16, 2, 1);
    for (let k = 0; k < 8; k++) px(ctx, "#a7744c", o + 3 + Math.floor(hash(k, seed + 3) * (w - 6)), o + 3 + Math.floor(hash(seed + 3, k) * (h - 6)), 1, 1);
  }
  // grass creeping over the edge
  const tuft = (x: number, y: number) => {
    px(ctx, "#4f9e3a", x, y, 1, 2);
    px(ctx, "#6fc64b", x + 1, y - 1, 1, 3);
    px(ctx, "#4f9e3a", x + 2, y, 1, 2);
  };
  if (hash(seed, 1) > 0.25) tuft(o - 1, o + h - 3);
  if (hash(seed, 2) > 0.45) tuft(o + w - 3, o + h);
  if (hash(seed, 3) > 0.55) tuft(o + w - 2, o + 1);
  if (hash(seed, 4) > 0.6) tuft(o + 6, o - 1);
  return c;
}

export function drawPlot(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }, wet: boolean) {
  const key = `${r.x},${r.y},${r.w},${r.h},${wet}`;
  let art = plotCache.get(key);
  if (!art) {
    art = plotArt(r.w, r.h, wet, (r.x * 7 + r.y * 13) % 97);
    plotCache.set(key, art);
  }
  ctx.drawImage(art, r.x - 2, r.y - 2);
}

/** A pen: straw floor inside a wooden fence. */
export function drawPen(ctx: CanvasRenderingContext2D, r: Box) {
  memo(ctx, `pen:${boxKey(r)}`, r, (c) => pen(c, r));
}
function pen(ctx: CanvasRenderingContext2D, r: Box) {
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
    ctx.arc(FX + w / 2, FY + 150, 210 - k * 3, Math.PI * 1.08, Math.PI * 1.92);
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

/**
 * A villager's cottage, filling its lot: timber walls under a roof in the villager's colour, a door with a step,
 * a window either side with a flower box, a chimney. Drawn once and pasted after.
 */
export function drawCottage(ctx: CanvasRenderingContext2D, r: Box, roofColor: string, roofShade: string) {
  memo(ctx, `cottage:${boxKey(r)}:${roofColor}`, r, (c) => cottage(c, r, roofColor, roofShade), 6);
}
function cottage(ctx: CanvasRenderingContext2D, r: Box, color: string, shade: string) {
  const wallY = r.y + 20;
  const wallH = r.h - 20;
  // the chimney, behind the roof
  px(ctx, INK, r.x + r.w - 15, r.y + 1, 8, 12);
  px(ctx, "#b0756a", r.x + r.w - 14, r.y + 2, 6, 10);
  px(ctx, "#8f5a50", r.x + r.w - 14, r.y + 2, 6, 2);
  walls(ctx, r.x + 4, wallY, r.w - 8, wallH, "#f3e3c3", "#d8c29b");
  // timber posts at the corners and a beam under the eaves
  px(ctx, "#8a5a32", r.x + 4, wallY, 2, wallH - 2);
  px(ctx, "#8a5a32", r.x + r.w - 6, wallY, 2, wallH - 2);
  px(ctx, "#8a5a32", r.x + 4, wallY + 2, r.w - 8, 1);
  roof(ctx, r.x, r.y, r.w, 22, color, shade);
  // the door, its step and its knob
  const dx = r.x + r.w / 2 - 5;
  px(ctx, INK, dx - 1, r.y + r.h - 15, 12, 15);
  px(ctx, "#8a5a32", dx, r.y + r.h - 14, 10, 14);
  px(ctx, "#6e4526", dx + 4, r.y + r.h - 14, 1, 14);
  px(ctx, "#ffd23f", dx + 7, r.y + r.h - 7, 1, 1);
  px(ctx, INK, dx - 3, r.y + r.h, 16, 2);
  px(ctx, "#b9b2a4", dx - 2, r.y + r.h, 14, 1);
  // a window each side, with a box of flowers under it
  for (const wx of [r.x + 9, r.x + r.w - 17]) {
    windowAt(ctx, wx, wallY + 6);
    px(ctx, INK, wx - 1, wallY + 14, 10, 3);
    px(ctx, "#9a6a3c", wx, wallY + 14, 8, 2);
    px(ctx, "#e8516a", wx + 1, wallY + 13, 2, 1);
    px(ctx, "#ffd23f", wx + 4, wallY + 13, 2, 1);
    px(ctx, "#e8516a", wx + 6, wallY + 13, 1, 1);
  }
}

/** A lot waiting for a house: levelled earth with a stake at each corner, a rope between them, and planks ready. */
export function drawLot(ctx: CanvasRenderingContext2D, r: Box) {
  memo(ctx, `lot:${boxKey(r)}`, r, (c) => lot(c, r));
}
function lot(ctx: CanvasRenderingContext2D, r: Box) {
  const y0 = r.y + 16;
  const h = r.h - 14;
  px(ctx, "#c99c62", r.x + 3, y0 + 1, r.w - 6, h - 2);
  px(ctx, "#b88a52", r.x + 3, y0 + h - 3, r.w - 6, 2);
  for (let k = 0; k < 14; k++) px(ctx, "#a97c47", r.x + 6 + ((k * 23) % (r.w - 12)), y0 + 4 + ((k * 11) % (h - 8)), 2, 1);
  // the rope round it, and the stakes
  px(ctx, "#e9dcc0", r.x + 2, y0 + 1, r.w - 4, 1);
  px(ctx, "#e9dcc0", r.x + 2, y0 + h - 2, r.w - 4, 1);
  px(ctx, "#e9dcc0", r.x + 2, y0 + 1, 1, h - 2);
  px(ctx, "#e9dcc0", r.x + r.w - 3, y0 + 1, 1, h - 2);
  for (const [sx, sy] of [[r.x + 1, y0 - 3], [r.x + r.w - 4, y0 - 3], [r.x + 1, y0 + h - 5], [r.x + r.w - 4, y0 + h - 5]]) {
    px(ctx, INK, sx, sy, 3, 7);
    px(ctx, "#b07a44", sx + 1, sy + 1, 1, 5);
  }
  // a stack of planks
  const px0 = r.x + r.w - 22;
  const py0 = y0 + h - 12;
  for (let k = 0; k < 3; k++) {
    px(ctx, INK, px0 - 1, py0 + k * 3 - 1, 16, 4);
    px(ctx, k % 2 ? "#c4884c" : "#d69a5a", px0, py0 + k * 3, 14, 2);
  }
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

/* ---- inside the barn */

type R = { x: number; y: number; w: number; h: number };

/**
 * The barn's room, drawn once: plank walls with beams and a window, a plank floor, a shelf on the back wall
 * for each of the first six goods, two racks for the other six, hay in the corners and the mat at the door.
 */
export function drawBarnRoom(w: number, h: number, shelves: R[], door: R): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  // floor planks, staggered joints
  px(ctx, "#c99a5b", 0, 0, w, h);
  for (let y = 46; y < h; y += 8) {
    px(ctx, "#b5864a", 0, y, w, 1);
    const shift = ((y / 8) % 2) * 20;
    for (let x = shift; x < w; x += 40) px(ctx, "#a8783f", x, y + 1, 1, 7);
  }
  for (let k = 0; k < 60; k++) px(ctx, "#b88b50", (hash(k, 4) * w) | 0, 48 + ((hash(4, k) * (h - 50)) | 0), 2, 1);
  // back wall: vertical planks, a beam on top and a skirting board
  px(ctx, "#9c3a2f", 0, 0, w, 46);
  for (let x = 0; x < w; x += 6) px(ctx, "#86302a", x, 0, 1, 46);
  px(ctx, "#5a3a2a", 0, 0, w, 6);
  px(ctx, INK, 0, 6, w, 1);
  px(ctx, "#6b4a3a", 0, 42, w, 4);
  px(ctx, INK, 0, 46, w, 1);
  // the window in the middle, with a sign under it
  const wx = w / 2 - 10;
  px(ctx, INK, wx - 1, 10, 22, 16);
  px(ctx, "#8fd3ff", wx, 11, 20, 14);
  px(ctx, "#cdeeff", wx + 2, 13, 5, 4);
  px(ctx, INK, wx + 10, 11, 1, 14);
  px(ctx, INK, wx, 18, 20, 1);
  px(ctx, INK, wx - 2, 29, 24, 10);
  px(ctx, "#f3e3c3", wx - 1, 30, 22, 8);
  for (let k = 0; k < 4; k++) px(ctx, "#8a5a32", wx + 2 + k * 5, 33, 3, 2);
  // shelves: a board on brackets on the wall, or a rack standing on the floor
  for (const r of shelves) {
    if (r.y < 40) {
      const by = r.y + r.h - 4;
      px(ctx, INK, r.x - 2, by - 1, r.w + 4, 5);
      px(ctx, "#d9a868", r.x - 1, by, r.w + 2, 2);
      px(ctx, "#a8783f", r.x - 1, by + 2, r.w + 2, 1);
      px(ctx, INK, r.x + 3, by + 3, 2, 3);
      px(ctx, INK, r.x + r.w - 5, by + 3, 2, 3);
    } else {
      const ty = r.y + r.h - 12;
      px(ctx, INK, r.x - 2, ty - 1, r.w + 4, 14);
      px(ctx, "#d9a868", r.x - 1, ty, r.w + 2, 3);
      px(ctx, "#a8783f", r.x - 1, ty + 3, r.w + 2, 9);
      px(ctx, "#8a5a32", r.x + 3, ty + 6, r.w - 6, 1);
      px(ctx, "#ffd23f", r.x + r.w / 2 - 1, ty + 8, 2, 1);
    }
  }
  // hay bales in the lower corners
  for (const hx of [4, w - 26]) {
    px(ctx, INK, hx - 1, h - 25, 24, 18);
    px(ctx, "#f0cf5c", hx, h - 24, 22, 16);
    px(ctx, "#c9a23c", hx, h - 18, 22, 1);
    px(ctx, "#c9a23c", hx, h - 12, 22, 1);
    px(ctx, "#a8783f", hx + 7, h - 24, 1, 16);
    px(ctx, "#a8783f", hx + 15, h - 24, 1, 16);
  }
  // the way out: a mat in the doorway, with the light of outside below it
  px(ctx, "#7cc459", door.x, h - 3, door.w, 3);
  px(ctx, INK, door.x - 1, door.y - 1, door.w + 2, 1);
  px(ctx, "#e0453a", door.x, door.y, door.w, door.h - 3);
  for (let x = door.x + 2; x < door.x + door.w - 2; x += 4) px(ctx, "#a8302a", x, door.y + 2, 2, door.h - 7);
  return c;
}

/**
 * What is in reach, shown as chosen: four corners round it, light with a dark edge so they read on any ground,
 * breathing out and in by half a pixel at a time (crisp, like the art) rather than blinking.
 */
export function drawFocus(ctx: CanvasRenderingContext2D, r: Box, t: number) {
  const o = 1.5 + Math.round(Math.sin(t / 260) + 1) * 0.5;
  const x0 = Math.round((r.x - o) * 2) / 2;
  const y0 = Math.round((r.y - o) * 2) / 2;
  const x1 = Math.round((r.x + r.w + o) * 2) / 2;
  const y1 = Math.round((r.y + r.h + o) * 2) / 2;
  const L = Math.max(2.5, Math.min(6, Math.round(Math.min(r.w, r.h) / 3)));
  const T = 1;
  const corners: [number, number, number, number][] = [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ];
  // a rectangle given by a corner and a size that may run either way
  const fr = (x: number, y: number, w: number, h: number) => ctx.fillRect(Math.min(x, x + w), Math.min(y, y + h), Math.abs(w), Math.abs(h));
  ctx.fillStyle = INK;
  for (const [X, Y, dx, dy] of corners) {
    fr(X - dx * 0.5, Y - dy * 0.5, dx * (L + 1), dy * (T + 1));
    fr(X - dx * 0.5, Y - dy * 0.5, dx * (T + 1), dy * (L + 1));
  }
  ctx.fillStyle = "#fff6c8";
  for (const [X, Y, dx, dy] of corners) {
    fr(X, Y, dx * L, dy * T);
    fr(X, Y, dx * T, dy * L);
  }
}

/** A tag with a number, for how many of a good are on its shelf. */
export function drawCount(ctx: CanvasRenderingContext2D, cx: number, y: number, n: number) {
  const text = String(n);
  const w = text.length * 4 + 3;
  px(ctx, INK, Math.round(cx - w / 2) - 1, y - 1, w + 2, 9);
  px(ctx, n > 0 ? "#ffffff" : "#c9ccd6", Math.round(cx - w / 2), y, w, 7);
  // a 3x5 pixel font for the digits
  const DIGITS = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111"];
  [...text].forEach((d, k) => {
    const bits = DIGITS[+d];
    for (let b = 0; b < 15; b++) if (bits[b] === "1") px(ctx, INK, Math.round(cx - w / 2) + 2 + k * 4 + (b % 3), y + 1 + Math.floor(b / 3), 1, 1);
  });
}

/* ---- weather and light, drawn over the scene */

/** Soft shadows of clouds drifting over the map, in world units. */
export function drawCloudShadows(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, alpha: number) {
  ctx.fillStyle = `rgba(31,27,46,${alpha})`;
  for (let k = 0; k < 4; k++) {
    const cw = 90 + k * 25;
    const x = ((t / 1000) * (6 + k * 2) + k * 137) % (w + cw * 2) - cw;
    const y = (k * 71) % h;
    ctx.beginPath();
    ctx.ellipse(x, y + 20, cw / 2, 22 + k * 4, 0, 0, Math.PI * 2);
    ctx.ellipse(x + cw / 3, y + 8, cw / 3, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Rain over the view: slanted streaks falling, and splashes on the ground; in view units. */
export function drawRain(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.fillStyle = "rgba(46,64,96,0.16)";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(205,228,255,0.75)";
  const n = Math.round((w * h) / 900);
  for (let k = 0; k < n; k++) {
    const sx = hash(k, 1) * (w + 40);
    const speed = 160 + hash(k, 2) * 80;
    const y = ((t / 1000) * speed + hash(k, 3) * h) % (h + 10) - 10;
    const x = (sx - y * 0.25 + w) % (w + 40) - 20;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 4);
    ctx.fillRect(Math.round(x) - 1, Math.round(y) + 4, 1, 2);
  }
  ctx.fillStyle = "rgba(225,240,255,0.6)";
  for (let k = 0; k < n / 4; k++) {
    const life = ((t / 400 + hash(k, 5)) % 1);
    if (life > 0.4) continue;
    const x = Math.round(hash(k, 6 + Math.floor(t / 400 + hash(k, 5))) * w);
    const y = Math.round(hash(7 + Math.floor(t / 400 + hash(k, 5)), k) * h);
    ctx.fillRect(x - 1, y, 1, 1);
    ctx.fillRect(x + 1, y, 1, 1);
    ctx.fillRect(x, y - 1, 1, 1);
  }
}

/**
 * Snow for the Winter Festival, in view units: heavy flakes drifting down and sideways when it snows (the
 * festival's rain), a few slow ones otherwise.
 */
export function drawSnow(ctx: CanvasRenderingContext2D, w: number, h: number, t: number, heavy: boolean) {
  if (heavy) {
    ctx.fillStyle = "rgba(200,215,240,0.14)";
    ctx.fillRect(0, 0, w, h);
  }
  const n = Math.round((w * h) / (heavy ? 420 : 3600));
  for (let k = 0; k < n; k++) {
    const speed = 14 + hash(k, 2) * 22;
    const y = ((t / 1000) * speed + hash(k, 3) * (h + 10)) % (h + 10) - 5;
    const x = (hash(k, 1) * (w + 20) + Math.sin(t / 900 + k) * 6 + w) % (w + 20) - 10;
    const big = hash(k, 4) > (heavy ? 0.5 : 0.7);
    ctx.fillStyle = big ? "rgba(255,255,255,0.95)" : "rgba(240,246,255,0.8)";
    ctx.fillRect(Math.round(x), Math.round(y), big ? 2 : 1, big ? 2 : 1);
  }
}

/**
 * A gift box of the festival (x, y: its foot's middle): wrapped in one of three papers with a ribbon across and
 * a bow on top, hopping now and then, a sparkle twinkling over it so the eye finds it.
 */
export function drawGiftBox(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, t: number) {
  const [paper, shade, ribbon] = ([["#e0453a", "#a82a22", "#ffd23f"], ["#3e8fe0", "#2a6cb0", "#ffffff"], ["#2f9e44", "#1f6e2f", "#ff5a7a"]] as const)[k % 3];
  const hop = Math.max(0, Math.sin(t / 260 + k * 2) - 0.85) * 18;
  const px = (c: string, a: number, b: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x + a), Math.round(y - hop + b), w, h);
  };
  drawShadow(ctx, x, y, 8);
  // the box and its lid, ink round them
  px(INK, -7, -11, 14, 11);
  px(paper, -6, -10, 12, 9);
  px(shade, -6, -3, 12, 2);
  px(INK, -8, -14, 16, 4);
  px(paper, -7, -13, 14, 2);
  px("#ffffff", -6, -13, 3, 1);
  // the ribbon down the middle, and the bow
  px(ribbon, -1, -13, 2, 12);
  px(INK, -5, -18, 4, 4);
  px(INK, 1, -18, 4, 4);
  px(ribbon, -4, -17, 2, 2);
  px(ribbon, 2, -17, 2, 2);
  px(ribbon, -1, -16, 2, 2);
  // a sparkle over it, twinkling
  const tw = (t / 500 + k) % 2;
  if (tw < 1) {
    const sx = x + 6;
    const sy = Math.round(y - hop - 24);
    ctx.fillStyle = "#fff6b0";
    ctx.fillRect(sx, sy - 2, 1, 5);
    ctx.fillRect(sx - 2, sy, 5, 1);
  }
}

/** Lights on a pine for the festival, and a star at its top (x, y: its foot; w, h: the crown drawn over it) */
export function drawPineLights(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number, seed: number) {
  const colours = ["#ff5a5a", "#ffd23f", "#5ac8ff", "#ff8fe0", "#7dff8a"];
  const top = y - h;
  // rows of bulbs, wider down the tree, each blinking in turn
  for (let row = 0; row < 4; row++) {
    const fy = 0.3 + row * 0.17;
    const half = (w / 2) * (0.25 + fy * 0.6);
    const n = 2 + row;
    for (let b = 0; b < n; b++) {
      const bx = Math.round(x - half + ((b + 0.5) / n) * half * 2);
      const by = Math.round(top + h * fy + (b % 2));
      const on = (Math.floor(t / 450) + b + row + seed) % 3 !== 0;
      ctx.fillStyle = on ? colours[(b + row + seed) % colours.length] : "#3a3550";
      ctx.fillRect(bx, by, 2, 2);
    }
  }
  // the star
  const sy = Math.round(top + 2);
  ctx.fillStyle = INK;
  ctx.fillRect(x - 3, sy - 1, 7, 3);
  ctx.fillRect(x - 1, sy - 3, 3, 7);
  ctx.fillStyle = Math.floor(t / 700) % 2 ? "#ffe066" : "#fff6b0";
  ctx.fillRect(x - 2, sy, 5, 1);
  ctx.fillRect(x, sy - 2, 1, 5);
}

/** a bottle with a rolled map in it, washed up at the water's edge and rocking in the ripples (x, y: its middle) */
export function drawBottle(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const rock = Math.round(Math.sin(t / 500) * 1);
  const px = (c: string, a: number, b: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x + a), Math.round(y + b + rock), w, h);
  };
  // ripples round it
  const r = (t / 900) % 1;
  ctx.globalAlpha = 0.6 * (1 - r);
  ctx.fillStyle = "#e6f6ff";
  ctx.fillRect(Math.round(x - 7 - r * 4), Math.round(y + 3), Math.round(14 + r * 8), 1);
  ctx.globalAlpha = 1;
  // the bottle on its side: green glass, a cork, the paper inside
  px(INK, -7, -3, 12, 6);
  px(INK, 5, -2, 3, 4);
  px("#3fae6a", -6, -2, 10, 4);
  px("#8fe3ae", -5, -2, 7, 1);
  px("#f3e2b3", -4, -1, 6, 2);
  px("#c98a4a", 6, -1, 2, 2);
  // a glint, now and then
  if (Math.floor(t / 700) % 3 === 0) px("#ffffff", -3, -2, 2, 1);
}

/** where the treasure was dug up today: the hole, the earth thrown up beside it, and the chest open in it */
export function drawDugTreasure(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const px = (c: string, a: number, b: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x + a), Math.round(y + b), w, h);
  };
  px("#6b4a2e", -9, -3, 18, 5);
  px("#3d2a1a", -7, -2, 14, 3);
  px("#8a6240", 9, -2, 4, 3);
  px("#8a6240", -13, -1, 4, 2);
  // the chest, its lid thrown back, gold in it
  px(INK, -5, -9, 10, 7);
  px("#a0673a", -4, -8, 8, 5);
  px("#ffd23f", -4, -8, 8, 2);
  px(INK, -5, -13, 10, 4);
  px("#7a4a28", -4, -12, 8, 2);
  if (Math.floor(t / 600) % 2 === 0) px("#fff6b0", 2, -9, 1, 1);
}

/** Banks of fog drifting slowly across the view; in view units. */
export function drawFog(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  ctx.fillStyle = "rgba(235,240,245,0.16)";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(245,248,250,0.2)";
  for (let k = 0; k < 7; k++) {
    const bw = 80 + (k % 3) * 40;
    const x = ((t / 1000) * (4 + (k % 4)) + k * 97) % (w + bw * 2) - bw;
    const y = ((k * 53) % (h + 20)) - 10;
    ctx.beginPath();
    ctx.ellipse(x, y, bw / 2, 12 + (k % 3) * 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Night: the view darkened, except round each light (a soft circle); in device pixels. `shade` is a scratch
 * canvas the size of the view, reused from frame to frame.
 */
export function drawDarkness(
  ctx: CanvasRenderingContext2D,
  shade: HTMLCanvasElement,
  dark: number,
  lights: { x: number; y: number; r: number }[],
) {
  if (shade.width !== ctx.canvas.width || shade.height !== ctx.canvas.height) {
    shade.width = ctx.canvas.width;
    shade.height = ctx.canvas.height;
  }
  const s = shade.getContext("2d")!;
  s.globalCompositeOperation = "source-over";
  s.clearRect(0, 0, shade.width, shade.height);
  s.fillStyle = `rgba(12,16,44,${dark})`;
  s.fillRect(0, 0, shade.width, shade.height);
  s.globalCompositeOperation = "destination-out";
  for (const l of lights) {
    const img = lightSprite("cut", l.r);
    s.drawImage(img, l.x - img.width / 2, l.y - img.height / 2);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(shade, 0, 0);
  // a warm glow in the middle of each light
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = Math.min(1, dark / 0.5);
  for (const l of lights) {
    const img = lightSprite("glow", l.r * 0.7);
    ctx.drawImage(img, l.x - img.width / 2, l.y - img.height / 2);
  }
  ctx.restore();
}

const lightCache = new Map<string, HTMLCanvasElement>();
/** a round light, cut out of the dark or glowing warm, made once per size (to the nearest 2 px) */
function lightSprite(kind: "cut" | "glow", radius: number): HTMLCanvasElement {
  const r = Math.max(2, Math.round(radius / 2) * 2);
  const key = `${kind}:${r}`;
  let img = lightCache.get(key);
  if (!img) {
    img = document.createElement("canvas");
    img.width = img.height = r * 2;
    const c = img.getContext("2d")!;
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    if (kind === "cut") {
      g.addColorStop(0, "rgba(0,0,0,0.95)");
      g.addColorStop(0.6, "rgba(0,0,0,0.5)");
      g.addColorStop(1, "rgba(0,0,0,0)");
    } else {
      g.addColorStop(0, "rgba(255,190,90,0.18)");
      g.addColorStop(1, "rgba(255,190,90,0)");
    }
    c.fillStyle = g;
    c.fillRect(0, 0, r * 2, r * 2);
    lightCache.set(key, img);
  }
  return img;
}

export { px as fillPx };

/** The race track's house: a pavilion under a striped tent roof, a chequered banner over its arched door, and a pennant on top. */
export function drawRaceHouse(ctx: CanvasRenderingContext2D, r: Box, t: number) {
  memo(ctx, `race:${boxKey(r)}`, r, (c) => raceHouse(c, r));
  // the pennant on its pole over the roof, waving
  const fx = r.x + r.w / 2;
  px(ctx, INK, fx - 1, r.y - 14, 3, 16);
  px(ctx, "#ffd23f", fx, r.y - 13, 1, 14);
  for (let k = 0; k < 12; k++) {
    const wave = Math.round(Math.sin(t / 180 - k * 0.6) * 1.2);
    const h = Math.max(1, 7 - Math.floor(k / 2));
    px(ctx, INK, fx + 2 + k, r.y - 14 + wave + (7 - h) / 2 - 1, 1, h + 2);
    px(ctx, k % 4 < 2 ? "#e0453a" : "#ffffff", fx + 2 + k, r.y - 14 + wave + (7 - h) / 2, 1, h);
  }
}
function raceHouse(ctx: CanvasRenderingContext2D, r: Box) {
  const wallY = r.y + 30;
  walls(ctx, r.x + 5, wallY, r.w - 10, r.h - 30, "#f3e3c3", "#d8c29b");
  for (let x = r.x + 10; x < r.x + r.w - 8; x += 7) px(ctx, "#e4cfa6", x, wallY + 2, 1, r.h - 34);
  // the tent roof, in red and white stripes
  const h = 30;
  for (let row = 0; row < h; row++) {
    const inset = Math.round(((h - 1 - row) / h) * (r.w / 2 - 6));
    px(ctx, INK, r.x + inset - 1, r.y + row, r.w - inset * 2 + 2, 1);
    for (let x = r.x + inset; x < r.x + r.w - inset; x++) {
      const stripe = Math.floor((x - r.x - r.w / 2 + 400) / 7) % 2 === 0;
      px(ctx, stripe ? (row % 5 === 4 ? "#b8322b" : "#e0453a") : row % 5 === 4 ? "#d9dce4" : "#ffffff", x, r.y + row, 1, 1);
    }
  }
  // the scalloped edge of the tent
  px(ctx, INK, r.x - 2, r.y + h, r.w + 4, 1);
  for (let x = r.x - 1; x < r.x + r.w + 1; x += 6) {
    const red = Math.floor((x - r.x + 1) / 6) % 2 === 0;
    px(ctx, INK, x, r.y + h + 1, 6, 3);
    px(ctx, red ? "#e0453a" : "#ffffff", x + 1, r.y + h + 1, 4, 2);
  }
  // the chequered banner over the door
  const bw = 40;
  const bx = r.x + r.w / 2 - bw / 2;
  const by = wallY + 5;
  px(ctx, INK, bx - 1, by - 1, bw + 2, 8);
  for (let k = 0; k < bw / 3; k++)
    for (let j = 0; j < 2; j++) px(ctx, (k + j) % 2 ? INK : "#ffffff", bx + k * 3, by + j * 3, 3, 3);
  px(ctx, "#ffffff", bx + bw - 1, by, 1, 6);
  // the arched door, open, with the track's sand inside
  const dw = 16;
  const dx = r.x + r.w / 2 - dw / 2;
  const dy = r.y + r.h - 16;
  px(ctx, INK, dx - 1, dy - 2, dw + 2, 18);
  px(ctx, INK, dx + 2, dy - 4, dw - 4, 2);
  px(ctx, "#e9c27a", dx, dy, dw, 16);
  px(ctx, "#e9c27a", dx + 3, dy - 3, dw - 6, 3);
  px(ctx, "#c99a5b", dx, dy + 10, dw, 6);
  px(ctx, "#ffffff", dx + 3, dy + 11, dw - 6, 1);
  // a window each side, with faces of the crowd in it
  for (const wx of [r.x + 11, r.x + r.w - 25]) {
    px(ctx, INK, wx - 1, dy - 3, 16, 11);
    px(ctx, "#8fd3ff", wx, dy - 2, 14, 9);
    ["#f4c9a0", "#c98a5b", "#f4c9a0"].forEach((skin, k) => {
      px(ctx, ["#6b3f22", "#1f1b2e", "#e0a040"][k], wx + 1 + k * 5, dy + 1, 3, 2);
      px(ctx, skin, wx + 1 + k * 5, dy + 3, 3, 3);
    });
  }
  // a rosette sign of the track on the left wall
  px(ctx, INK, r.x + 8, wallY + 4, 9, 9);
  px(ctx, "#ffd23f", r.x + 9, wallY + 5, 7, 7);
  px(ctx, "#e0453a", r.x + 11, wallY + 7, 3, 3);
  px(ctx, INK, r.x + 10, wallY + 13, 2, 4);
  px(ctx, INK, r.x + 13, wallY + 13, 2, 4);
}

/* ---- the garden: what comes up on the grass by itself, and the woodpile by the gardener's shed */

const debrisCache = new Map<string, HTMLCanvasElement>();
/** a dark line round what is drawn on a canvas, one pixel wide (half a map pixel, like the drawn art's) */
function outlined(c: HTMLCanvasElement, ink = "#1f2a16"): HTMLCanvasElement {
  const ctx = c.getContext("2d")!;
  const { width: w, height: h } = c;
  const d = ctx.getImageData(0, 0, w, h).data;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 100;
  ctx.fillStyle = ink;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) ctx.fillRect(x, y, 1, 1);
  return c;
}
/** weeds, at two pixels a map pixel: a clump of dark ragged blades with dandelions in flower and one gone to seed */
function weedArt(seed: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 34;
  c.height = 28;
  const ctx = c.getContext("2d")!;
  const n = (k: number) => hash(seed * 17 + k, seed * 5 + k * 3);
  const dark = ["#2c6b26", "#3d8a2c", "#4f9e30"];
  for (let k = 0; k < 9; k++) {
    const x0 = 5 + k * 3 + Math.round(n(k) * 2);
    const tall = 9 + Math.round(n(k + 20) * 11);
    const lean = (n(k + 40) - 0.5) * 0.9;
    for (let y = 0; y < tall; y++) {
      const x = Math.round(x0 + lean * y * (y / tall));
      const wide = y < tall - 3 ? 2 : 1;
      px(ctx, dark[k % 3], x, 26 - y, wide, 1);
      if (y > 2 && y < tall - 2 && k % 2 === 0) px(ctx, "#7cc24a", x, 26 - y, 1, 1);
    }
  }
  // the flowers on their stalks: two yellow heads, one white clock of seeds
  const heads = [
    { x: 9 + Math.round(n(60) * 4), y: 6 + Math.round(n(61) * 4), seed: false },
    { x: 22 + Math.round(n(62) * 4), y: 4 + Math.round(n(63) * 3), seed: n(64) > 0.4 },
  ];
  for (const f of heads) {
    px(ctx, "#3d8a2c", f.x, f.y + 3, 1, 26 - f.y - 3);
    if (f.seed) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(f.x + 0.5, f.y + 0.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      px(ctx, "#cfd6dd", f.x + 1, f.y + 1, 2, 2);
    } else {
      px(ctx, "#f2b51c", f.x - 2, f.y - 1, 5, 4);
      px(ctx, "#f2b51c", f.x - 1, f.y - 2, 3, 6);
      px(ctx, "#ffe066", f.x - 1, f.y - 1, 2, 2);
    }
  }
  return outlined(c);
}
/** a fallen branch, at two pixels a map pixel: a crooked bough with a twig and two dry leaves */
function branchArt(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 36;
  c.height = 16;
  const ctx = c.getContext("2d")!;
  for (let x = 2; x < 33; x++) {
    const y = Math.round(9 + Math.sin(x / 5) * 1.6 - x / 14);
    const thick = x < 26 ? 4 : 3;
    px(ctx, "#7a4a22", x, y, 1, thick);
    px(ctx, "#b77a45", x, y, 1, 1);
    if (x % 7 === 3) px(ctx, "#5a3a20", x, y + 1, 1, 2);
  }
  // the twig, up and to the right, with its leaves
  for (let k = 0; k < 8; k++) px(ctx, "#8a5a32", 20 + k, 7 - Math.round(k * 0.7), 2, 1);
  px(ctx, "#c99a3c", 27, 0, 4, 2);
  px(ctx, "#a57a2a", 28, 1, 3, 1);
  px(ctx, "#c99a3c", 12, 4, 3, 3);
  px(ctx, "#8a5a32", 13, 7, 1, 2);
  return outlined(c, "#2a1d12");
}
const debrisSprite = (key: string, make: () => HTMLCanvasElement) => {
  let c = debrisCache.get(key);
  if (!c) {
    c = make();
    debrisCache.set(key, c);
  }
  return c;
};
/**
 * A thing in the garden as drawn, standing on its spot: the garden's drawn pieces once loaded (weeds of three kinds
 * by the seed, the branch, the sapling, the stump), a wild tree and a rock as the land's own; until then made in
 * code at the drawn art's fineness (two pixels a map pixel).
 */
export function debrisLook(
  kind: "weed" | "branch" | "rock" | "sapling" | "tree" | "stump",
  seed: number,
  land: Land | null,
  garden: SheetArt["garden"] | null = null,
): Scenic {
  if (kind === "tree") return sceneryOf("tree", seed, land);
  if (kind === "rock") return sceneryOf("rock", seed, land);
  if (garden) {
    const g = garden.pieces;
    const piece = kind === "weed" ? [g.weed, g.seed, g.thistle][seed % 3] : g[kind];
    return scenic(piece, 0);
  }
  if (kind === "stump") return sceneryOf("stump", seed, land);
  if (kind === "sapling") {
    if (land) {
      const oak = land.oak[seed % land.oak.length];
      const k = 0.42;
      return { img: oak.img, w: oak.w * k, h: oak.h * k, ax: oak.ax * k, ay: oak.ay * k, shadow: 9 };
    }
    const img = sceneryArt("tree", seed);
    return { img, w: img.width / 2, h: img.height / 2, ax: img.width / 4, ay: img.height / 2, shadow: 8 };
  }
  const img = kind === "weed" ? debrisSprite(`weed:${seed % 5}`, () => weedArt(seed % 5)) : debrisSprite("branch", branchArt);
  const flip = kind === "branch" && seed % 2 === 1;
  const w = img.width / 2;
  const h = img.height / 2;
  return { img: flip ? debrisSprite("branch:flip", () => flipped(img)) : img, w, h, ax: w / 2, ay: h - 0.5, shadow: kind === "weed" ? 12 : 14 };
}
const flipped = (img: HTMLCanvasElement) => {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d")!;
  ctx.translate(img.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0);
  return c;
};

/** the logs and stones from the garden, stacked beside the gardener's shed: more of each as there are more */
const piles = new Map<string, HTMLCanvasElement>();
function pileArt(logs: number, stones: number): HTMLCanvasElement {
  // drawn at two pixels a map pixel, like the drawn art: the logs' cut ends in a heap of rows (4, 3, 2, 1), the
  // stones in a mound at its side
  const c = document.createElement("canvas");
  c.width = 60;
  c.height = 40;
  const ctx = c.getContext("2d")!;
  const ring = (x: number, y: number) => {
    ctx.fillStyle = "#2a1d12";
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c98f55";
    ctx.beginPath();
    ctx.arc(x, y, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8c48c";
    ctx.beginPath();
    ctx.arc(x - 0.5, y - 0.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a8723f";
    ctx.fillRect(Math.round(x - 1), Math.round(y - 1), 2, 2);
  };
  const rows = [4, 3, 2, 1];
  let left = Math.min(10, Math.ceil(logs / 2));
  for (let row = 0; row < rows.length && left > 0; row++) {
    const n = Math.min(rows[row], left);
    left -= n;
    for (let k = 0; k < n; k++) ring(7 + row * 5.5 + k * 11, 33 - row * 9);
  }
  const heap = Math.min(6, Math.ceil(stones / 2));
  const spots = [[50, 35], [56, 35], [53, 30], [46, 31], [57, 29], [52, 25]];
  for (let k = 0; k < heap; k++) {
    const [x, y] = spots[k];
    ctx.fillStyle = "#2a2733";
    ctx.beginPath();
    ctx.ellipse(x, y, 4.6, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9a9eab";
    ctx.beginPath();
    ctx.ellipse(x, y, 3.4, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d4d7df";
    ctx.fillRect(x - 2, y - 2, 2, 1);
  }
  return c;
}
/** draws the woodpile on its place, its foot on the place's foot */
export function drawWoodpile(ctx: CanvasRenderingContext2D, r: { x: number; y: number; w: number; h: number }, logs: number, stones: number) {
  const key = `${Math.min(10, Math.ceil(logs / 2))}:${Math.min(6, Math.ceil(stones / 2))}`;
  let img = piles.get(key);
  if (!img) {
    img = pileArt(logs, stones);
    piles.set(key, img);
  }
  drawShadow(ctx, r.x + r.w / 2, r.y + r.h - 1, r.w + 2);
  ctx.drawImage(img, r.x - 2, r.y + r.h - 20, 30, 20);
}

/**
 * The mailbox by the farmhouse, standing on (x, y): a blue box on a wooden post with its red flag up while a letter
 * waits (and a white envelope bobbing over it), down once it is read. About 12 by 20 map pixels.
 */
/** a dish done in the kitchen: a bubble bobbing over the farmhouse with a steaming bowl in it (x, y: its foot's middle) */
export function drawDishBubble(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const bob = Math.round(Math.sin(t / 360) * 1.5);
  const px = (c: string, a: number, b: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x + a), Math.round(y + bob + b), w, h);
  };
  // the bubble, its tail pointing down at the house
  px(INK, -9, -19, 18, 15);
  px(INK, -10, -18, 20, 13);
  px("#ffffff", -9, -18, 18, 13);
  px(INK, -2, -4, 4, 2);
  px(INK, -1, -2, 2, 2);
  px("#ffffff", -1, -5, 2, 2);
  // the bowl, and the steam over it rising
  px(INK, -6, -11, 12, 1);
  px("#e8453c", -6, -10, 12, 3);
  px("#ff7a6e", -5, -10, 10, 1);
  px(INK, -5, -7, 10, 1);
  px("#ffd23f", -5, -12, 10, 1);
  const up = Math.floor(t / 300) % 2;
  px("#9aa5b1", -3, -16 + up, 1, 3);
  px("#9aa5b1", 0, -17 + (1 - up), 1, 4);
  px("#9aa5b1", 3, -16 + up, 1, 3);
}

export function drawMailbox(ctx: CanvasRenderingContext2D, x: number, y: number, waiting: boolean, t: number) {
  const px = (c: string, a: number, b: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + a, y + b, w, h);
  };
  drawShadow(ctx, x + 6, y, 10);
  // the post
  px(INK, 4, -11, 4, 11);
  px("#a0673a", 5, -11, 2, 11);
  px("#7a4a28", 6, -11, 1, 11);
  // the box: an arched top, ink round it
  px(INK, 0, -19, 12, 9);
  px(INK, 1, -20, 10, 1);
  px("#3e7cc9", 1, -19, 10, 8);
  px("#6aa6ea", 2, -19, 8, 1);
  px("#6aa6ea", 1, -18, 1, 6);
  px("#2a5590", 1, -12, 10, 1);
  // its door at the front, with a little handle
  px("#2a5590", 2, -17, 3, 5);
  px("#9cc6f5", 3, -16, 1, 1);
  // the flag on its side
  if (waiting) {
    px(INK, 11, -24, 2, 12);
    px("#c9302c", 12, -24, 1, 11);
    px(INK, 12, -25, 6, 5);
    px("#e8453c", 13, -24, 4, 3);
    px("#ff7a6e", 13, -24, 4, 1);
    // an envelope bobbing over it
    const bob = Math.round(Math.sin(t / 380) * 1.5);
    const ey = -34 + bob;
    px(INK, 1, ey - 1, 11, 8);
    px("#ffffff", 2, ey, 9, 6);
    px("#d9d4e8", 2, ey + 5, 9, 1);
    px("#c9302c", 3, ey + 1, 1, 1);
    px("#c9302c", 9, ey + 1, 1, 1);
    px("#c9302c", 4, ey + 2, 1, 1);
    px("#c9302c", 8, ey + 2, 1, 1);
    px("#c9302c", 5, ey + 3, 3, 1);
  } else {
    px(INK, 11, -14, 2, 3);
    px("#c9302c", 12, -13, 5, 1);
    px(INK, 12, -14, 6, 3);
    px("#e8453c", 13, -13, 4, 1);
  }
}
