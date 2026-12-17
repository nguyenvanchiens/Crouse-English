/**
 * The farm as a 2D map: where everything stands, what the farmer bumps into, and what is close enough to use.
 * World units are pixels of the pixel art (drawn 2× or more); pure functions, so they can be tested.
 */
import type { FarmState } from "./farm";

export const WORLD_W = 384;
export const WORLD_H = 256;
/** the farmer's feet: a small box at the bottom of the sprite */
export const FEET = { w: 10, h: 6 };
export const SPEED = 72; // world px a second

export interface Rect { x: number; y: number; w: number; h: number }
export type TargetKind = "plot" | "pen" | "board" | "barn" | "shop" | "home";
export interface Target { kind: TargetKind; i: number }
export interface WorldObject extends Target {
  rect: Rect;
  /** where the farmer stands to use it */
  spot: { x: number; y: number };
}

export const PLOT = { x0: 16, y0: 100, size: 32, gap: 8, cols: 6 };
export const PEN = { x0: 268, y0: 100, w: 52, h: 34, gap: 6, cols: 2 };

export const HOME: Rect = { x: 12, y: 8, w: 66, h: 62 };
export const BOARD: Rect = { x: 100, y: 34, w: 34, h: 34 };
export const BARN: Rect = { x: 150, y: 6, w: 66, h: 64 };
export const SHOP: Rect = { x: 234, y: 18, w: 62, h: 52 };

/** decorations stand in fixed places, out of the way of plots, pens and doors */
export const DECOR_SPOTS: Record<string, { x: number; y: number }> = {
  tree: { x: 314, y: 10 },
  flowers: { x: 352, y: 54 },
  scarecrow: { x: 236, y: 214 },
  dog: { x: 84, y: 74 },
  windmill: { x: 340, y: 4 },
  pond: { x: 16, y: 222 },
  house: { x: 302, y: 50 },
  rainbow: { x: 0, y: 0 },
};

export const START = { x: 120, y: 88 };

export function plotRect(i: number): Rect {
  const c = i % PLOT.cols;
  const r = Math.floor(i / PLOT.cols);
  return { x: PLOT.x0 + c * (PLOT.size + PLOT.gap), y: PLOT.y0 + r * (PLOT.size + PLOT.gap), w: PLOT.size, h: PLOT.size };
}

export function penRect(i: number): Rect {
  const c = i % PEN.cols;
  const r = Math.floor(i / PEN.cols);
  return { x: PEN.x0 + c * (PEN.w + PEN.gap), y: PEN.y0 + r * (PEN.h + PEN.gap), w: PEN.w, h: PEN.h };
}

const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
/** the spot in front of a building's door, just below it */
const front = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h + 8 });

/** Everything the farmer can use, for the farm as it stands. */
export function worldObjects(f: FarmState): WorldObject[] {
  return [
    { kind: "home", i: 0, rect: HOME, spot: front(HOME) },
    { kind: "board", i: 0, rect: BOARD, spot: front(BOARD) },
    { kind: "barn", i: 0, rect: BARN, spot: front(BARN) },
    { kind: "shop", i: 0, rect: SHOP, spot: front(SHOP) },
    ...f.plots.map((_, i) => ({ kind: "plot" as const, i, rect: plotRect(i), spot: center(plotRect(i)) })),
    ...f.pens.map((_, i) => ({ kind: "pen" as const, i, rect: penRect(i), spot: { x: center(penRect(i)).x, y: penRect(i).y + penRect(i).h - 6 } })),
  ];
}

/** What the farmer cannot walk through: the lower part of each building (the roof can overlap them). */
export function solids(): Rect[] {
  const base = (r: Rect, roof: number): Rect => ({ x: r.x + 2, y: r.y + roof, w: r.w - 4, h: r.h - roof });
  return [base(HOME, 26), base(BARN, 28), base(SHOP, 22), { x: BOARD.x + 4, y: BOARD.y + 22, w: BOARD.w - 8, h: 10 }];
}

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const feetAt = (x: number, y: number): Rect => ({ x: x - FEET.w / 2, y: y - FEET.h, w: FEET.w, h: FEET.h });

/**
 * Moves the farmer's feet (x, y) by (dx, dy), one axis at a time so they slide along walls, and keeps them
 * on the map.
 */
export function moveFeet(x: number, y: number, dx: number, dy: number, walls: Rect[] = solids()): { x: number; y: number } {
  const clampX = (v: number) => Math.min(WORLD_W - FEET.w / 2, Math.max(FEET.w / 2, v));
  const clampY = (v: number) => Math.min(WORLD_H - 1, Math.max(FEET.h + 14, v));
  let nx = clampX(x + dx);
  if (walls.some((w) => overlaps(feetAt(nx, y), w))) nx = x;
  let ny = clampY(y + dy);
  if (walls.some((w) => overlaps(feetAt(nx, ny), w))) ny = y;
  return { x: nx, y: ny };
}

/** The object the farmer is close enough to use, nearest first; null when none is in reach. */
export function nearest(objects: WorldObject[], x: number, y: number, reach = 18): WorldObject | null {
  // in range when the feet touch the thing's edge (within EDGE) or stand near its spot (within reach);
  // the closest edge wins, then the closest spot, so standing between two plots still picks one
  const EDGE = 6;
  let best: WorldObject | null = null;
  let bestEdge = Infinity;
  let bestSpot = Infinity;
  for (const o of objects) {
    const r = o.rect;
    const edge = Math.hypot(Math.max(r.x - x, 0, x - (r.x + r.w)), Math.max(r.y - y, 0, y - (r.y + r.h)));
    const spot = Math.hypot(o.spot.x - x, o.spot.y - y);
    if (edge > EDGE && spot > reach) continue;
    if (edge < bestEdge || (edge === bestEdge && spot < bestSpot)) {
      best = o;
      bestEdge = edge;
      bestSpot = spot;
    }
  }
  return best;
}

/** The object under a point of the map (a tap or click), if any. */
export function objectAt(objects: WorldObject[], x: number, y: number): WorldObject | null {
  // later objects (plots, pens) sit on top of the ground, buildings first
  for (let k = objects.length - 1; k >= 0; k--) {
    const r = objects[k].rect;
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return objects[k];
  }
  return null;
}
