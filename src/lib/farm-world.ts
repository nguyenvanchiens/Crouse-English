/**
 * The farm as a 2D map: where everything stands, what the farmer bumps into, and what is close enough to use.
 * World units are pixels of the pixel art (drawn 2× or more); pure functions, so they can be tested.
 */
import { HOUSES, ITEMS, ORCHARD_COLS, PEN_PAIR, PLOT_ROW, POND_PAIR, SIGNS, TREE_COUNT, VILLAGERS } from "@/content/farm";
import { dueWeeds } from "./farm-weeds";
import { dayOf, festivalOn, giftsOn, pickSpots } from "./farm-festival";
import { bottleWaiting, huntOn } from "./farm-treasure";
import { clueById } from "@/content/treasure";
import { debrisKind, landPens, nextPenPrice, nextPlotPrice, nextPondPrice, pondCount, type FarmState, type Pen } from "./farm";
import { builtHouses, nextHouse } from "./farm-village";

/**
 * The farm itself (its buildings, field, pens and lake) is FARM_W × FARM_H, set in a wider world at (FX, FY):
 * the road runs on both ways through it, past an orchard to the west, woods to the north and east, and a
 * meadow south of the lake, with the way into the Monster Wood at the road's east end.
 */
export const FARM_W = 512;
export const FARM_H = 400;
export const FX = 288;
export const FY = 176;
export const WORLD_W = FARM_W + FX * 2;
export const WORLD_H = FY + FARM_H + 240;
/** the road through the farm, from one side of the world to the other (its top and bottom edges) */
export const ROAD = { y0: FY + 80, y1: FY + 94 };
/** a box or a point of the farm, from the farm's own coordinates to the world's */
const box = (r: Rect): Rect => ({ ...r, x: r.x + FX, y: r.y + FY });
const at = (x: number, y: number) => ({ x: x + FX, y: y + FY });
/** the farmer's feet: a small box at the bottom of the sprite */
export const FEET = { w: 10, h: 6 };
export const SPEED = 72; // world px a second

export interface Rect { x: number; y: number; w: number; h: number }
export type TargetKind = "plot" | "pen" | "board" | "barn" | "shop" | "home" | "shelf" | "door" | "npc" | "land" | "pens" | "ponds" | "lake" | "gate" | "house" | "villager" | "tree" | "track" | "casino" | "game" | "debris" | "petshop" | "pet" | "office" | "weed" | "mail" | "gift" | "bottle" | "dig" | "forage" | "exit" | "armory";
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

export const PLOT = { x0: FX + 16, y0: FY + 100, size: 32, gap: 8, cols: 6 };
/** pens: two columns of four, then a third column beside them */
export const PEN = { x0: FX + 268, y0: FY + 100, w: 52, h: 34, gap: 6, cols: 2, rows: 4 };
/** the field and the pens as big as they can grow, with the fish ponds below the pens (in farm coordinates) */
export const FIELD_MAX = { x: 10, y: 94, w: 244, h: 204 };
export const PENS_MAX = { x: 262, y: 94, w: 178, h: 246 };
/** fish ponds below the pens, the same size: three columns of two, dug a column (a pair) at a time */
export const POND = { x0: FX + 268, y0: FY + 262, w: 52, h: 34, gap: 6, rows: 2 };

export const HOME: Rect = box({ x: 12, y: 8, w: 66, h: 62 });
export const BOARD: Rect = box({ x: 100, y: 34, w: 34, h: 34 });
/** the mailbox, by the road on the farmhouse's west side, out of the garden's ground and the customers' way: what is reached (it stands on its bottom) */
export const MAILBOX: Rect = box({ x: -17, y: 50, w: 12, h: 20 });
export const BARN: Rect = box({ x: 150, y: 6, w: 66, h: 64 });
export const SHOP: Rect = box({ x: 234, y: 18, w: 62, h: 52 });

/** decorations stand in fixed places, out of the way of plots, pens and doors */
export const DECOR_SPOTS: Record<string, { x: number; y: number }> = {
  tree: at(314, 10),
  flowers: at(352, 54),
  scarecrow: at(226, 304),
  dog: at(84, 74),
  windmill: at(340, 4),
  pond: at(40, 306),
  house: at(302, 50),
  rainbow: at(0, 0),
};

export const START = at(120, 88);

/* ---- the land round the farm: a lake with a jetty to fish from, and trees, bushes and rocks */

/** the lake, below the pens; the jetty runs into it from the end of the path */
export const LAKE: Rect = box({ x: 196, y: 350, w: 124, h: 46 });
export const JETTY: Rect = box({ x: 246, y: 342, w: 22, h: 28 });
/** the trail south from below the lake to the meadow's edge, on to Sunny Beach */
export const SOUTH_TRAIL = { x: LAKE.x + LAKE.w / 2 - 7, y: LAKE.y + LAKE.h + 6, w: 14 };
/** the signpost to the forest: below the road's west end, clear of the street's houses and their signs */
export const WEST_SIGN = { x: 26, y: ROAD.y1 + 22 };
/** the sign at the east end of the road, where the way into the Monster Wood starts */
export const GATE = { x: WORLD_W - 64, y: ROAD.y1 + 8 };
/** the road ends at the gate; past it a trail runs on into the Monster Wood */
export const ROAD_END = GATE.x + 16;
/** the gate of logs stands with its foot here, over the road's end: the road and the trail run on between its posts */
export const GATE_FOOT = { x: GATE.x + 8, y: GATE.y + 2 };
/** where the farmer stands to use the gate, and comes back out of the wood */
export const GATE_SPOT = { x: GATE.x - 12, y: ROAD.y1 - 2 };
/**
 * The smithy: the farm's weapon shop, an open forge east of the farm just below the road to the Monster Wood. Its
 * tent (the shop's door), a weapon rack, an anvil, barrels, a dummy to try a blade on, an armour stand and a potion
 * stall, each standing on its feet (so wide), and its signpost.
 */
export const SMITHY = { x: FX + FARM_W + 112, y: ROAD.y1 + 72 };
export const SMITHY_PROPS = [
  { kind: "banner", dx: -96, dy: 8, w: 4 },
  { kind: "rack", dx: -58, dy: 8, w: 30 },
  { kind: "tent", dx: 0, dy: 0, w: 50 },
  { kind: "anvil", dx: 44, dy: 8, w: 16 },
  { kind: "barrels", dx: 80, dy: 12, w: 22 },
  { kind: "dummy", dx: -82, dy: 48, w: 8 },
  { kind: "armorstand", dx: 44, dy: 46, w: 8 },
  { kind: "potionstall", dx: 84, dy: 50, w: 26 },
] as const;
export const SMITHY_SIGN = { x: SMITHY.x - 40, y: SMITHY.y + 48 };
const SMITHY_GROUND: Rect = { x: SMITHY.x - 122, y: ROAD.y1 + 2, w: 244, h: 140 };
/** where the farmer stands to fish: the end of the jetty */
/** the race track's house, by the road between the farm and the gate to the Monster Wood (a lot for sale until built) */
export const TRACK: Rect = { x: FX + FARM_W + 36, y: ROAD.y0 - 64, w: 80, h: 60 };
/** where the farmer stands to go in, and comes back out */
export const TRACK_SPOT = { x: TRACK.x + TRACK.w / 2, y: TRACK.y + TRACK.h + 8 };
/** the cleared ground round it, where no wild tree grows */
const TRACK_GROUND: Rect = { x: TRACK.x - 26, y: TRACK.y - 70, w: TRACK.w + 52, h: 134 };
/**
 * The casino, by the road between the race track and the gate (a lot for sale until built): one house, its
 * tables inside (more games come as tables, not houses). No wild tree grows round it.
 */
