/**
 * The farm as a 2D map: where everything stands, what the farmer bumps into, and what is close enough to use.
 * World units are pixels of the pixel art (drawn 2× or more); pure functions, so they can be tested.
 */
import { ITEMS, PEN_PAIR, PLOT_ROW } from "@/content/farm";
import { nextPenPrice, nextPlotPrice, type FarmState } from "./farm";

export const WORLD_W = 448;
export const WORLD_H = 320;
/** the farmer's feet: a small box at the bottom of the sprite */
export const FEET = { w: 10, h: 6 };
export const SPEED = 72; // world px a second

export interface Rect { x: number; y: number; w: number; h: number }
export type TargetKind = "plot" | "pen" | "board" | "barn" | "shop" | "home" | "shelf" | "door" | "npc" | "land" | "pens" | "lake" | "gate";
export interface Target { kind: TargetKind; i: number }
export interface WorldObject extends Target {
  rect: Rect;
  /** what a tap takes it to be, when not the same as what the farmer reaches (rect) */
  hit?: Rect;
  /** what is shown as chosen when it is in reach: the thing itself as drawn, when not its hit or rect */
  focus?: Rect;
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

/* ---- the land round the farm: a lake with a jetty to fish from, and trees, bushes and rocks */

/** the lake, below the pens; the jetty runs into it from the end of the path */
export const LAKE: Rect = { x: 196, y: 270, w: 124, h: 46 };
export const JETTY: Rect = { x: 246, y: 262, w: 22, h: 28 };
/** the sign at the east end of the road, where the way into the Monster Wood starts */
export const GATE = { x: 441, y: 102 };
/** where the farmer stands to fish: the end of the jetty */
export const FISH_SPOT = { x: JETTY.x + JETTY.w / 2, y: JETTY.y + JETTY.h - 2 };

export type SceneryKind = "tree" | "pine" | "bush" | "rock" | "stump" | "hay";
/** scenery by the point at the foot of each thing (its trunk or base), drawn back to front with everything else */
export const SCENERY: { kind: SceneryKind; x: number; y: number }[] = [
  // the wood on the right, along the edge of the map
  { kind: "pine", x: 400, y: 34 },
  { kind: "tree", x: 430, y: 66 },
  { kind: "tree", x: 404, y: 124 },
  { kind: "pine", x: 434, y: 150 },
  { kind: "tree", x: 406, y: 196 },
  { kind: "pine", x: 436, y: 230 },
  { kind: "tree", x: 410, y: 258 },
  { kind: "bush", x: 392, y: 160 },
  { kind: "rock", x: 424, y: 106 },
  // along the bottom, either side of the lake
  { kind: "tree", x: 22, y: 292 },
  { kind: "pine", x: 52, y: 314 },
  { kind: "tree", x: 98, y: 300 },
  { kind: "pine", x: 140, y: 316 },
  { kind: "tree", x: 158, y: 300 },
  { kind: "bush", x: 74, y: 270 },
  { kind: "bush", x: 122, y: 276 },
  { kind: "stump", x: 186, y: 256 },
  { kind: "rock", x: 186, y: 314 },
  { kind: "tree", x: 354, y: 304 },
  { kind: "pine", x: 372, y: 284 },
  { kind: "tree", x: 404, y: 314 },
  { kind: "pine", x: 436, y: 292 },
  { kind: "bush", x: 330, y: 270 },
  { kind: "rock", x: 314, y: 262 },
  // hay on the lawn below the field
  { kind: "hay", x: 120, y: 238 },
  { kind: "hay", x: 134, y: 243 },
];

/** what of a piece of scenery the farmer bumps into: a trunk, or the whole of a low thing */
function sceneryBase(k: { kind: SceneryKind; x: number; y: number }): Rect {
  const w = k.kind === "bush" ? 12 : k.kind === "rock" || k.kind === "hay" ? 9 : 6;
  return { x: k.x - w / 2, y: k.y - 4, w, h: 4 };
}

/* ---- customers: one for each order, waiting on the path between the buildings */

/** where the customer of each order slot waits, and where they walk in from (the path's ends) */
export const NPC_SPOTS = [
  { x: 92, y: 90 },
  { x: 158, y: 90 },
  { x: 228, y: 90 },
];
export const NPC_ENTRY = [
  { x: -10, y: 88 },
  { x: -10, y: 88 },
  { x: WORLD_W + 10, y: 88 },
];
export const NPC_SPEED = 40;

/** a customer standing with their feet at (x, y): the farmer talks to them from their left */
export function npcObject(slot: number, x: number, y: number): WorldObject {
  return { kind: "npc", i: slot, rect: { x: x - 7, y: y - 24, w: 14, h: 26 }, spot: { x: x - 14, y } };
}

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

/** a box round a list of boxes */
const union = (rs: Rect[]): Rect => {
  const x = Math.min(...rs.map((r) => r.x));
  const y = Math.min(...rs.map((r) => r.y));
  return { x, y, w: Math.max(...rs.map((r) => r.x + r.w)) - x, h: Math.max(...rs.map((r) => r.y + r.h)) - y };
};

/** the land for sale next to the field (the next row of plots), if any is left */
export function landForSale(f: FarmState): Rect | null {
  if (nextPlotPrice(f) === null) return null;
  return union(Array.from({ length: PLOT_ROW }, (_, k) => plotRect(f.plots.length + k)));
}
/** the pens that can be built next, if any are left */
export function pensForSale(f: FarmState): Rect | null {
  if (nextPenPrice(f) === null) return null;
  return union(Array.from({ length: PEN_PAIR }, (_, k) => penRect(f.pens.length + k)));
}

/** Everything the farmer can use, for the farm as it stands. */
export function worldObjects(f: FarmState): WorldObject[] {
  const land = landForSale(f);
  const pens = pensForSale(f);
  return [
    { kind: "lake", i: 0, rect: { x: JETTY.x - 2, y: JETTY.y + 10, w: JETTY.w + 4, h: JETTY.h - 8 }, spot: FISH_SPOT },
    { kind: "home", i: 0, rect: HOME, spot: front(HOME) },
    { kind: "gate", i: 0, rect: { x: GATE.x - 11, y: GATE.y - 22, w: 22, h: 23 }, spot: { x: GATE.x - 12, y: 92 } },
    { kind: "board", i: 0, rect: BOARD, spot: front(BOARD) },
    { kind: "barn", i: 0, rect: BARN, spot: front(BARN) },
    { kind: "shop", i: 0, rect: SHOP, spot: front(SHOP) },
    ...f.plots.map((_, i) => ({ kind: "plot" as const, i, rect: plotRect(i), spot: center(plotRect(i)) })),
    ...f.pens.map((_, i) => ({ kind: "pen" as const, i, rect: penRect(i), spot: { x: center(penRect(i)).x, y: penRect(i).y + penRect(i).h - 6 } })),
    ...(land ? [{ kind: "land" as const, i: 0, rect: land, spot: center(land) }] : []),
    ...(pens ? [{ kind: "pens" as const, i: 0, rect: pens, spot: { x: center(pens).x, y: pens.y + pens.h - 6 } }] : []),
  ];
}

/* ---- inside the barn: a room with the barn's goods on shelves, and a door back out */

export const ROOM = { w: 208, h: 144 };
/**
 * every good has its own place, in the order of ITEMS: six on two shelves on the back wall (one each side of
 * the window, between the posts), six in two crates on the floor, with an aisle between them up from the door
 */
export const SHELF_ITEMS = Object.keys(ITEMS);
/** the shelves on the wall and the crates on the floor, as drawn (their top left, in the room) */
export const WALL_SHELVES = [{ x: 16, y: 31 }, { x: 146, y: 31 }];
export const CRATES = [{ x: 42, y: 70 }, { x: 112, y: 70 }];
export const ROOM_DOOR: Rect = { x: 86, y: ROOM.h - 10, w: 36, h: 10 };
/** where the farmer stands on coming in */
export const ROOM_START = { x: ROOM_DOOR.x + ROOM_DOOR.w / 2, y: ROOM.h - 14 };
/** the floor starts at the foot of the back wall */
const FLOOR_Y = 60;

/** a good's place, for reaching and tapping it: over its slot on the shelf or in the crate */
export function shelfRect(i: number): Rect {
  if (i < 6) {
    const s = WALL_SHELVES[Math.floor(i / 3)];
    // down to the floor below it, so standing there reaches it
    return { x: s.x + 1 + (i % 3) * 15, y: s.y - 13, w: 14, h: FLOOR_Y + 6 - (s.y - 13) };
  }
  const c = CRATES[Math.floor((i - 6) / 3)];
  return { x: c.x + ((i - 6) % 3) * 18, y: c.y - 6, w: 18, h: 30 };
}
/** a crate's good is reached from in front of the crate only: its front edge */
const reachOf = (i: number, r: Rect): Rect => (i < 6 ? r : { ...r, y: r.y + r.h - 6, h: 6 });

export function roomObjects(): WorldObject[] {
  return [
    ...SHELF_ITEMS.map((_, i) => {
      const r = shelfRect(i);
      // shown as chosen: the good on its shelf and its tag; in a crate, the good, the crate's front and the tag
      const focus = i < 6 ? { x: r.x, y: r.y, w: r.w, h: 32 } : { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: 25 };
      return { kind: "shelf" as const, i, rect: reachOf(i, r), hit: r, focus, spot: { x: r.x + r.w / 2, y: i < 6 ? FLOOR_Y + 6 : 100 } };
    }),
    { kind: "door", i: 0, rect: ROOM_DOOR, spot: { x: ROOM_DOOR.x + ROOM_DOOR.w / 2, y: ROOM.h - 1 } },
  ];
}

/** the back wall and the side walls, the crates, the hay and barrel in the corners, and the doorway's sides */
export function roomWalls(): Rect[] {
  return [
    { x: 0, y: 0, w: ROOM.w, h: FLOOR_Y },
    { x: 0, y: 0, w: 10, h: ROOM.h },
    { x: ROOM.w - 10, y: 0, w: 10, h: ROOM.h },
    // from behind, a crate's back edge: too far to reach over it
    ...CRATES.map((c) => ({ x: c.x, y: c.y + 10, w: 54, h: 13 })),
    { x: 0, y: 82, w: 42, h: 42 },
    { x: 170, y: 104, w: 38, h: 34 },
    { x: 188, y: 88, w: 12, h: 12 },
    { x: 74, y: 101, w: 10, h: ROOM.h - 101 },
    { x: 124, y: 101, w: 10, h: ROOM.h - 101 },
  ];
}

/** stepping onto the door mat walks out */
export const atRoomDoor = (x: number, y: number) => y >= ROOM.h - 3 && x >= ROOM_DOOR.x && x <= ROOM_DOOR.x + ROOM_DOOR.w;

/** where the farmer comes out of the barn: in front of its door */
export const BARN_DOOR_OUT = front(BARN);

/** What the farmer cannot walk through: the lower part of each building (the roof can overlap them). */
export function solids(): Rect[] {
  const base = (r: Rect, roof: number): Rect => ({ x: r.x + 2, y: r.y + roof, w: r.w - 4, h: r.h - roof });
  return [
    base(HOME, 26),
    base(BARN, 28),
    base(SHOP, 22),
    { x: BOARD.x + 4, y: BOARD.y + 22, w: BOARD.w - 8, h: 10 },
    // the lake round the jetty: the farmer can walk out on the jetty, not into the water
    { x: LAKE.x, y: LAKE.y + 2, w: JETTY.x - LAKE.x, h: LAKE.h },
    { x: JETTY.x + JETTY.w, y: LAKE.y + 2, w: LAKE.x + LAKE.w - JETTY.x - JETTY.w, h: LAKE.h },
    { x: JETTY.x, y: JETTY.y + JETTY.h, w: JETTY.w, h: LAKE.y + LAKE.h - JETTY.y - JETTY.h },
    ...SCENERY.map(sceneryBase),
  ];
}

const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const feetAt = (x: number, y: number): Rect => ({ x: x - FEET.w / 2, y: y - FEET.h, w: FEET.w, h: FEET.h });

/**
 * Moves the farmer's feet (x, y) by (dx, dy), one axis at a time so they slide along walls, and keeps them
 * on the map.
 */
export function moveFeet(
  x: number,
  y: number,
  dx: number,
  dy: number,
  walls: Rect[] = solids(),
  size: { w: number; h: number } = { w: WORLD_W, h: WORLD_H },
): { x: number; y: number } {
  const clampX = (v: number) => Math.min(size.w - FEET.w / 2, Math.max(FEET.w / 2, v));
  const clampY = (v: number) => Math.min(size.h - 1, Math.max(FEET.h + 14, v));
  let nx = clampX(x + dx);
  if (walls.some((w) => overlaps(feetAt(nx, y), w))) nx = x;
  let ny = clampY(y + dy);
  if (walls.some((w) => overlaps(feetAt(nx, ny), w))) ny = y;
  return { x: nx, y: ny };
}

const CELL = 4;
const MIN_Y = FEET.h + 14;
const standable = (x: number, y: number, walls: Rect[], size: { w: number; h: number }) =>
  x >= FEET.w / 2 && x <= size.w - FEET.w / 2 && y >= MIN_Y && y <= size.h - 1 && !walls.some((w) => overlaps(feetAt(x, y), w));
/** whether the feet can slide straight from a to b without touching a wall */
function clearLine(a: { x: number; y: number }, b: { x: number; y: number }, walls: Rect[], size: { w: number; h: number }) {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2);
  for (let k = 1; k <= steps; k++) if (!standable(a.x + ((b.x - a.x) * k) / steps, a.y + ((b.y - a.y) * k) / steps, walls, size)) return false;
  return true;
}

