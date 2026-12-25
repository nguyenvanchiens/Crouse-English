/**
 * The lands beyond the farm as maps of their own: their size, the trails drawn on them, the water and the things
 * the farmer bumps into, the ways out (each an edge of the map that leads to another place, with a signpost by it),
 * and the spots where something lies to be picked up, a new handful each day. Pure, so it can be tested.
 */
import { ITEMS } from "@/content/farm";
import { REGIONS, type Place, type RegionId } from "@/content/regions";
import type { FarmState } from "./farm";
import { ROAD, SOUTH_TRAIL, WEST_SIGN, WORLD_H, WORLD_W, sceneryBase, type Rect, type SceneryKind, type WorldObject } from "./farm-world";
import { PLACES } from "@/content/regions";

/** a piece of a land's scenery: the farm's trees and rocks, or one of the lands' own things */
export type PropKind =
  | "palm" | "palm2" | "umbrella" | "sandcastle" | "driftwood" | "barnacles" | "rowboat" | "crate"
  | "oak" | "log" | "fern" | "cabin" | "campfire" | "boulder" | "mushstump"
  | "tent" | "rack" | "anvil" | "dummy" | "armorstand" | "potionstall" | "banner" | "barrels"
  | "igloo" | "snowfolk" | "crystal" | "cave" | "cairn" | "flag";