export const CASINO: Rect = { x: TRACK.x + TRACK.w + 20, y: ROAD.y0 - 60, w: 60, h: 56 };
export const CASINO_SPOT = { x: CASINO.x + CASINO.w / 2, y: CASINO.y + CASINO.h + 8 };
const CASINO_GROUND: Rect = { x: CASINO.x - 10, y: CASINO.y - 50, w: CASINO.w + 20, h: 106 };
/** the pet shop, by the road between the stall's end of the farm and the race track; its door on the road */
export const PET_SHOP: Rect = { x: FX + 424, y: ROAD.y0 - 62, w: 64, h: 58 };
export const PET_SHOP_SPOT = { x: PET_SHOP.x + PET_SHOP.w / 2, y: PET_SHOP.y + PET_SHOP.h + 8 };
/**
 * The gardener's shed, in the clearing north of the farm, above the way between the barn and the stall; the logs
 * and stones of the garden are stacked beside it. No wild tree grows round it.
 */
export const GARDEN_LOT: Rect = { x: FX + 198, y: 100, w: 56, h: 52 };
export const WOODPILE: Rect = { x: GARDEN_LOT.x + GARDEN_LOT.w + 6, y: GARDEN_LOT.y + 26, w: 44, h: 24 };
const GARDEN_GROUND: Rect = { x: GARDEN_LOT.x - 30, y: GARDEN_LOT.y - 34, w: GARDEN_LOT.w + 90, h: FY - GARDEN_LOT.y + 34 };
/**
 * The dev office, in the north clearing west of the gardener's shed, above the farmhouse and the barn: work
 * messages in English to answer. No wild tree grows round it.
 */
export const OFFICE: Rect = { x: FX + 112, y: 100, w: 64, h: 56 };
export const OFFICE_SPOT = { x: OFFICE.x + OFFICE.w / 2, y: OFFICE.y + OFFICE.h + 8 };
const OFFICE_GROUND: Rect = { x: OFFICE.x - 26, y: OFFICE.y - 46, w: OFFICE.w + 52, h: FY - OFFICE.y + 46 };

export const FISH_SPOT = { x: JETTY.x + JETTY.w / 2, y: JETTY.y + JETTY.h - 2 };

export type SceneryKind = "tree" | "pine" | "apple" | "bush" | "rock" | "stump" | "hay";
/** the farm's own scenery, in the farm's coordinates */
const FARM_SCENERY: { kind: SceneryKind; x: number; y: number }[] = [
  // the wood on the right, along the edge of the map (the pet shop stands where its first trees were)
  { kind: "tree", x: 472, y: 146 },
  { kind: "pine", x: 498, y: 150 },
  { kind: "tree", x: 470, y: 196 },
  { kind: "pine", x: 500, y: 230 },
  { kind: "tree", x: 474, y: 268 },
  { kind: "bush", x: 456, y: 160 },
  { kind: "rock", x: 488, y: 106 },
  { kind: "pine", x: 496, y: 306 },
  // along the bottom, either side of the lake
  { kind: "tree", x: 22, y: 372 },
  { kind: "pine", x: 52, y: 394 },
  { kind: "tree", x: 98, y: 380 },
  { kind: "pine", x: 140, y: 396 },
  { kind: "tree", x: 158, y: 380 },
  { kind: "bush", x: 74, y: 350 },
  { kind: "bush", x: 122, y: 356 },
  { kind: "stump", x: 186, y: 336 },
  { kind: "rock", x: 186, y: 394 },
  { kind: "tree", x: 368, y: 384 },
  { kind: "pine", x: 392, y: 364 },
  { kind: "tree", x: 440, y: 392 },
  { kind: "pine", x: 470, y: 372 },
  { kind: "bush", x: 344, y: 356 },
  { kind: "rock", x: 334, y: 346 },
  // hay on the lawn below the field
  { kind: "hay", x: 120, y: 318 },
  { kind: "hay", x: 134, y: 323 },
];

/** a cheap repeatable noise in 0..1, so the wild land is the same every visit */
const noise = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const inBox = (x: number, y: number, r: Rect) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

/** the orchard west of the farm, south of the road: apple trees in rows */
export const ORCHARD: Rect = { x: 30, y: FY + 140, w: 236, h: 196 };
/** the lane from the road down the middle of the orchard */
export const ORCHARD_LANE = { x: ORCHARD.x + 130, w: 12 };
/** the orchard's trees, by index (row by row from the road, each row one fruit): the foot of each trunk */
export const ORCHARD_TREES = Array.from({ length: TREE_COUNT }, (_, i) => ({
  x: ORCHARD.x + 22 + (i % ORCHARD_COLS) * 46,
  y: ORCHARD.y + 40 + Math.floor(i / ORCHARD_COLS) * 46,
}));
/** a tree of the orchard: reached at its trunk, tapped anywhere on it, picked standing just below it */
export function treeObject(i: number): WorldObject {
  const t = ORCHARD_TREES[i];
  return { kind: "tree", i, rect: { x: t.x - 9, y: t.y - 16, w: 18, h: 18 }, hit: { x: t.x - 18, y: t.y - 42, w: 36, h: 44 }, focus: { x: t.x - 18, y: t.y - 42, w: 36, h: 44 }, spot: { x: t.x, y: t.y + 8 } };
}
/**
 * The village: house lots in a row by the road west of the farm (farm work) and two below the orchard, either side
 * of its lane (fruit picking), each row built one after another; each house's villager comes out of its door to
 * work and goes back to it when there is nothing to do. In the order of HOUSES.
 */
const ORCHARD_LOT_Y = ORCHARD.y + ORCHARD.h + 14;
export const HOUSE_LOTS: Rect[] = HOUSES.map((h, i) =>
  h.row === "garden"
    ? GARDEN_LOT
    : h.row === "street"
    ? { x: [194, 116, 38][i], y: ROAD.y0 - 60, w: 56, h: 52 }
    : { x: [ORCHARD_LANE.x - 62, ORCHARD_LANE.x + ORCHARD_LANE.w + 6][i - 3], y: ORCHARD_LOT_Y, w: 56, h: 52 },
);
/** the path below the orchard houses, along their doors, that the orchard's lane runs down to */
export const GROVE_PATH: Rect = { x: ORCHARD_LANE.x - 70, y: ORCHARD_LOT_Y + 56, w: ORCHARD_LANE.w + 140, h: 10 };
/** the cleared ground round the orchard houses */
const GROVE: Rect = { x: GROVE_PATH.x - 14, y: ORCHARD.y + ORCHARD.h, w: GROVE_PATH.w + 28, h: GROVE_PATH.y + GROVE_PATH.h + 22 - ORCHARD.y - ORCHARD.h };
/** the cleared ground round the village, where no wild tree grows */
const VILLAGE: Rect = { x: 24, y: ROAD.y0 - 112, w: 252, h: 112 };
/** where a villager stands at home: on the path before their door */
export const houseDoor = (i: number) => ({ x: HOUSE_LOTS[i].x + HOUSE_LOTS[i].w / 2, y: HOUSE_LOTS[i].y + HOUSE_LOTS[i].h + 7 });

