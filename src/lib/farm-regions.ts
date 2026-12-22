/**
 * The lands beyond the farm as maps of their own: their size, the trails drawn on them, the water and the things
 * the farmer bumps into, the ways out (each an edge of the map that leads to another place, with a signpost by it),
 * and the spots where something lies to be picked up, a new handful each day. Pure, so it can be tested.
 */
import { ITEMS } from "@/content/farm";
import { REGIONS, type Place, type RegionId } from "@/content/regions";
import type { FarmState } from "./farm";
import { ROAD, SOUTH_TRAIL, WORLD_H, WORLD_W, sceneryBase, type Rect, type SceneryKind, type WorldObject } from "./farm-world";
import { PLACES } from "@/content/regions";

/** a piece of a land's scenery: the farm's trees and rocks, or one of the lands' own things */
export type PropKind = "palm" | "palm2" | "umbrella" | "sandcastle" | "driftwood" | "barnacles" | "rowboat" | "crate" | "oak" | "log" | "fern" | "cabin" | "campfire" | "boulder" | "mushstump";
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

const FW = 760;
const FH = 560;
/** the stream runs down the forest, winding; the trail crosses it by a bridge */
export const streamAt = (y: number) => 350 + Math.sin(y / 70) * 16;
const STREAM_W = 30;
const FOREST_TRAIL: [number, number][] = [
  [FW, 302],
  [640, 302],
  [560, 290],
  [470, 284],
  [streamAt(283) + 22, 283],
  [streamAt(283) - 22, 283],
  [300, 282],
  [240, 284],
  [206, 258],
  [200, 150],
];
const FOREST_BRANCH: [number, number][] = [
  [240, 284],
  [190, 340],
  [150, 420],
];
const BRIDGE: Rect = { x: streamAt(283) - 26, y: 272, w: 52, h: 22 };
const POND: Rect = { x: 50, y: 60, w: 120, h: 64 };
const FOREST_FINDS = [
  [600, 252],
  [664, 350],
  [704, 236],
  [524, 352],
  [486, 226],
  [432, 344],
  [282, 334],
  [226, 364],
  [158, 300],
  [266, 228],
  [306, 150],
  [116, 186],
  [86, 286],
  [204, 432],
  [566, 452],
  [430, 470],
].map(([x, y]) => ({ x, y }));

function forestProps(): Prop[] {
  const fixed: Prop[] = [
    { kind: "cabin", x: 200, y: 140 },
    { kind: "campfire", x: 262, y: 196 },
    { kind: "oak", x: 572, y: 160 },
    { kind: "oak", x: 104, y: 486 },
    { kind: "log", x: 478, y: 418 },
    { kind: "log", x: 640, y: 196 },
    { kind: "boulder", x: 300, y: 476 },
    { kind: "boulder", x: 664, y: 470 },
    { kind: "mushstump", x: 412, y: 388 },
    { kind: "fern", x: 452, y: 250 },
    { kind: "fern", x: 300, y: 380 },
    { kind: "fern", x: 140, y: 250 },
    { kind: "fern", x: 600, y: 390 },
    { kind: "fern", x: 520, y: 470 },
  ];
  const clear = (x: number, y: number, r: number) =>
    fromLine(x, y, FOREST_TRAIL) > 18 + r &&
    fromLine(x, y, FOREST_BRANCH) > 16 + r &&
    Math.abs(x - streamAt(y)) > STREAM_W / 2 + 12 + r &&
    !overlaps({ x: x - 8, y: y - 8, w: 16, h: 16 }, { x: POND.x - 10, y: POND.y - 6, w: POND.w + 20, h: POND.h + 16 }) &&
    !overlaps({ x: x - 6, y: y - 6, w: 12, h: 12 }, { x: 150, y: 70, w: 140, h: 150 }) &&
    FOREST_FINDS.every((s) => Math.hypot(s.x - x, s.y - y) > 20 + r) &&
    fixed.every((p) => Math.hypot(p.x - x, p.y - y) > (p.kind === "oak" ? 40 : 24) + r);
  const trees: Prop[] = [];
  // a thick wood round the edges, thinner inside; never on the trail, the stream, the pond or the cabin's ground
  for (let gy = 10; gy < FH + 10; gy += 22)
    for (let gx = 8; gx < FW + 8; gx += 22) {
      const x = Math.round(gx + (hash(gx, gy) - 0.5) * 14);
      const y = Math.round(gy + (hash(gy, gx) - 0.5) * 14);
      const edge = Math.min(x, y, FW - x, FH - y);
      const want = edge < 34 ? 0.92 : edge < 70 ? 0.45 : 0.16;
      if (hash(gx + 3, gy + 7) > want || !clear(x, y, edge < 34 ? -6 : 0)) continue;
      const r = hash(gx + 11, gy + 5);
      trees.push({ kind: r < 0.55 ? "pine" : r < 0.85 ? "tree" : r < 0.95 ? "bush" : "rock", x, y });
    }
  return [...fixed, ...trees];
}

/* ---- Sunny Beach: in at its north edge from the trail south of the farm */