/**
 * A way round the walls from one spot to another, as the corners to walk to (the last is the goal itself), for a
 * tap's walk: A* on a 4 px grid, then straightened so the farmer walks in lines, not steps. When the goal cannot be
 * stood on, the way leads to the closest spot that can; null when there is no way at all.
 */
export function findPath(
  from: { x: number; y: number },
  to: { x: number; y: number },
  walls: Rect[] = solids(),
  size: { w: number; h: number } = { w: WORLD_W, h: WORLD_H },
): { x: number; y: number }[] | null {
  if (clearLine(from, to, walls, size) && standable(to.x, to.y, walls, size)) return [to];
  const cols = Math.floor(size.w / CELL);
  const rows = Math.floor(size.h / CELL);
  const at = (c: number, r: number) => ({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });
  const cellOf = (p: { x: number; y: number }) => [Math.min(cols - 1, Math.max(0, Math.floor(p.x / CELL))), Math.min(rows - 1, Math.max(0, Math.floor(p.y / CELL)))];
  const open = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) open[r * cols + c] = standable(at(c, r).x, at(c, r).y, walls, size) ? 1 : 0;
  // the goal: its own cell when open, else the open cell nearest to it
  let [gc, gr] = cellOf(to);
  if (!open[gr * cols + gc]) {
    let best = Infinity;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (!open[r * cols + c]) continue;
        const d = Math.hypot(at(c, r).x - to.x, at(c, r).y - to.y);
        if (d < best) [best, gc, gr] = [d, c, r];
      }
    if (best === Infinity) return null;
  }
  const [sc, sr] = cellOf(from);
  const start = sr * cols + sc;
  const goal = gr * cols + gc;
  const g = new Float64Array(cols * rows).fill(Infinity);
  const prev = new Int32Array(cols * rows).fill(-1);
  const done = new Uint8Array(cols * rows);
  const h = (i: number) => Math.hypot((i % cols) - gc, Math.floor(i / cols) - gr);
  g[start] = 0;
  const heap: [number, number][] = [[h(start), start]];
  while (heap.length) {
    // a small grid, so a sorted array is quick enough
    heap.sort((a, b) => a[0] - b[0]);
    const [, i] = heap.shift()!;
    if (done[i]) continue;
    done[i] = 1;
    if (i === goal) break;
    const c = i % cols;
    const r = Math.floor(i / cols);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const j = nr * cols + nc;
      if (!open[j] || done[j]) continue;
      // no cutting a wall's corner on a diagonal
      if (dc && dr && (!open[r * cols + nc] || !open[nr * cols + c])) continue;
      const cost = g[i] + (dc && dr ? Math.SQRT2 : 1);
      if (cost < g[j]) {
        g[j] = cost;
        prev[j] = i;
        heap.push([cost + h(j), j]);
      }
    }
  }
  if (goal !== start && prev[goal] < 0) return null;
  const cells: { x: number; y: number }[] = [];
  for (let i = goal; i !== start && i >= 0; i = prev[i]) cells.unshift(at(i % cols, Math.floor(i / cols)));
  const end = open[Math.floor(to.y / CELL) * cols + Math.floor(to.x / CELL)] && standable(to.x, to.y, walls, size) ? to : cells[cells.length - 1] ?? from;
  if (cells.length) cells[cells.length - 1] = end;
  else cells.push(end);
  // straighten: from each corner, go to the farthest point still in a clear line
  const way: { x: number; y: number }[] = [];
  let here = from;
  let k = 0;
  while (k < cells.length) {
    let far = k;
    for (let j = cells.length - 1; j > k; j--)
      if (clearLine(here, cells[j], walls, size)) {
        far = j;
        break;
      }
    way.push(cells[far]);
    here = cells[far];
    k = far + 1;
  }
  return way;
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
    const r = objects[k].hit ?? objects[k].rect;
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return objects[k];
  }
  return null;
}