/** the clearing in the north wood, and the meadow south of the lake: flowers, and few trees */
export const CLEARING = { x: FX + 230, y: 78, rx: 130, ry: 52 };
export const MEADOW: Rect = { x: FX + 20, y: FY + FARM_H + 20, w: FARM_W - 28, h: 90 };
/** the farm and its lake, where only the farm's own scenery stands */
const FARM_AREA: Rect = { x: FX - 4, y: FY - 2, w: FARM_W + 8, h: FARM_H + 14 };

/**
 * The world's trees and things outside the farm, the same every time: an orchard in rows; woods on a jittered
 * grid, thicker towards the world's edge and in the east by the Monster Wood, thin in the clearing and the
 * meadow; none on the road (nor so close that a crown would hide the farmer on it), none at the gate.
 */
function wildScenery(): { kind: SceneryKind; x: number; y: number }[] {
  const out: { kind: SceneryKind; x: number; y: number }[] = [];
  const step = 30;
  for (let gy = 10; gy < WORLD_H; gy += step)
    for (let gx = 10; gx < WORLD_W; gx += step) {
      const x = Math.round(gx + (noise(gx, gy) - 0.5) * 16);
      const y = Math.round(gy + (noise(gy, gx) - 0.5) * 16);
      if (inBox(x, y, FARM_AREA) || inBox(x, y, VILLAGE) || inBox(x, y, GROVE) || inBox(x, y, TRACK_GROUND) || inBox(x, y, CASINO_GROUND) || inBox(x, y, GARDEN_GROUND) || inBox(x, y, OFFICE_GROUND) || inBox(x, y, SMITHY_GROUND) || inBox(x, y, { x: PET_SHOP.x - 18, y: PET_SHOP.y - 54, w: PET_SHOP.w + 36, h: 60 }) || inBox(x, y, { x: ORCHARD.x - 16, y: ORCHARD.y - 10, w: ORCHARD.w + 32, h: ORCHARD.h + 20 })) continue;
      if (Math.hypot(x - GATE.x, y - GATE.y) < (x < GATE.x + 8 ? 36 : 46)) continue;
      // the trail south to the beach, and its signpost, left clear
      if (y > SOUTH_TRAIL.y - 10 && Math.abs(x - SOUTH_TRAIL.x - SOUTH_TRAIL.w / 2) < 30) continue;
      if (Math.hypot(x - WEST_SIGN.x, y - WEST_SIGN.y) < 30) continue;
      const pastGate = x > ROAD_END;
      const edge = Math.min(x, y, WORLD_W - x, WORLD_H - y);
      const east = x > FX + FARM_W ? (x - FX - FARM_W) / (WORLD_W - FX - FARM_W) : 0;
      const clear = ((x - CLEARING.x) / CLEARING.rx) ** 2 + ((y - CLEARING.y) / CLEARING.ry) ** 2 < 1 || inBox(x, y, MEADOW);
      const p = clear ? 0.05 : pastGate ? 0.95 : 0.22 + (edge < 70 ? 0.6 : 0) + east * 0.45;
      const roll = noise(gx + 3, gy + 7);
      if (roll > p) continue;
      const pick = noise(gx + 11, gy + 5);
      // low things may stand nearer the road than trees, whose crowns reach up over it
      const small = clear ? pick < 0.85 : pick > 0.82;
      const kind: SceneryKind = small
        ? (["bush", "rock", "stump", "bush", "hay"] as const)[Math.floor(noise(gx, gy + 13) * (y > FY + FARM_H ? 4 : 3))]
        : pick < 0.25 + east * 0.5 || y < FY - 40
          ? pick < 0.45 + east * 0.4 ? "pine" : "tree"
          : "tree";
      if (!pastGate && (small ? y > ROAD.y0 - 6 && y < ROAD.y1 + 16 : y > ROAD.y0 - 12 && y < ROAD.y1 + 50)) continue;
      out.push({ kind, x, y });
    }
  return out;
}

/** scenery by the point at the foot of each thing (its trunk or base): the farm's, then the wild land's */
export const SCENERY: { kind: SceneryKind; x: number; y: number }[] = [...FARM_SCENERY.map((k) => ({ ...k, ...at(k.x, k.y) })), ...wildScenery()];

/** what of a piece of scenery the farmer bumps into: a trunk, or the whole of a low thing */
export function sceneryBase(k: { kind: SceneryKind; x: number; y: number }): Rect {
  const w = k.kind === "bush" ? 12 : k.kind === "rock" || k.kind === "hay" ? 9 : k.kind === "apple" ? 7 : 6;
  return { x: k.x - w / 2, y: k.y - 4, w, h: 4 };
}

/* ---- customers: one for each order, waiting on the path between the buildings */

/** where the customer of each order slot waits, and where they walk in from (the road's west end: east is the Monster Wood) */
export const NPC_SPOTS = [at(92, 90), at(158, 90), at(228, 90)];
export const NPC_ENTRY = [
  { x: -10, y: FY + 85 },
  { x: -10, y: FY + 88 },
  { x: -10, y: FY + 91 },
];
/** customers come a long way down the road: a brisk walk */
export const NPC_SPEED = 60;

/** the pet walking with the farmer, standing at (x, y): played with by a tap, or by the action key when nothing else is near */
export function petObject(x: number, y: number): WorldObject {
  return { kind: "pet", i: 0, rect: { x: x - 4, y: y - 3, w: 8, h: 3 }, hit: { x: x - 9, y: y - 14, w: 18, h: 16 }, focus: { x: x - 8, y: y - 13, w: 16, h: 14 }, spot: { x, y } };
}
/** a villager standing with their feet at (x, y) */
export function villagerObject(i: number, x: number, y: number): WorldObject {
  return { kind: "villager", i, rect: { x: x - 7, y: y - 24, w: 14, h: 26 }, spot: { x: x - 14, y } };
}

/** a customer standing with their feet at (x, y): the farmer talks to them from their left */
export function npcObject(slot: number, x: number, y: number): WorldObject {
  return { kind: "npc", i: slot, rect: { x: x - 7, y: y - 24, w: 14, h: 26 }, spot: { x: x - 14, y } };
}

export function plotRect(i: number): Rect {
  const c = i % PLOT.cols;
  const r = Math.floor(i / PLOT.cols);
  return { x: PLOT.x0 + c * (PLOT.size + PLOT.gap), y: PLOT.y0 + r * (PLOT.size + PLOT.gap), w: PLOT.size, h: PLOT.size };
}

/** a fish pond's place, by how many ponds come before it */
export function pondRect(k: number): Rect {
  const c = Math.floor(k / POND.rows);
  const r = k % POND.rows;
  return { x: POND.x0 + c * (POND.w + POND.gap), y: POND.y0 + r * (POND.h + POND.gap), w: POND.w, h: POND.h };
}

/** a pen's place on the map, or a fish pond's: by how many of its own kind come before it */
export function penRect(pens: readonly Pen[], i: number): Rect {
  const water = !!pens[i]?.water;
  let k = 0;
  for (let j = 0; j < i; j++) if (!!pens[j].water === water) k++;
  return water ? pondRect(k) : landPenRect(k);
}

/** a pen on land's place, by how many pens come before it */
export function landPenRect(i: number): Rect {
  // the first eight two by two, row by row; the rest down a third column
  const first = PEN.cols * PEN.rows;
  const c = i < first ? i % PEN.cols : PEN.cols + Math.floor((i - first) / PEN.rows);
  const r = i < first ? Math.floor(i / PEN.cols) : (i - first) % PEN.rows;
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
  return union(Array.from({ length: PEN_PAIR }, (_, k) => landPenRect(landPens(f) + k)));
}
/** the fish ponds that can be dug next, if any are left */
export function pondsForSale(f: FarmState): Rect | null {
  if (nextPondPrice(f) === null) return null;
  return union(Array.from({ length: POND_PAIR }, (_, k) => pondRect(pondCount(f) + k)));
}