const BW = 800;
const BH = 540;
/** where the sand ends and the sea begins */
export const SHORE = 412;
const PIER: Rect = { x: 580, y: 372, w: 24, h: 150 };
const TIDE_POOL: Rect = { x: 640, y: 292, w: 44, h: 18 };
const BEACH_FINDS = [
  [120, 250],
  [190, 300],
  [260, 350],
  [330, 390],
  [420, 380],
  [470, 300],
  [540, 250],
  [620, 360],
  [700, 270],
  [740, 380],
  [80, 380],
  [250, 200],
  [380, 210],
  [600, 190],
  [690, 330],
  [520, 392],
].map(([x, y]) => ({ x, y }));
function beachProps(): Prop[] {
  const fixed: Prop[] = [
    { kind: "palm", x: 120, y: 176 },
    { kind: "palm2", x: 206, y: 140 },
    { kind: "palm", x: 524, y: 150 },
    { kind: "palm2", x: 708, y: 196 },
    { kind: "palm", x: 762, y: 318 },
    { kind: "palm2", x: 52, y: 322 },
    { kind: "palm", x: 640, y: 116 },
    { kind: "umbrella", x: 300, y: 262 },
    { kind: "sandcastle", x: 366, y: 302 },
    { kind: "rowboat", x: 176, y: 380 },
    { kind: "driftwood", x: 466, y: 352 },
    { kind: "barnacles", x: 724, y: 404 },
    { kind: "barnacles", x: 32, y: 404 },
    { kind: "crate", x: 520, y: 326 },
  ];
  // the grass along the top: bushes and trees, the trail left clear
  const top: Prop[] = [];
  for (let x = 10; x < BW; x += 26) {
    if (Math.abs(x - 400) < 40) continue;
    const y = Math.round(28 + hash(x, 3) * 26);
    const r = hash(x, 9);
    top.push({ kind: r < 0.4 ? "tree" : r < 0.75 ? "bush" : "pine", x: Math.round(x + (hash(3, x) - 0.5) * 10), y });
  }
  return [...fixed, ...top];
}

/* ---- the maps */

let maps: Record<RegionId, RegionMap> | null = null;
export function regionMap(id: RegionId): RegionMap {
  if (!maps) {
    const stream: Rect[] = [];
    for (let y = 0; y < FH; y += 6) stream.push({ x: streamAt(y + 3) - STREAM_W / 2, y, w: STREAM_W, h: 6 });
    maps = {
      forest: {
        id: "forest",
        w: FW,
        h: FH,
        trails: [
          { points: FOREST_TRAIL, w: 14 },
          { points: FOREST_BRANCH, w: 10 },
        ],
        water: [...stream, POND],
        decks: [BRIDGE],
        props: forestProps(),
        exits: [{ to: "farm", rect: { x: FW - 8, y: 288, w: 8, h: 28 }, at: { x: 18, y: ROAD.y1 - 2 }, facing: "right", sign: { x: FW - 34, y: 288 } }],
        finds: FOREST_FINDS,
      },
      beach: {
        id: "beach",
        w: BW,
        h: BH,
        trails: [
          {
            points: [
              [400, 0],
              [402, 60],
              [396, 110],
            ],
            w: 14,
          },
        ],
        water: [{ x: 0, y: SHORE, w: BW, h: BH - SHORE }, TIDE_POOL],
        decks: [PIER],
        props: beachProps(),
        exits: [{ to: "farm", rect: { x: 386, y: 0, w: 28, h: 24 }, at: { x: SOUTH_TRAIL.x + SOUTH_TRAIL.w / 2, y: WORLD_H - 20 }, facing: "up", sign: { x: 432, y: 44 } }],
        finds: BEACH_FINDS,
      },
    };
  }
  return maps[id];
}
export const isRegion = (s: string): s is RegionId => s in REGIONS;

/** the farm's ways out: the road's west end into the forest, the trail south of the lake to the beach */
export const FARM_EXITS: Exit[] = [
  { to: "forest", rect: { x: 0, y: ROAD.y0 - 6, w: 8, h: ROAD.y1 - ROAD.y0 + 12 }, at: { x: FW - 20, y: 304 }, facing: "left", sign: { x: 22, y: ROAD.y0 - 4 } },
  { to: "beach", rect: { x: SOUTH_TRAIL.x - 4, y: WORLD_H - 8, w: SOUTH_TRAIL.w + 8, h: 8 }, at: { x: 400, y: 46 }, facing: "down", sign: { x: SOUTH_TRAIL.x + SOUTH_TRAIL.w + 16, y: WORLD_H - 26 } },
];
export const exitsOf = (p: Place): Exit[] => (p === "farm" ? FARM_EXITS : regionMap(p).exits);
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
  const list = [...water, ...m.props.map(propBase).filter((r): r is Rect => !!r)];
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
    case "campfire":
    case "sandcastle":
    case "crate":
    case "mushstump":
      return box(14, 6);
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
/** a find as a target: the land and its spot in one number (a land's hundred) */
export const findTarget = (id: RegionId, spot: number) => (id === "beach" ? 100 : 0) + spot;
export const fromFindTarget = (i: number): { id: RegionId; spot: number } => (i >= 100 ? { id: "beach", spot: i - 100 } : { id: "forest", spot: i });