export interface Prop {
  kind: SceneryKind | PropKind;
  x: number;
  y: number;
}
/** a way out of a place: walking into its strip at the map's edge, or using its signpost, goes there */
export interface Exit {
  to: Place;
  rect: Rect;
  /** where the farmer arrives over there, and the way they face */
  at: { x: number; y: number };
  facing: "down" | "up" | "left" | "right";
  /** the signpost's foot */
  sign: { x: number; y: number };
}
export interface RegionMap {
  id: RegionId;
  w: number;
  h: number;
  /** trails drawn on the ground, each a line of points, so wide */
  trails: { points: [number, number][]; w: number }[];
  /** water: a stream as boxes down its course, a pond, the sea */
  water: Rect[];
  /** the wooden bridge over the stream, or the pier into the sea: walked on over the water */
  decks: Rect[];
  props: Prop[];
  exits: Exit[];
  /** where something may lie to be picked up */
  finds: { x: number; y: number }[];
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** how far (x, y) is from a line of points */
function fromLine(x: number, y: number, pts: [number, number][]): number {
  let best = Infinity;
  for (let k = 1; k < pts.length; k++) {
    const [ax, ay] = pts[k - 1];
    const [bx, by] = pts[k];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}


/* ---- the Pine Forest: in at its east edge from the road's west end */

/** how far past a land's edge its ground and scenery are drawn (it is never walked on) */
export const RIM = 240;
const FW = 1700;
const FH = 1300;
/** where the trail comes in at the east edge */
const EY = 640;
/** the stream runs down the forest, winding; the trail crosses it by a bridge */
export const streamAt = (y: number) => 1080 + Math.sin(y / 110) * 34 + Math.sin(y / 47) * 8;
const STREAM_W = 34;
const BRIDGE: Rect = { x: Math.round(streamAt(EY)) - 30, y: EY - 12, w: 60, h: 24 };
const POND: Rect = { x: 170, y: 900, w: 250, h: 130 };
/** the cabin in its clearing, the fairy ring of stumps, the old oaks, the boulders */
const CABIN = { x: 540, y: 420 };
const GLADE = { x: 1390, y: 240 };
/** where the mountain path leaves the forest at its top edge */
const NX = 1530;
const OLD_OAKS = { x: 250, y: 190 };
/** the hunters' camp by the way in: the armourer's tent, its weapons and potions, a dummy to try a blade on */
export const FOREST_CAMP = { x: 1560, y: 590 };
const CAMP_PROPS = (c: { x: number; y: number }, big: boolean): Prop[] =>
  big
    ? [
        { kind: "tent", x: c.x, y: c.y },
        { kind: "rack", x: c.x - 62, y: c.y + 10 },
        { kind: "potionstall", x: c.x + 60, y: c.y + 8 },
        { kind: "banner", x: c.x - 104, y: c.y + 16 },
        { kind: "armorstand", x: c.x + 32, y: c.y + 12 },
        { kind: "dummy", x: c.x - 20, y: c.y + 108 },
        { kind: "anvil", x: c.x + 40, y: c.y + 104 },
        { kind: "barrels", x: c.x + 92, y: c.y + 100 },
      ]
    : [
        { kind: "tent", x: c.x, y: c.y },
        { kind: "potionstall", x: c.x + 56, y: c.y + 8 },
        { kind: "banner", x: c.x - 46, y: c.y + 12 },
      ];
const STONES = { x: 1250, y: 1100 };
const FOREST_TRAILS: { points: [number, number][]; w: number }[] = [
  {
    points: [
      [FW + RIM, EY],
      [FW, EY],
      [1520, EY - 6],
      [1320, EY + 8],
      [BRIDGE.x + BRIDGE.w + 6, EY],
      [BRIDGE.x - 6, EY],
      [900, EY - 8],
      [720, EY - 40],
      [620, 520],
      [CABIN.x + 10, CABIN.y + 30],
    ],
    w: 16,
  },
  // to the pond in the south-west
  {
    points: [
      [720, EY - 40],
      [600, 760],
      [470, 860],
      [POND.x + POND.w + 16, POND.y + 60],
    ],
    w: 12,
  },
  // up to the fairy ring in the north-east
  {
    points: [
      [1450, EY - 2],
      [1440, 470],
      [1400, 330],
      [GLADE.x, GLADE.y + 40],
    ],
    w: 12,
  },
  // on from the fairy ring up out of the wood, to the mountain path and the Snowy Peaks
  {
    points: [
      [GLADE.x + 70, GLADE.y + 10],
      [NX + 20, 140],
      [NX, 60],
      [NX, 0],
      [NX, -RIM],
    ],
    w: 14,
  },
  // down to the boulders in the south-east
  {
    points: [
      [1320, EY + 8],
      [1330, 850],
      [1270, STONES.y - 50],
    ],
    w: 12,
  },
  // from the cabin to the old oaks in the north-west
  {
    points: [
      [CABIN.x - 30, CABIN.y + 30],
      [400, 360],
      [OLD_OAKS.x + 40, OLD_OAKS.y + 60],
    ],
    w: 10,
  },
];
const FOREST_FIXED: Prop[] = [
  ...CAMP_PROPS(FOREST_CAMP, true),
  { kind: "cabin", ...CABIN },
  { kind: "campfire", x: CABIN.x + 72, y: CABIN.y + 44 },
  // two logs to sit on by the fire, off the trail
  { kind: "log", x: CABIN.x + 72, y: CABIN.y + 18 },
  { kind: "log", x: CABIN.x + 124, y: CABIN.y + 50 },
  { kind: "oak", x: OLD_OAKS.x - 40, y: OLD_OAKS.y },
  { kind: "oak", x: OLD_OAKS.x + 40, y: OLD_OAKS.y - 30 },
  { kind: "oak", x: OLD_OAKS.x - 10, y: OLD_OAKS.y + 76 },
  { kind: "oak", x: 830, y: 300 },
  { kind: "oak", x: 1530, y: 980 },
  { kind: "oak", x: 900, y: 1160 },
  { kind: "oak", x: 620, y: 1060 },
  ...[0, 1, 2, 3, 4, 5, 6].map((k): Prop => ({ kind: "mushstump", x: Math.round(GLADE.x + Math.cos((k / 7) * Math.PI * 2) * 62), y: Math.round(GLADE.y + Math.sin((k / 7) * Math.PI * 2) * 40) })),
  { kind: "boulder", x: STONES.x - 50, y: STONES.y },
  { kind: "boulder", x: STONES.x + 10, y: STONES.y + 30 },
  { kind: "boulder", x: STONES.x + 60, y: STONES.y - 20 },
  { kind: "boulder", x: STONES.x - 20, y: STONES.y + 70 },
  { kind: "boulder", x: 760, y: 220 },
  { kind: "log", x: 980, y: 830 },
  { kind: "log", x: 760, y: 1000 },
  { kind: "log", x: 1500, y: 420 },
  { kind: "log", x: 1180, y: 320 },
  { kind: "mushstump", x: 880, y: 760 },
  { kind: "mushstump", x: 300, y: 620 },
];
const inMap = (x: number, y: number, w: number, h: number, pad: number) => x > pad && y > pad && x < w - pad && y < h - pad;
/** the cabin's yard, the fairy ring, the pond and its shore: no tree grows there */
const forestOpen = (x: number, y: number, r: number) =>
  Math.abs(x - streamAt(y)) > STREAM_W / 2 + 14 + r &&
  FOREST_TRAILS.every((t) => fromLine(x, y, t.points) > t.w / 2 + 10 + r) &&
  !overlaps({ x: x - r, y: y - r, w: r * 2, h: r * 2 }, { x: POND.x - 18, y: POND.y - 14, w: POND.w + 36, h: POND.h + 30 }) &&
  !overlaps({ x: x - r, y: y - r, w: r * 2, h: r * 2 }, { x: CABIN.x - 80, y: CABIN.y - 70, w: 220, h: 170 }) &&
  !overlaps({ x: x - r, y: y - r, w: r * 2, h: r * 2 }, { x: FOREST_CAMP.x - 140, y: FOREST_CAMP.y - 70, w: 280, h: 200 }) &&
  Math.hypot(x - GLADE.x, (y - GLADE.y) * 1.4) > 90 + r;
/** where something may lie in the forest: on a loose grid over the open ground */
const FOREST_SPOTS = (() => {
  const out: { x: number; y: number }[] = [];
  for (let gy = 60; gy < FH - 40; gy += 105)
    for (let gx = 60; gx < FW - 40; gx += 105) {
      const x = Math.round(gx + (hash(gx, gy + 1) - 0.5) * 60);
      const y = Math.round(gy + (hash(gy + 2, gx) - 0.5) * 60);
      if (!inMap(x, y, FW, FH, 40) || Math.abs(x - streamAt(y)) < STREAM_W / 2 + 18) continue;
      if (overlaps({ x: x - 8, y: y - 8, w: 16, h: 16 }, { x: POND.x - 12, y: POND.y - 10, w: POND.w + 24, h: POND.h + 20 })) continue;
      if (FOREST_FIXED.some((p) => Math.hypot(p.x - x, p.y - y) < (p.kind === "cabin" ? 60 : p.kind === "oak" ? 30 : 20))) continue;
      out.push({ x, y });
    }
  return out;
})();
function forestProps(): Prop[] {
  const trees: Prop[] = [];
  const step = 22;
  for (let gy = -RIM + 8; gy < FH + RIM; gy += step)
    for (let gx = -RIM + 8; gx < FW + RIM; gx += step) {
      const x = Math.round(gx + (hash(gx, gy) - 0.5) * 14);
      const y = Math.round(gy + (hash(gy, gx) - 0.5) * 14);
      const edge = Math.min(x, y, FW - x, FH - y);
      // past the edge: a thick wood but for the stream and the road going on
      if (edge < 0) {
        if (Math.abs(x - streamAt(y)) < STREAM_W / 2 + 10 || (x > FW && Math.abs(y - EY) < 26) || (y < 0 && Math.abs(x - NX) < 24) || hash(gx + 3, gy + 7) > 0.9) continue;
      } else {
        const want = edge < 40 ? 0.86 : edge < 100 ? 0.42 : 0.17;
        if (hash(gx + 3, gy + 7) > want || !forestOpen(x, y, edge < 40 ? -4 : 2)) continue;
        if (FOREST_SPOTS.some((s) => Math.hypot(s.x - x, s.y - y) < 18) || FOREST_FIXED.some((p) => Math.hypot(p.x - x, p.y - y) < (p.kind === "oak" ? 42 : p.kind === "cabin" ? 70 : 24))) continue;
      }
      const r = hash(gx + 11, gy + 5);
      trees.push({ kind: r < 0.55 ? "pine" : r < 0.85 ? "tree" : r < 0.95 ? "bush" : "rock", x, y });
    }
  // ferns in the open, which nothing bumps into
  const ferns: Prop[] = [];
  for (let k = 0; k < 90; k++) {
    const x = Math.round(40 + hash(k, 71) * (FW - 80));
    const y = Math.round(40 + hash(71, k) * (FH - 80));
    if (forestOpen(x, y, 4) && FOREST_SPOTS.every((s) => Math.hypot(s.x - x, s.y - y) > 14)) ferns.push({ kind: "fern", x, y });
  }
  return [...FOREST_FIXED, ...ferns, ...trees];
}

/* ---- Sunny Beach: in at its north edge from the trail south of the farm */

const BW = 2000;
const BH = 1000;
/** where the trail comes in at the top */
const BX = 1000;
/** where the sand ends and the sea begins, along the beach */
export const shoreAt = (x: number) => Math.round(760 + Math.sin(x / 170) * 22 + Math.sin(x / 61) * 6);
/** where the grass along the top ends and the sand begins */
export const dunesAt = (x: number) => Math.round(84 + Math.sin(x / 23) * 6 + hash(x, 2) * 6);
const PIERS: Rect[] = [
  { x: 1380, y: shoreAt(1393) - 40, w: 26, h: BH - shoreAt(1393) + 10 },
  { x: 420, y: shoreAt(431) - 30, w: 22, h: 130 },
];
const POOLS: Rect[] = [
  { x: 280, y: 664, w: 54, h: 22 },
  { x: 900, y: 676, w: 46, h: 20 },
  { x: 1740, y: 668, w: 60, h: 24 },
];
const LAGOON: Rect = { x: 1620, y: 300, w: 250, h: 120 };
/** the umbrellas and the hut's things, the rocks of the point in the west */
const HUTS = { x: 720, y: 400 };
/** a stall of the hunters' by the way down from the farm */
export const BEACH_CAMP = { x: 1110, y: 150 };
const POINT = { x: 150, y: 620 };
const BEACH_FIXED: Prop[] = [
  ...CAMP_PROPS(BEACH_CAMP, false),
  { kind: "umbrella", x: HUTS.x - 70, y: HUTS.y - 20 },
  { kind: "umbrella", x: HUTS.x + 40, y: HUTS.y + 20 },
  { kind: "umbrella", x: HUTS.x + 110, y: HUTS.y - 40 },
  { kind: "crate", x: HUTS.x - 10, y: HUTS.y - 70 },
  { kind: "crate", x: HUTS.x + 10, y: HUTS.y - 64 },
  { kind: "sandcastle", x: 560, y: 540 },
  { kind: "sandcastle", x: 1180, y: 580 },
  { kind: "sandcastle", x: 1560, y: 520 },
  { kind: "rowboat", x: 520, y: 660 },
  { kind: "rowboat", x: 1300, y: 650 },
  { kind: "rowboat", x: 1900, y: 600 },
  { kind: "driftwood", x: 1100, y: 690 },
  { kind: "driftwood", x: 1620, y: 620 },
  { kind: "driftwood", x: 360, y: 460 },
  { kind: "driftwood", x: 860, y: 600 },
  { kind: "barnacles", x: POINT.x - 60, y: POINT.y + 40 },
  { kind: "barnacles", x: POINT.x + 30, y: POINT.y + 80 },
  { kind: "barnacles", x: POINT.x + 90, y: POINT.y + 20 },
  { kind: "boulder", x: POINT.x - 20, y: POINT.y - 20 },
  { kind: "boulder", x: POINT.x + 60, y: POINT.y - 60 },
  { kind: "boulder", x: POINT.x - 90, y: POINT.y - 40 },
  { kind: "barnacles", x: 1960, y: 720 },
  { kind: "crate", x: 1420, y: shoreAt(1420) - 60 },
];
const beachOpen = (x: number, y: number, r: number) =>
  y > dunesAt(x) + 10 &&
  y < shoreAt(x) - 22 - r &&
  Math.abs(x - BX) > 30 + r &&
  !overlaps({ x: x - r, y: y - r, w: r * 2, h: r * 2 }, { x: BEACH_CAMP.x - 80, y: BEACH_CAMP.y - 60, w: 170, h: 90 }) &&
  [...POOLS, LAGOON].every((p) => !overlaps({ x: x - r, y: y - r, w: r * 2, h: r * 2 }, { x: p.x - 14, y: p.y - 12, w: p.w + 28, h: p.h + 24 })) &&
  PIERS.every((p) => Math.abs(x - p.x - p.w / 2) > 30 + r || y < p.y - 30);
const BEACH_SPOTS = (() => {
  const out: { x: number; y: number }[] = [];
  for (let gy = 150; gy < BH; gy += 95)
    for (let gx = 50; gx < BW - 40; gx += 105) {
      const x = Math.round(gx + (hash(gx, gy + 3) - 0.5) * 60);
      const y = Math.round(gy + (hash(gy + 4, gx) - 0.5) * 50);
      if (!inMap(x, y, BW, BH, 40) || !beachOpen(x, y, 4)) continue;
      if (BEACH_FIXED.some((p) => Math.hypot(p.x - x, p.y - y) < 26)) continue;
      out.push({ x, y });
    }
  return out;
})();
function beachProps(): Prop[] {
  const out: Prop[] = [...BEACH_FIXED];
  // along the top, past the edges too: the woods' edge, thick above the map
  for (let gy = -RIM + 6; gy < 76; gy += 22)
    for (let gx = -RIM + 6; gx < BW + RIM; gx += 24) {
      const x = Math.round(gx + (hash(gx, gy + 9) - 0.5) * 12);
      const y = Math.round(gy + (hash(gy + 9, gx) - 0.5) * 10);
      if (Math.abs(x - BX) < (y < 0 ? 26 : 44) || y > dunesAt(x) - 8) continue;
      if (hash(gx + 1, gy + 2) > (y < 0 ? 0.9 : 0.5)) continue;
      const r = hash(x, 9);
      out.push({ kind: r < 0.4 ? "tree" : r < 0.7 ? "pine" : "bush", x, y });
    }
  // palm groves on the dunes, out past the sides too
  for (let gx = -RIM + 20; gx < BW + RIM; gx += 64) {
    for (let j = 0; j < 3; j++) {
      const x = Math.round(gx + (hash(gx, j) - 0.5) * 40);
      const y = Math.round(150 + j * 90 + hash(j, gx) * 60);
      if (hash(gx + j, 41) > 0.42) continue;
      if (inMap(x, y, BW, BH, -1) && (!beachOpen(x, y, 6) || BEACH_SPOTS.some((s) => Math.hypot(s.x - x, s.y - y) < 20) || Math.hypot(x - HUTS.x, y - HUTS.y) < 150)) continue;
      if (BEACH_FIXED.some((p) => Math.hypot(p.x - x, p.y - y) < 30)) continue;
      out.push({ kind: hash(x, y) > 0.5 ? "palm" : "palm2", x, y });
    }
  }
  // and over the sand, clumps of palms, rocks and washed-up wood here and there
  for (let k = 0; k < 70; k++) {
    const x = Math.round(60 + hash(k, 91) * (BW - 120));
    const y = Math.round(200 + hash(91, k) * 520);
    if (!beachOpen(x, y, 10) || Math.hypot(x - HUTS.x, y - HUTS.y) < 140) continue;
    if (BEACH_SPOTS.some((s) => Math.hypot(s.x - x, s.y - y) < 30) || out.some((p) => Math.hypot(p.x - x, p.y - y) < 40)) continue;
    const r = hash(k, 93);
    if (r < 0.5) {
      // a clump of two or three palms
      out.push({ kind: "palm", x, y });
      out.push({ kind: "palm2", x: x + 22, y: y + 8 });
      if (r < 0.25) out.push({ kind: "palm", x: x - 12, y: y + 20 });
    } else out.push({ kind: r < 0.7 ? "driftwood" : r < 0.85 ? "barnacles" : "boulder", x, y });
  }
  return out;
}

/* ---- the Snowy Peaks: up the mountain path out of the forest's top, in at the peaks' bottom edge */

const PW = 1800;
const PH = 1250;
/** where the path comes in at the bottom */
const PX = 900;
/** the frozen lake (walked on: it is ice), the hot spring (water, warm: health comes back by it), the ice cave's mouth, the summit */
export const FROZEN_LAKE = { x: 420, y: 770, rx: 250, ry: 130 };
export const HOT_SPRING: Rect = { x: 250, y: 300, w: 120, h: 64 };
const CAVE = { x: 1480, y: 196 };
const SUMMIT = { x: 880, y: 120 };
const IGLOOS = { x: 690, y: 450 };
/** a stall of the hunters' by the way in */
export const PEAKS_CAMP = { x: 1090, y: 1070 };
const PEAKS_TRAILS: { points: [number, number][]; w: number }[] = [
  {
    points: [
      [PX, PH + RIM],
      [PX, PH],
      [PX + 6, 1120],
      [880, 980],
      [930, 820],
      [900, 640],
      [860, 460],
      [880, 300],
      [SUMMIT.x, SUMMIT.y + 40],
    ],
    w: 16,
  },
  // west to the lake's shore and on up to the hot spring
  {
    points: [
      [900, 640],
      [740, 680],
      [FROZEN_LAKE.x + FROZEN_LAKE.rx - 10, FROZEN_LAKE.y - 60],
      [560, 560],
      [440, 430],
      [HOT_SPRING.x + HOT_SPRING.w + 14, HOT_SPRING.y + 40],
    ],
    w: 12,
  },
  // east to the ice cave
  {
    points: [
      [865, 470],
      [1080, 420],
      [1300, 330],
      [CAVE.x - 30, CAVE.y + 60],
    ],
    w: 12,
  },
  // the hunters' stall off the way in
  {
    points: [
      [PX + 6, 1120],
      [PEAKS_CAMP.x - 20, PEAKS_CAMP.y + 20],
    ],
    w: 10,
  },
];
const PEAKS_FIXED: Prop[] = [
  ...CAMP_PROPS(PEAKS_CAMP, false),
  { kind: "cave", ...CAVE },
  { kind: "cairn", x: SUMMIT.x - 40, y: SUMMIT.y + 10 },
  { kind: "flag", x: SUMMIT.x + 4, y: SUMMIT.y - 6 },
  { kind: "igloo", x: IGLOOS.x - 60, y: IGLOOS.y },
  { kind: "igloo", x: IGLOOS.x + 30, y: IGLOOS.y + 40 },
  { kind: "igloo", x: IGLOOS.x - 20, y: IGLOOS.y - 70 },
  { kind: "campfire", x: IGLOOS.x + 70, y: IGLOOS.y - 20 },
  { kind: "log", x: IGLOOS.x + 72, y: IGLOOS.y - 44 },
  { kind: "snowfolk", x: IGLOOS.x + 110, y: IGLOOS.y + 10 },
  { kind: "snowfolk", x: 1020, y: 1180 },
  { kind: "snowfolk", x: 1240, y: 760 },
  { kind: "snowfolk", x: 260, y: 1050 },
  { kind: "crystal", x: CAVE.x - 90, y: CAVE.y + 30 },
  { kind: "crystal", x: CAVE.x + 80, y: CAVE.y + 40 },
  { kind: "crystal", x: 1620, y: 520 },
  { kind: "crystal", x: 1380, y: 1000 },
  { kind: "crystal", x: 560, y: 1080 },
  { kind: "crystal", x: 180, y: 640 },
  { kind: "crystal", x: 1150, y: 220 },
  { kind: "boulder", x: HOT_SPRING.x - 22, y: HOT_SPRING.y + 30 },
  { kind: "boulder", x: HOT_SPRING.x + 60, y: HOT_SPRING.y - 8 },
  { kind: "boulder", x: SUMMIT.x + 60, y: SUMMIT.y + 4 },
  { kind: "boulder", x: SUMMIT.x - 90, y: SUMMIT.y + 30 },
  { kind: "boulder", x: 1560, y: 860 },
  { kind: "log", x: 1180, y: 900 },
  { kind: "log", x: 640, y: 980 },
];
const inLake = (x: number, y: number, pad = 0) => ((x - FROZEN_LAKE.x) / (FROZEN_LAKE.rx + pad)) ** 2 + ((y - FROZEN_LAKE.y) / (FROZEN_LAKE.ry + pad)) ** 2 < 1;
/** the lake, the spring, the camps and the landmarks' yards: no tree grows there */
const peaksOpen = (x: number, y: number, r: number) =>
  PEAKS_TRAILS.every((t) => fromLine(x, y, t.points) > t.w / 2 + 10 + r) &&
  !inLake(x, y, 18 + r) &&
  !overlaps({ x: x - r, y: y - r, w: r * 2, h: r * 2 }, { x: HOT_SPRING.x - 40, y: HOT_SPRING.y - 30, w: HOT_SPRING.w + 80, h: HOT_SPRING.h + 60 }) &&
  !overlaps({ x: x - r, y: y - r, w: r * 2, h: r * 2 }, { x: PEAKS_CAMP.x - 90, y: PEAKS_CAMP.y - 70, w: 190, h: 110 }) &&
  !overlaps({ x: x - r, y: y - r, w: r * 2, h: r * 2 }, { x: IGLOOS.x - 120, y: IGLOOS.y - 120, w: 270, h: 200 }) &&
  Math.hypot(x - CAVE.x, (y - CAVE.y - 30) * 1.3) > 120 + r &&
  Math.hypot(x - SUMMIT.x, (y - SUMMIT.y) * 1.3) > 110 + r;
const PEAKS_SPOTS = (() => {
  const out: { x: number; y: number }[] = [];
  for (let gy = 70; gy < PH - 40; gy += 100)
    for (let gx = 60; gx < PW - 40; gx += 105) {
      const x = Math.round(gx + (hash(gx + 5, gy) - 0.5) * 60);
      const y = Math.round(gy + (hash(gy, gx + 5) - 0.5) * 60);
      if (!inMap(x, y, PW, PH, 40)) continue;
      if (overlaps({ x: x - 8, y: y - 8, w: 16, h: 16 }, { x: HOT_SPRING.x - 12, y: HOT_SPRING.y - 10, w: HOT_SPRING.w + 24, h: HOT_SPRING.h + 20 })) continue;
      if (PEAKS_FIXED.some((p) => Math.hypot(p.x - x, p.y - y) < (p.kind === "cave" ? 80 : p.kind === "igloo" ? 40 : p.kind === "tent" ? 50 : 22))) continue;
      out.push({ x, y });
    }
  return out;
})();
function peaksProps(): Prop[] {
  const trees: Prop[] = [];
  const step = 22;
  for (let gy = -RIM + 8; gy < PH + RIM; gy += step)
    for (let gx = -RIM + 8; gx < PW + RIM; gx += step) {
      const x = Math.round(gx + (hash(gx + 2, gy) - 0.5) * 14);
      const y = Math.round(gy + (hash(gy, gx + 2) - 0.5) * 14);
      const edge = Math.min(x, y, PW - x, PH - y);
      if (edge < 0) {
        // past the edge: a thick snowy wood, but for the path coming up
        if ((y > PH && Math.abs(x - PX) < 26) || hash(gx + 4, gy + 9) > 0.88) continue;
      } else {
        const want = edge < 40 ? 0.84 : edge < 100 ? 0.38 : 0.12;
        if (hash(gx + 4, gy + 9) > want || !peaksOpen(x, y, edge < 40 ? -4 : 2)) continue;
        if (PEAKS_SPOTS.some((s) => Math.hypot(s.x - x, s.y - y) < 18) || PEAKS_FIXED.some((p) => Math.hypot(p.x - x, p.y - y) < (p.kind === "cave" ? 90 : p.kind === "igloo" ? 46 : 26))) continue;
      }
      const r = hash(gx + 13, gy + 3);
      trees.push({ kind: r < 0.72 ? "pine" : r < 0.82 ? "tree" : r < 0.92 ? "rock" : "bush", x, y });
    }
  return [...PEAKS_FIXED, ...trees];
}

/* ---- the maps */

let maps: Record<RegionId, RegionMap> | null = null;
export function regionMap(id: RegionId): RegionMap {
  if (!maps) {
    const stream: Rect[] = [];
    for (let y = 0; y < FH; y += 6) stream.push({ x: streamAt(y + 3) - STREAM_W / 2, y, w: STREAM_W, h: 6 });
    const spring: Rect[] = [];
    for (let y = 0; y < HOT_SPRING.h; y += 4) {
      // the spring as an oval of boxes, so its banks can be walked round closely
      const half = (HOT_SPRING.w / 2) * Math.sqrt(Math.max(0, 1 - ((y + 2 - HOT_SPRING.h / 2) / (HOT_SPRING.h / 2)) ** 2));
      spring.push({ x: HOT_SPRING.x + HOT_SPRING.w / 2 - half, y: HOT_SPRING.y + y, w: half * 2, h: 4 });
    }
    const sea: Rect[] = [];
    for (let x = 0; x < BW; x += 8) sea.push({ x, y: shoreAt(x + 4), w: 8, h: BH - shoreAt(x + 4) });
    maps = {
      forest: {
        id: "forest",
        w: FW,
        h: FH,
        trails: FOREST_TRAILS,
        water: [...stream, POND],
        decks: [BRIDGE],
        props: forestProps(),
        exits: [
          { to: "farm", rect: { x: FW - 8, y: EY - 14, w: 8, h: 28 }, at: { x: 18, y: ROAD.y1 - 2 }, facing: "right", sign: { x: FW - 40, y: EY - 16 } },
          { to: "peaks", rect: { x: NX - 14, y: 0, w: 28, h: 24 }, at: { x: PX, y: PH - 30 }, facing: "up", sign: { x: NX + 34, y: 40 } },
        ],
        finds: FOREST_SPOTS,
      },
      beach: {
        id: "beach",
        w: BW,
        h: BH,
        trails: [
          {
            points: [
              [BX, -RIM],
              [BX, 0],
              [BX + 2, 70],
              [BX - 4, 150],
            ],
            w: 14,
          },
        ],
        water: [...sea, ...POOLS, LAGOON],
        decks: PIERS,
        props: beachProps(),
        exits: [{ to: "farm", rect: { x: BX - 14, y: 0, w: 28, h: 24 }, at: { x: SOUTH_TRAIL.x + SOUTH_TRAIL.w / 2, y: WORLD_H - 20 }, facing: "up", sign: { x: BX + 34, y: 46 } }],
        finds: BEACH_SPOTS,
      },
      peaks: {
        id: "peaks",
        w: PW,
        h: PH,
        trails: PEAKS_TRAILS,
        water: spring.filter((r) => r.w > 0),
        decks: [],
        props: peaksProps(),
        exits: [{ to: "forest", rect: { x: PX - 14, y: PH - 8, w: 28, h: 8 }, at: { x: NX, y: 36 }, facing: "down", sign: { x: PX + 36, y: PH - 24 } }],
        finds: PEAKS_SPOTS,
      },
    };
    // a spot under a piece of scenery's feet is no spot; no tree or rock stands in front of a signpost
    const TREES = new Set<Prop["kind"]>(["tree", "pine", "apple", "bush", "rock", "stump", "oak", "fern"]);
    for (const m of Object.values(maps)) {
      m.props = m.props.filter((p) => !TREES.has(p.kind) || m.exits.every((e) => p.x < e.sign.x - 30 || p.x > e.sign.x + 30 || p.y < e.sign.y - 10 || p.y > e.sign.y + 34));
      const feet = m.props.map(propBase).filter((r): r is Rect => !!r);
      m.finds = m.finds.filter((s) => feet.every((r) => !overlaps({ x: s.x - 7, y: s.y - 7, w: 14, h: 14 }, r)));
    }
  }
  return maps[id];
}
export const isRegion = (s: string): s is RegionId => s in REGIONS;

/** the farm's ways out: the road's west end into the forest, the trail south of the lake to the beach */
export const FARM_EXITS: Exit[] = [
  { to: "forest", rect: { x: 0, y: ROAD.y0 - 6, w: 8, h: ROAD.y1 - ROAD.y0 + 12 }, at: { x: FW - 20, y: EY }, facing: "left", sign: WEST_SIGN },
  { to: "beach", rect: { x: SOUTH_TRAIL.x - 4, y: WORLD_H - 8, w: SOUTH_TRAIL.w + 8, h: 8 }, at: { x: BX, y: 46 }, facing: "down", sign: { x: SOUTH_TRAIL.x + SOUTH_TRAIL.w + 16, y: WORLD_H - 26 } },
];
export const exitsOf = (p: Place): Exit[] => (p === "farm" ? FARM_EXITS : regionMap(p).exits);
/**
 * The way into a place: from here if a road leads straight there, else the first road in from anywhere (the farm's
 * own first). Where the map sends the farmer, and where one brought round after a fall comes to.
 */
export const wayInto = (to: Place, from?: Place): Exit | undefined =>
  (from && from !== to ? exitsOf(from).find((e) => e.to === to) : undefined) ?? PLACES.flatMap((p) => exitsOf(p.id)).find((e) => e.to === to);
export const sizeOf = (p: Place) => (p === "farm" ? { w: WORLD_W, h: WORLD_H } : { w: regionMap(p).w, h: regionMap(p).h });

/** each way out's signpost as a thing to use: its target is the place it leads to (by its place in PLACES) */
export function exitObjects(p: Place): WorldObject[] {
  return exitsOf(p).map((e) => ({
    kind: "exit",
    i: PLACES.findIndex((q) => q.id === e.to),
    rect: { x: e.sign.x - 10, y: e.sign.y - 5, w: 20, h: 5 },
    hit: { x: e.sign.x - 16, y: e.sign.y - 22, w: 32, h: 24 },
    spot: { x: e.sign.x, y: e.sign.y + 8 },
  }));
}
/** the hunters' tent in a land: the armoury, its weapons, armour and potions for sale */
export function campObjects(id: RegionId): WorldObject[] {
  const c = id === "forest" ? FOREST_CAMP : id === "beach" ? BEACH_CAMP : PEAKS_CAMP;
  return [{ kind: "armory", i: 0, rect: { x: c.x - 27, y: c.y - 18, w: 54, h: 18 }, hit: { x: c.x - 30, y: c.y - 54, w: 60, h: 58 }, focus: { x: c.x - 30, y: c.y - 54, w: 60, h: 56 }, spot: { x: c.x, y: c.y + 10 } }];
}

/** the day's finds in a land as things to pick up */
export function findObjects(f: FarmState, id: RegionId, day: string): WorldObject[] {
  const m = regionMap(id);
  return findsLeft(f, id, day).map((x) => {
    const s = m.finds[x.spot];
    return { kind: "forage", i: findTarget(id, x.spot), rect: { x: s.x - 5, y: s.y - 4, w: 10, h: 5 }, hit: { x: s.x - 9, y: s.y - 14, w: 18, h: 16 }, focus: { x: s.x - 6, y: s.y - 12, w: 12, h: 13 }, spot: { x: s.x, y: s.y + 6 } };
  });
}

/** the way out whose strip the farmer's feet are in, if any */
export function exitAt(p: Place, x: number, y: number): Exit | null {
  return exitsOf(p).find((e) => x >= e.rect.x && x <= e.rect.x + e.rect.w && y >= e.rect.y && y <= e.rect.y + e.rect.h) ?? null;
}

/** what the farmer bumps into in a land: its scenery's feet, and the water but where a deck crosses it */
const wallLists = new Map<RegionId, Rect[]>();
export function regionWalls(id: RegionId): Rect[] {
  const known = wallLists.get(id);
  if (known) return known;
  const m = regionMap(id);
  const water = m.water.flatMap((w) => cutOut(w, m.decks));
  const list = [...water, ...m.props.filter((p) => p.x >= -10 && p.y >= -10 && p.x <= m.w + 10 && p.y <= m.h + 20).map(propBase).filter((r): r is Rect => !!r)];
  wallLists.set(id, list);
  return list;
}
/** a box with the decks cut out of it (as up to four boxes round each) */
function cutOut(r: Rect, holes: Rect[]): Rect[] {
  let parts = [r];
  for (const h of holes) {
    const next: Rect[] = [];
    for (const p of parts) {
      if (!overlaps(p, h)) {
        next.push(p);
        continue;
      }
      if (h.y > p.y) next.push({ x: p.x, y: p.y, w: p.w, h: h.y - p.y });
      if (h.y + h.h < p.y + p.h) next.push({ x: p.x, y: h.y + h.h, w: p.w, h: p.y + p.h - h.y - h.h });
      const y0 = Math.max(p.y, h.y);
      const y1 = Math.min(p.y + p.h, h.y + h.h);
      if (h.x > p.x) next.push({ x: p.x, y: y0, w: h.x - p.x, h: y1 - y0 });
      if (h.x + h.w < p.x + p.w) next.push({ x: h.x + h.w, y: y0, w: p.x + p.w - h.x - h.w, h: y1 - y0 });
    }
    parts = next;
  }
  return parts.filter((p) => p.w > 0 && p.h > 0);
}
/** what of a piece of scenery the feet bump into (nothing for a fern) */
export function propBase(p: Prop): Rect | null {
  const box = (w: number, h: number): Rect => ({ x: p.x - w / 2, y: p.y - h, w, h });
  switch (p.kind) {
    case "fern":
      return null;
    case "cabin":
      return box(56, 26);
    case "oak":
      return box(22, 8);
    case "log":
    case "driftwood":
    case "rowboat":
      return box(30, 7);
    case "boulder":
    case "barnacles":
      return box(20, 7);
    case "tent":
      return box(54, 18);
    case "rack":
    case "potionstall":
      return box(30, 7);
    case "anvil":
    case "barrels":
      return box(20, 7);
    case "dummy":
    case "armorstand":
    case "banner":
      return box(8, 4);
    case "campfire":
    case "sandcastle":
    case "crate":
    case "mushstump":
    case "crystal":
    case "cairn":
      return box(14, 6);
    case "igloo":
      return box(44, 14);
    case "snowfolk":
      return box(10, 5);
    case "flag":
      return box(4, 3);
    case "cave":
      return box(84, 26);
    case "palm":
    case "palm2":
      return box(7, 4);
    case "umbrella":
      return box(5, 3);
    default:
      return sceneryBase({ kind: p.kind, x: p.x, y: p.y });
  }
}

/* ---- the day's finds */

const seedOf = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
/** a little random number maker from a seed, the same numbers each time for the same seed */
function rngOf(seed: number) {
  let a = seed || 1;
  return () => {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    return ((a >>> 0) % 100000) / 100000;
  };
}
/** what lies where in a land today: so many of its spots, each with a find picked by weight; the same all day */
export function findsOn(id: RegionId, day: string): { spot: number; item: string }[] {
  const kind = REGIONS[id];
  const spots = regionMap(id).finds.map((_, i) => i);
  const rng = rngOf(seedOf(`${id}:${day}`));
  for (let k = spots.length - 1; k > 0; k--) {
    const j = Math.floor(rng() * (k + 1));
    [spots[k], spots[j]] = [spots[j], spots[k]];
  }
  const total = kind.finds.reduce((s, f) => s + f.weight, 0);
  return spots
    .slice(0, kind.perDay)
    .sort((a, b) => a - b)
    .map((spot) => {
      let r = rng() * total;
      const find = kind.finds.find((f) => (r -= f.weight) < 0) ?? kind.finds[0];
      return { spot, item: find.item };
    });
}
/** the day's finds still lying about */
export function findsLeft(f: FarmState, id: RegionId, day: string) {
  const taken = f.wild.day === day ? f.wild.taken : [];
  return findsOn(id, day).filter((x) => !taken.includes(`${id}:${x.spot}`));
}
/** a find picked up: into the barn, a point of XP; once a day each */
export function pickFind(f: FarmState, id: RegionId, spot: number, day: string): { farm: FarmState; item: string } | null {
  const find = findsLeft(f, id, day).find((x) => x.spot === spot);
  if (!find || !ITEMS[find.item]) return null;
  const taken = f.wild.day === day ? f.wild.taken : [];
  return {
    item: find.item,
    farm: { ...f, xp: f.xp + 1, barn: { ...f.barn, [find.item]: (f.barn[find.item] ?? 0) + 1 }, wild: { day, taken: [...taken, `${id}:${spot}`] } },
  };
}
/** a find as a target: the land and its spot in one number (a land's thousand) */
const FIND_LANDS: RegionId[] = ["forest", "beach", "peaks"];
export const findTarget = (id: RegionId, spot: number) => FIND_LANDS.indexOf(id) * 1000 + spot;
export const fromFindTarget = (i: number): { id: RegionId; spot: number } => ({ id: FIND_LANDS[Math.min(FIND_LANDS.length - 1, Math.floor(i / 1000))], spot: i % 1000 });
/** by the hot spring up the peaks: health comes back fast there */
export const nearSpring = (id: string, x: number, y: number) => id === "peaks" && Math.hypot(x - (HOT_SPRING.x + HOT_SPRING.w / 2), (y - (HOT_SPRING.y + HOT_SPRING.h / 2)) * 1.4) < HOT_SPRING.w / 2 + 36;