/** Everything the farmer can use, for the farm as it stands. */
export function worldObjects(f: FarmState, now = 0): WorldObject[] {
  const land = landForSale(f);
  const pens = pensForSale(f);
  const ponds = pondsForSale(f);
  return [
    { kind: "lake", i: 0, rect: { x: JETTY.x - 2, y: JETTY.y + 10, w: JETTY.w + 4, h: JETTY.h - 8 }, spot: FISH_SPOT },
    { kind: "home", i: 0, rect: HOME, spot: front(HOME) },
    { kind: "gate", i: 0, rect: { x: GATE.x - 11, y: GATE.y - 22, w: 22, h: 23 }, hit: { x: GATE_FOOT.x - 32, y: GATE_FOOT.y - 56, w: 64, h: 56 }, focus: { x: GATE_FOOT.x - 32, y: GATE_FOOT.y - 56, w: 64, h: 56 }, spot: GATE_SPOT },
    { kind: "board", i: 0, rect: BOARD, spot: front(BOARD) },
    { kind: "mail", i: 0, rect: MAILBOX, spot: front(MAILBOX) },
    { kind: "barn", i: 0, rect: BARN, spot: front(BARN) },
    { kind: "shop", i: 0, rect: SHOP, spot: front(SHOP) },
    { kind: "track", i: 0, rect: TRACK, spot: TRACK_SPOT },
    { kind: "casino", i: 0, rect: CASINO, spot: CASINO_SPOT },
    { kind: "petshop", i: 0, rect: PET_SHOP, spot: PET_SHOP_SPOT },
    { kind: "office", i: 0, rect: OFFICE, spot: OFFICE_SPOT },
    // the smithy's tent: the weapon shop (1: the farm's own; a hunters' camp out in a land is 0)
    { kind: "armory", i: 1, rect: { x: SMITHY.x - 27, y: SMITHY.y - 18, w: 54, h: 18 }, hit: { x: SMITHY.x - 30, y: SMITHY.y - 54, w: 60, h: 58 }, focus: { x: SMITHY.x - 30, y: SMITHY.y - 54, w: 60, h: 56 }, spot: { x: SMITHY.x, y: SMITHY.y + 10 } },
    // the smithy's anvil: weapons struck up a level there
    { kind: "armory", i: 2, rect: { x: SMITHY.x + 34, y: SMITHY.y - 2, w: 20, h: 10 }, hit: { x: SMITHY.x + 28, y: SMITHY.y - 20, w: 32, h: 30 }, focus: { x: SMITHY.x + 30, y: SMITHY.y - 18, w: 28, h: 28 }, spot: { x: SMITHY.x + 44, y: SMITHY.y + 22 } },
    ...f.plots.map((_, i) => ({ kind: "plot" as const, i, rect: plotRect(i), spot: center(plotRect(i)) })),
    ...f.pens.map((_, i) => {
      const r = penRect(f.pens, i);
      return { kind: "pen" as const, i, rect: r, spot: { x: center(r).x, y: r.y + r.h - 6 } };
    }),
    ...(land ? [{ kind: "land" as const, i: 0, rect: land, spot: center(land) }] : []),
    ...(pens ? [{ kind: "pens" as const, i: 0, rect: pens, spot: { x: center(pens).x, y: pens.y + pens.h - 6 } }] : []),
    ...(ponds ? [{ kind: "ponds" as const, i: 0, rect: ponds, spot: { x: center(ponds).x, y: ponds.y + ponds.h - 6 } }] : []),
    // the houses built, and the next lot for sale in each row
    ...houseLots(f).map((i) => ({ kind: "house" as const, i, rect: HOUSE_LOTS[i], spot: houseDoor(i) })),
    ...ORCHARD_TREES.map((_, i) => treeObject(i)),
    ...liveDebris(f).map((d) => debrisObject(d.spot, debrisKind(d, now) === "tree")),
    ...weedSpots(f, now).map((w) => weedObject(w.spot)),
    ...giftSpots(f, now).map((g) => giftObject(g.k, g.spot)),
    ...treasureObjects(f, now),
  ];
}

/** the house lots there is something on: the houses built, and the next lot for sale in each row */
export function houseLots(f: FarmState): number[] {
  const next = [nextHouse(f, "street"), nextHouse(f, "orchard"), nextHouse(f, "garden")].flatMap((h) => (h ? [h.i] : []));
  return [...builtHouses(f), ...next].sort((a, b) => a - b);
}

/* ---- the signposts: one in front of each building, at a front corner (clear of the door), saying what it is */

export interface Signpost { x: number; y: number; title: string; sub?: string }
/** where each one stands (the foot between its two posts): the buildings, then the house lots by index */
const SIGN_AT = {
  home: { x: HOME.x + 9, y: HOME.y + HOME.h + 7 },
  barn: { x: BARN.x + BARN.w - 7, y: BARN.y + BARN.h + 7 },
  shop: { x: SHOP.x + SHOP.w - 4, y: SHOP.y + SHOP.h + 7 },
  track: { x: TRACK.x + 10, y: TRACK.y + TRACK.h + 2 },
  casino: { x: CASINO.x + CASINO.w - 6, y: CASINO.y + CASINO.h + 3 },
  petshop: { x: PET_SHOP.x + PET_SHOP.w - 6, y: PET_SHOP.y + PET_SHOP.h + 2 },
  office: { x: OFFICE.x + 6, y: OFFICE.y + OFFICE.h + 4 },
  lots: HOUSE_LOTS.map((r) => ({ x: r.x + 8, y: r.y + r.h + 4 })),
};
/** the signposts of the farm as it stands: the buildings', the race track's once built, and each house's built */
export function signposts(f: FarmState): Signpost[] {
  return [
    { ...SIGN_AT.home, title: SIGNS.home },
    { ...SIGN_AT.barn, title: SIGNS.barn },
    { ...SIGN_AT.shop, title: SIGNS.shop },
    { ...SIGN_AT.petshop, title: SIGNS.petshop },
    { ...SIGN_AT.office, title: SIGNS.office },
    ...(f.track ? [{ ...SIGN_AT.track, title: SIGNS.track }] : []),
    ...(f.casino ? [{ ...SIGN_AT.casino, title: SIGNS.casino }] : []),
    ...builtHouses(f).map((i) => ({ ...SIGN_AT.lots[i], title: SIGNS[HOUSES[i].row], sub: `${VILLAGERS[i].name}'s house` })),
  ];
}
/** the ground a signpost takes, at most (the longest name's board) */
const signGround = (p: { x: number; y: number }): Rect => ({ x: p.x - 22, y: p.y - 18, w: 44, h: 20 });

/* ---- the garden: the places on the grass where weeds, branches, rocks and saplings can come up */

const grow = (r: Rect, m: number): Rect => ({ x: r.x - m, y: r.y - m, w: r.w + m * 2, h: r.h + m * 2 });
const meet = (a: Rect, b: Rect) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** what a thing in the garden covers, standing on (x, y) */
const debrisFoot = (x: number, y: number): Rect => ({ x: x - 9, y: y - 12, w: 18, h: 14 });
/**
 * Every spot where something can come up, the same each visit: on a loose grid over the farm's lawns, the village,
 * the orchard (between its rows) and round the orchard houses; never on a path, a building, a lot, the lake, a
 * decoration's place, nor under a tree's crown. The field and the pens may grow over the land not bought yet: a
 * spot under a plot or a pen is only free while there is none (debrisSpotFree).
 */
export const DEBRIS_SPOTS: { x: number; y: number }[] = (() => {
  const blocked: Rect[] = [
    ...[HOME, BARN, SHOP, BOARD].flatMap((r) => [grow(r, 4), { x: r.x + r.w / 2 - 14, y: r.y + r.h, w: 28, h: ROAD.y0 - r.y - r.h }]),
    { x: 0, y: ROAD.y0 - 8, w: WORLD_W, h: ROAD.y1 - ROAD.y0 + 14 },
    { x: FX + 246, y: ROAD.y0, w: 22, h: JETTY.y + 6 - ROAD.y0 },
    { x: ORCHARD_LANE.x - 6, y: ROAD.y1, w: ORCHARD_LANE.w + 12, h: GROVE_PATH.y - ROAD.y1 },
    grow(GROVE_PATH, 6),
    grow(LAKE, 8),
    grow(JETTY, 6),
    box({ x: 292, y: -20, w: 130, h: 104 }),
    box({ x: 72, y: 60, w: 36, h: 30 }),
    box({ x: 218, y: 292, w: 36, h: 42 }),
    box({ x: 32, y: 298, w: 56, h: 42 }),
    ...SCENERY.map((k) => (k.kind === "tree" || k.kind === "pine" ? { x: k.x - 17, y: k.y - 46, w: 34, h: 52 } : { x: k.x - 11, y: k.y - 14, w: 22, h: 20 })),
    ...ORCHARD_TREES.map((t) => ({ x: t.x - 19, y: t.y - 46, w: 38, h: 54 })),
    ...HOUSE_LOTS.map((r) => ({ x: r.x - 4, y: r.y - 4, w: r.w + 8, h: r.h + 22 })),
    grow(WOODPILE, 4),
    ...[SIGN_AT.home, SIGN_AT.barn, SIGN_AT.shop, SIGN_AT.track, SIGN_AT.petshop, SIGN_AT.office, ...SIGN_AT.lots].map(signGround),
    { x: OFFICE.x - 6, y: OFFICE.y - 30, w: OFFICE.w + 12, h: OFFICE.h + 46 },
    { x: PET_SHOP.x - 6, y: PET_SHOP.y - 30, w: PET_SHOP.w + 12, h: PET_SHOP.h + 46 },
    ...NPC_SPOTS.map((p) => ({ x: p.x - 12, y: p.y - 24, w: 24, h: 30 })),
  ];
  const zones: Rect[] = [
    { x: FX + 6, y: FY + 6, w: 446, h: FARM_H - 6 },
    VILLAGE,
    { x: ORCHARD.x, y: ORCHARD.y, w: ORCHARD.w, h: ORCHARD.h },
    GROVE,
  ];
  const out: { x: number; y: number }[] = [];
  const step = 24;
  for (const z of zones)
    for (let gy = z.y + 12; gy < z.y + z.h; gy += step)
      for (let gx = z.x + 10; gx < z.x + z.w - 8; gx += step) {
        const x = Math.round(gx + (noise(gx + 1, gy) - 0.5) * 10);
        const y = Math.round(gy + (noise(gy, gx + 2) - 0.5) * 10);
        const foot = debrisFoot(x, y);
        if (!inBox(x, y, z) || blocked.some((r) => meet(foot, r))) continue;
        if (out.some((p) => Math.abs(p.x - x) < 18 && Math.abs(p.y - y) < 16)) continue;
        out.push({ x, y });
      }
  return out;
})();

/** whether a spot is open ground now: not under a plot or a pen, nor the land or pens for sale next */
export function debrisSpotFree(f: FarmState, spot: number): boolean {
  const p = DEBRIS_SPOTS[spot];
  if (!p) return false;
  const foot = debrisFoot(p.x, p.y);
  const taken = [
    ...f.plots.map((_, i) => plotRect(i)),
    ...f.pens.map((_, i) => penRect(f.pens, i)),
    ...[landForSale(f), pensForSale(f), pondsForSale(f)].filter((r): r is Rect => !!r),
  ];
  return !taken.some((r) => meet(foot, grow(r, 4)));
}
/** what has come up on the garden's open ground (a plot or pen built over a spot leaves it behind) */
export const liveDebris = (f: FarmState) => f.debris.filter((d) => debrisSpotFree(f, d.spot));
/** a thing in the garden: reached from below it, tapped anywhere on it (a tree's whole crown) */
export function debrisObject(spot: number, tree = false): WorldObject {
  const p = DEBRIS_SPOTS[spot];
  const hit = tree ? { x: p.x - 16, y: p.y - 44, w: 32, h: 46 } : { x: p.x - 10, y: p.y - 14, w: 20, h: 16 };
  return { kind: "debris", i: spot, rect: debrisFoot(p.x, p.y), hit, focus: hit, spot: { x: p.x, y: p.y + 7 } };
}

/* ---- the word weeds: a word got wrong, come back on the farm's own lawns to be remembered */

const hashWord = (w: string) => [...w].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
/** the spots in the farm itself (not the village nor the orchard): where a word weed is seen, near the work */
const FARM_SPOTS = DEBRIS_SPOTS.map((p, i) => ({ p, i }))
  .filter(({ p }) => p.x > FX && p.x < FX + FARM_W && p.y > FY && p.y < FY + FARM_H)
  .map(({ i }) => i);

/**
 * Where each weed standing now grows: each word on a spot of its own, the same each visit while nothing grows
 * there, never on the garden's debris, a plot or a pen.
 */
export function weedSpots(f: FarmState, now: number): { word: string; spot: number }[] {
  const taken = new Set(liveDebris(f).map((d) => d.spot));
  const open = FARM_SPOTS.filter((s) => !taken.has(s) && debrisSpotFree(f, s));
  const out: { word: string; spot: number }[] = [];
  for (const word of dueWeeds(f, now)) {
    if (out.length >= open.length) break;
    const start = hashWord(word) % open.length;
    for (let k = 0; k < open.length; k++) {
      const spot = open[(start + k) % open.length];
      if (out.some((o) => o.spot === spot)) continue;
      out.push({ word, spot });
      break;
    }
  }
  return out;
}
/** a word weed: tapped on its leaves, reached from below */
export function weedObject(spot: number): WorldObject {
  const p = DEBRIS_SPOTS[spot];
  const hit = { x: p.x - 12, y: p.y - 26, w: 24, h: 28 };
  return { kind: "weed", i: spot, rect: debrisFoot(p.x, p.y), hit, focus: hit, spot: { x: p.x, y: p.y + 7 } };
}

/* ---- the Winter Festival's gifts: three a day, on open ground about the farm, the village and the orchard */

/** where the day's gifts not yet opened lie: never on the garden's debris, a word weed, a plot or a pen */
export function giftSpots(f: FarmState, now: number): { k: number; spot: number }[] {
  const day = dayOf(now);
  if (!festivalOn(day)) return [];
  const taken = new Set([...liveDebris(f).map((d) => d.spot), ...weedSpots(f, now).map((w) => w.spot)]);
  const open = DEBRIS_SPOTS.map((_, i) => i).filter((s) => !taken.has(s) && debrisSpotFree(f, s));
  const got = giftsOn(f, day).got;
  return pickSpots(day, open)
    .map((spot, k) => ({ k, spot }))
    .filter((g) => !got[g.k]);
}
/** a gift box: tapped on it, reached from below */
export function giftObject(k: number, spot: number): WorldObject {
  const p = DEBRIS_SPOTS[spot];
  const hit = { x: p.x - 11, y: p.y - 20, w: 22, h: 22 };
  return { kind: "gift", i: k, rect: debrisFoot(p.x, p.y), hit, focus: hit, spot: { x: p.x, y: p.y + 7 } };
}

/* ---- the treasure hunt: a bottle on the lake's shore, and the spot its map tells of, to dig */

/**
 * where each clue's treasure lies (content/treasure.ts): on open ground by the thing the clue names, never where
 * a building or a tree stands, nor on the spot where something else is used
 */
export const TREASURE_PLACES: Record<string, { x: number; y: number }> = {
  "barn-behind": { x: BARN.x + BARN.w / 2, y: BARN.y + 16 },
  "home-behind": { x: HOME.x + HOME.w / 2, y: HOME.y + 16 },
  "barn-market": { x: (BARN.x + BARN.w + SHOP.x) / 2, y: SHOP.y + SHOP.h - 4 },
  "home-board": { x: (HOME.x + HOME.w + BOARD.x) / 2, y: BOARD.y + 18 },
  "mailbox-left": { x: MAILBOX.x - 14, y: MAILBOX.y + MAILBOX.h - 2 },
  "lake-west": { x: LAKE.x - 12, y: LAKE.y + LAKE.h / 2 },
  "lane-road": { x: ORCHARD_LANE.x + ORCHARD_LANE.w / 2, y: ROAD.y1 + 4 },
  "petshop-behind": { x: PET_SHOP.x + PET_SHOP.w / 2, y: PET_SHOP.y + 16 },
  "petshop-track": { x: (PET_SHOP.x + PET_SHOP.w + TRACK.x) / 2, y: TRACK.y + TRACK.h - 4 },
  "office-left": { x: OFFICE.x - 14, y: OFFICE.y + OFFICE.h - 4 },
  "casino-right": { x: CASINO.x + CASINO.w + 14, y: CASINO.y + CASINO.h - 4 },
  "stump-right": { x: FX + 186 + 16, y: FY + 336 },
};
/** the bottle, washed up at the water's edge west of the jetty */
export const BOTTLE = { x: LAKE.x + 22, y: LAKE.y + 1 };
/** whether a place is clear today: nothing of the garden has come up on it */
export const placeClear = (f: FarmState, place: string): boolean => {
  const p = TREASURE_PLACES[place];
  return !!p && !liveDebris(f).some((d) => Math.abs(DEBRIS_SPOTS[d.spot].x - p.x) < 16 && Math.abs(DEBRIS_SPOTS[d.spot].y - p.y) < 14);
};
/** the day's treasure place, while the hunt is on */
export function treasurePlace(f: FarmState, now: number): { x: number; y: number } | null {
  if (!huntOn(f, dayOf(now))) return null;
  return TREASURE_PLACES[clueById(f.treasure!.clue)?.place ?? ""] ?? null;
}
function treasureObjects(f: FarmState, now: number): WorldObject[] {
  const out: WorldObject[] = [];
  if (bottleWaiting(f, dayOf(now))) {
    const hit = { x: BOTTLE.x - 9, y: BOTTLE.y - 10, w: 18, h: 12 };
    out.push({ kind: "bottle", i: 0, rect: { x: BOTTLE.x - 6, y: BOTTLE.y - 6, w: 12, h: 6 }, hit, focus: hit, spot: { x: BOTTLE.x, y: BOTTLE.y - 4 } });
  }
  const p = treasurePlace(f, now);
  // nothing shows where it lies: only the frame round it once the farmer stands on it
  if (p) out.push({ kind: "dig", i: 0, rect: { x: p.x - 6, y: p.y - 4, w: 12, h: 6 }, hit: { x: p.x - 2, y: p.y - 2, w: 4, h: 4 }, spot: p });
  return out;
}

/* ---- inside the barn: a room with the barn's goods on shelves, and a door back out */

export const ROOM = { w: 208, h: 144 };
/**
 * every good has its own place, in the order of ITEMS: six on two shelves on the back wall (one each side of
 * the window, between the posts), six in two crates on the floor, with an aisle between them up from the door,
 * the orchard's fruit in two baskets either side of the door, and the ponds' fish in an ice box in the corner
 */
export const SHELF_ITEMS = Object.keys(ITEMS).filter((id) => !ITEMS[id].yard && !ITEMS[id].dish && !ITEMS[id].wild);
/** the shelves on the wall and the crates on the floor, as drawn (their top left, in the room) */
export const WALL_SHELVES = [{ x: 16, y: 31 }, { x: 146, y: 31 }];
export const CRATES = [{ x: 42, y: 70 }, { x: 112, y: 70 }];
export const BASKETS = [{ x: 44, y: 106 }, { x: 136, y: 106 }];
/** a basket's size, and how many goods each holds */
export const BASKET = { w: 30, h: 16, holds: 2 };
/**
 * the ice box for the fish, in the corner right of the door: its body, three places. The basket and the front wall
 * keep it apart in front, so the farmer comes round behind the crate and takes the fish from behind it.
 */
export const ICEBOX = { x: 168, y: 104, w: 30, h: 24, holds: 3 };
/** the first good kept in the ice box */
export const ICE_FROM = 12 + BASKETS.length * BASKET.holds;
/** a small door in the front wall, in the middle */
export const ROOM_DOOR: Rect = { x: 96, y: ROOM.h - 10, w: 16, h: 10 };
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
  if (i < 12) {
    const c = CRATES[Math.floor((i - 6) / 3)];
    return { x: c.x + ((i - 6) % 3) * 18, y: c.y - 6, w: 18, h: 30 };
  }
  if (i >= ICE_FROM) {
    const slot = ICEBOX.w / ICEBOX.holds;
    return { x: ICEBOX.x + (i - ICE_FROM) * slot, y: ICEBOX.y - 6, w: slot, h: ICEBOX.h + 6 };
  }
  const b = BASKETS[Math.floor((i - 12) / BASKET.holds)];
  const slot = BASKET.w / BASKET.holds;
  return { x: b.x + ((i - 12) % BASKET.holds) * slot, y: b.y - 8, w: slot, h: BASKET.h + 8 };
}
/** a crate's good is reached from in front of the crate only: its front edge; the ice box's from behind */
const reachOf = (i: number, r: Rect): Rect => (i < 6 ? r : i >= ICE_FROM ? { ...r, h: 6 } : { ...r, y: r.y + r.h - 6, h: 6 });

export function roomObjects(): WorldObject[] {
  return [
    ...SHELF_ITEMS.map((_, i) => {
      const r = shelfRect(i);
      // shown as chosen: the good on its shelf and its tag; in a crate, the good, the crate's front and the tag
      const focus = i < 6 ? { x: r.x, y: r.y, w: r.w, h: 32 } : i < 12 ? { x: r.x + 1, y: r.y + 1, w: r.w - 2, h: 25 } : { x: r.x, y: r.y, w: r.w, h: r.h + 2 };
      return { kind: "shelf" as const, i, rect: reachOf(i, r), hit: r, focus, spot: { x: r.x + r.w / 2, y: i < 6 ? FLOOR_Y + 6 : i < 12 ? 100 : i >= ICE_FROM ? ICEBOX.y - 1 : r.y + r.h + 7 } };
    }),
    { kind: "door", i: 0, rect: ROOM_DOOR, spot: { x: ROOM_DOOR.x + ROOM_DOOR.w / 2, y: ROOM.h - 1 } },
  ];
}

/** the back wall and the side walls, the crates, the hay and barrel in the corners, and the front wall either side of the door */
export function roomWalls(): Rect[] {
  return [
    { x: 0, y: 0, w: ROOM.w, h: FLOOR_Y },
    { x: 0, y: 0, w: 10, h: ROOM.h },
    { x: ROOM.w - 10, y: 0, w: 10, h: ROOM.h },
    // from behind, a crate's back edge: too far to reach over it
    ...CRATES.map((c) => ({ x: c.x, y: c.y + 10, w: 54, h: 13 })),
    ...BASKETS.map((b) => ({ x: b.x + 1, y: b.y + 4, w: BASKET.w - 2, h: BASKET.h - 6 })),
    { x: 0, y: 82, w: 42, h: 42 },
    { x: ICEBOX.x, y: ICEBOX.y, w: ROOM.w - ICEBOX.x, h: ICEBOX.h },
    { x: 0, y: ROOM.h - 5, w: ROOM_DOOR.x, h: 5 },
    { x: ROOM_DOOR.x + ROOM_DOOR.w, y: ROOM.h - 5, w: ROOM.w - ROOM_DOOR.x - ROOM_DOOR.w, h: 5 },
  ];
}

/* ---- inside the casino: a room with its tables drawn in, a small door in the front wall */

/** the room, 320 × 213 map pixels (its picture at two pixels each): roomy, the camera following the farmer round it */
export const CASINO_ROOM = { w: 320, h: 213 };
/** how much of the room the view is fitted to: the rest comes into view as the farmer walks */
export const CASINO_VIEW = { w: 240, h: 160 };
/** the half-moon blackjack table drawn over the room, in the middle of it (its picture is this size) */
export const BLACKJACK_TABLE: Rect = { x: 139, y: 92, w: 42, h: 34.5 };
/** the round table of the three cups, beside it to the right */
export const CUPS_TABLE: Rect = { x: 196, y: 104, w: 36, h: 35.5 };
/** the round sic bo table, on the other side of it, to the left */
export const SICBO_TABLE: Rect = { x: 87, y: 108, w: 38, h: 31.5 };
/** the flight game's arcade cabinet, against the back wall left of the middle, its stool in front */
export const FLIGHT_CABINET: Rect = { x: 104, y: 44, w: 22, h: 41.5 };
/**
 * The tables, in the order of CASINO_GAMES: what of each the farmer bumps into (all of it, chairs too, as drawn:
 * nothing is drawn over the farmer, so the farmer never stands behind one), the table itself, and where the
 * farmer stands to play, on the open carpet beside it.
 */
export const CASINO_TABLES: { rect: Rect; focus: Rect; spot: { x: number; y: number } }[] = [
  { rect: { x: 31, y: 52, w: 61, h: 49 }, focus: { x: 42, y: 58, w: 41, h: 28 }, spot: { x: 61, y: 108 } },
  { rect: { x: 224, y: 52, w: 64, h: 47 }, focus: { x: 237, y: 60, w: 39, h: 28 }, spot: { x: 256, y: 106 } },
  { rect: { x: 30, y: 149, w: 63, h: 50 }, focus: { x: 31, y: 149, w: 58, h: 30 }, spot: { x: 100, y: 174 } },
  { rect: { x: 232, y: 149, w: 59, h: 50 }, focus: { x: 244, y: 155, w: 34, h: 27 }, spot: { x: 222, y: 174 } },
  { rect: { x: 139, y: 92, w: 42, h: 34 }, focus: { x: 143, y: 94, w: 34, h: 17 }, spot: { x: 160, y: 134 } },
  { rect: { x: 196, y: 104, w: 36, h: 35 }, focus: { x: 200, y: 106, w: 28, h: 18 }, spot: { x: 210, y: 146 } },
  { rect: { x: 87, y: 108, w: 38, h: 31 }, focus: { x: 91, y: 110, w: 30, h: 16 }, spot: { x: 110, y: 146 } },
  { rect: { x: 104, y: 54, w: 22, h: 31 }, focus: { x: 106, y: 50, w: 18, h: 18 }, spot: { x: 115, y: 96 } },
];
const CASINO_DOOR: Rect = { x: 151, y: 178, w: 17, h: 22 };
/** where the farmer stands on coming in: just inside the door */
export const CASINO_START = { x: CASINO_DOOR.x + CASINO_DOOR.w / 2, y: 168 };
/** where the farmer comes out: in front of the casino's door */
export const CASINO_DOOR_OUT = CASINO_SPOT;

export function casinoObjects(): WorldObject[] {
  return [
    ...CASINO_TABLES.map((t, i) => ({ kind: "game" as const, i, rect: t.rect, focus: t.focus, spot: t.spot })),
    { kind: "door", i: 0, rect: CASINO_DOOR, spot: { x: CASINO_START.x, y: CASINO_DOOR.y + 4 } },
  ];
}
/** the walls, the potted palms in the corners, the tables, and the front wall either side of the door */
export function casinoWalls(): Rect[] {
  const { w, h } = CASINO_ROOM;
  const front = 199;
  return [
    { x: 0, y: 0, w, h: 54 },
    { x: 0, y: 0, w: 12, h },
    { x: w - 12, y: 0, w: 12, h },
    { x: 0, y: front, w: CASINO_DOOR.x, h: h - front },
    { x: CASINO_DOOR.x + CASINO_DOOR.w, y: front, w: w - CASINO_DOOR.x - CASINO_DOOR.w, h: h - front },
    { x: 13, y: 52, w: 16, h: 15 },
    { x: 293, y: 52, w: 15, h: 15 },
    { x: 13, y: 188, w: 13, h: 11 },
    { x: 294, y: 188, w: 13, h: 11 },
    ...CASINO_TABLES.map((t) => t.rect),
  ];
}
/** walking down into the door goes out */
export const atCasinoDoor = (x: number, y: number) => y >= CASINO_DOOR.y && x >= CASINO_DOOR.x && x <= CASINO_DOOR.x + CASINO_DOOR.w;

/** stepping onto the door mat walks out */
export const atRoomDoor = (x: number, y: number) => y >= ROOM.h - 3 && x >= ROOM_DOOR.x && x <= ROOM_DOOR.x + ROOM_DOOR.w;

/** where the farmer comes out of the barn: in front of its door */
export const BARN_DOOR_OUT = front(BARN);

/** what of a village house the farmer bumps into: its walls (the roof and the step can overlap them) */
export const houseBase = (r: Rect): Rect => ({ x: r.x + 6, y: r.y + 28, w: r.w - 12, h: 20 });

/** What the farmer cannot walk through: the lower part of each building (the roof can overlap them), the trees'
 * trunks, with the village houses built so far (by index into HOUSE_LOTS) and the race track once built. */
const solidLists = new Map<string, Rect[]>();
export function solids(houses: readonly number[] = [], track = false, casino = false): Rect[] {
  // the same list every time for the same farm (so the way-finding grid made for it is kept)
  const built = houses.filter((i) => !!HOUSE_LOTS[i]);
  const key = `${built.join(",")}${track ? ":track" : ""}${casino ? ":casino" : ""}`;
  const known = solidLists.get(key);
  if (known) return known;
  const base = (r: Rect, roof: number): Rect => ({ x: r.x + 2, y: r.y + roof, w: r.w - 4, h: r.h - roof });
  const list = [
    base(HOME, 26),
    base(BARN, 28),
    base(SHOP, 22),
    { x: BOARD.x + 4, y: BOARD.y + 22, w: BOARD.w - 8, h: 10 },
    // the lake round the jetty: the farmer can walk out on the jetty, not into the water
    { x: LAKE.x, y: LAKE.y + 2, w: JETTY.x - LAKE.x, h: LAKE.h },
    { x: JETTY.x + JETTY.w, y: LAKE.y + 2, w: LAKE.x + LAKE.w - JETTY.x - JETTY.w, h: LAKE.h },
    { x: JETTY.x, y: JETTY.y + JETTY.h, w: JETTY.w, h: LAKE.y + LAKE.h - JETTY.y - JETTY.h },
    ...SCENERY.map(sceneryBase),
    ...ORCHARD_TREES.map((t) => sceneryBase({ kind: "apple", ...t })),
    ...built.map((i) => houseBase(HOUSE_LOTS[i])),
    base(PET_SHOP, 28),
    base(OFFICE, 30),
    ...SMITHY_PROPS.map((k) => ({ x: SMITHY.x + k.dx - k.w / 2, y: SMITHY.y + k.dy - 5, w: k.w, h: 5 })),
    ...(track ? [base(TRACK, 30)] : []),
    ...(casino ? [base(CASINO, 30)] : []),
  ];
  solidLists.set(key, list);
  return list;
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

/**
 * where the feet can be put down nearest to (x, y): there if nothing is in the way, else the nearest open spot in rings
 * going out (a flying mount landing over the lake or a roof); there anyway if nothing opens up nearby
 */
export function freeSpot(x: number, y: number, walls: Rect[] = solids(), size: { w: number; h: number } = { w: WORLD_W, h: WORLD_H }): { x: number; y: number } {
  const ok = (px: number, py: number) =>
    px >= FEET.w / 2 && px <= size.w - FEET.w / 2 && py >= FEET.h + 14 && py <= size.h - 1 && !walls.some((w) => overlaps(feetAt(px, py), w));
  if (ok(x, y)) return { x, y };
  for (let r = 4; r <= 240; r += 4) {
    let best: { x: number; y: number } | null = null;
    const n = Math.max(8, Math.round((r * Math.PI * 2) / 4));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const px = Math.round(x + Math.cos(a) * r);
      const py = Math.round(y + Math.sin(a) * r);
      if (ok(px, py) && (!best || Math.hypot(px - x, py - y) < Math.hypot(best.x - x, best.y - y))) best = { x: px, y: py };
    }
    if (best) return best;
  }
  return { x, y };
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

/** which cells of the way-finding grid can be stood on, made once for each list of walls (the farm's is one list) */
const grids = new WeakMap<Rect[], Map<string, Uint8Array>>();
function openGrid(walls: Rect[], size: { w: number; h: number }, cols: number, rows: number): Uint8Array {
  const key = `${size.w}x${size.h}`;
  const mine = grids.get(walls) ?? new Map<string, Uint8Array>();
  grids.set(walls, mine);
  const known = mine.get(key);
  if (known) return known;
  const open = new Uint8Array(cols * rows).fill(1);
  // walls shut the cells whose feet would touch them, wall by wall (quicker than testing every cell against every wall)
  for (let r = 0; r < rows; r++) {
    const y = r * CELL + CELL / 2;
    for (let c = 0; c < cols; c++) {
      const x = c * CELL + CELL / 2;
      if (x < FEET.w / 2 || x > size.w - FEET.w / 2 || y < MIN_Y || y > size.h - 1) open[r * cols + c] = 0;
    }
  }
  for (const w of walls) {
    const c0 = Math.max(0, Math.floor((w.x - FEET.w / 2 - CELL / 2) / CELL));
    const c1 = Math.min(cols - 1, Math.ceil((w.x + w.w + FEET.w / 2 - CELL / 2) / CELL));
    const r0 = Math.max(0, Math.floor((w.y - CELL / 2) / CELL));
    const r1 = Math.min(rows - 1, Math.ceil((w.y + w.h + FEET.h - CELL / 2) / CELL));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) if (open[r * cols + c] && overlaps(feetAt(c * CELL + CELL / 2, r * CELL + CELL / 2), w)) open[r * cols + c] = 0;
  }
  mine.set(key, open);
  return open;
}

const STEP_C = [1, -1, 0, 0, 1, 1, -1, -1];
const STEP_R = [0, 0, 1, -1, 1, -1, 1, -1];

/** a binary heap of cells by their score, smallest first */
class Heap {
  private keys: number[] = [];
  private vals: number[] = [];
  get size() {
    return this.keys.length;
  }
  push(key: number, val: number) {
    const { keys, vals } = this;
    let i = keys.length;
    keys.push(key);
    vals.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p] <= key) break;
      keys[i] = keys[p];
      vals[i] = vals[p];
      i = p;
    }
    keys[i] = key;
    vals[i] = val;
  }
  pop(): number {
    const { keys, vals } = this;
    const top = vals[0];
    const lastK = keys.pop()!;
    const lastV = vals.pop()!;
    const n = keys.length;
    if (n) {
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        if (l >= n) break;
        const r = l + 1;
        const m = r < n && keys[r] < keys[l] ? r : l;
        if (keys[m] >= lastK) break;
        keys[i] = keys[m];
        vals[i] = vals[m];
        i = m;
      }
      keys[i] = lastK;
      vals[i] = lastV;
    }
    return top;
  }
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
  const open = openGrid(walls, size, cols, rows);
  // the goal: its own cell when open, else the open cell nearest to it
  let [gc, gr] = cellOf(to);
  if (!open[gr * cols + gc]) {
    let best = Infinity;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (!open[r * cols + c]) continue;
        const d = (c * CELL + CELL / 2 - to.x) ** 2 + (r * CELL + CELL / 2 - to.y) ** 2;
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
  // octile distance: exact on an open 8-way grid, so few cells are opened
  const h = (i: number) => {
    const dx = Math.abs((i % cols) - gc);
    const dy = Math.abs(((i / cols) | 0) - gr);
    return dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy);
  };
  g[start] = 0;
  const heap = new Heap();
  heap.push(h(start), start);
  while (heap.size) {
    const i = heap.pop();
    if (done[i]) continue;
    done[i] = 1;
    if (i === goal) break;
    const c = i % cols;
    const r = (i / cols) | 0;
    for (let n = 0; n < 8; n++) {
      const dc = STEP_C[n];
      const dr = STEP_R[n];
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
        heap.push(cost + h(j), j);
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
  // (the grid turns most lines down cheaply, so the exact test runs on few)
  const gridLine = (p: { x: number; y: number }, q: { x: number; y: number }) => {
    const steps = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / CELL);
    for (let k = 1; k < steps; k++) {
      const [c, r] = cellOf({ x: p.x + ((q.x - p.x) * k) / steps, y: p.y + ((q.y - p.y) * k) / steps });
      if (!open[r * cols + c]) return false;
    }
    return true;
  };
  const way: { x: number; y: number }[] = [];
  let here = from;
  let k = 0;
  while (k < cells.length) {
    let far = k;
    for (let j = cells.length - 1; j > k; j--)
      if (gridLine(here, cells[j]) && clearLine(here, cells[j], walls, size)) {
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
