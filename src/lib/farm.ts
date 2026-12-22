/**
 * The farm's rules, as pure functions over a FarmState and a clock (ms since epoch), so they can be tested.
 * Points are not kept here: the caller charges or pays them through the progress store, and only calls these
 * once the learner can afford the action.
 */
import { emptyLog, parseLog, type PracticeLog } from "./farm-log";
import { emptyWeeds, parseWeeds, type WeedState } from "./farm-weeds";
import { emptyKitchen, knownDishes, parseKitchen, type Kitchen } from "./farm-kitchen";
import { emptyGifts, parseGifts, type GiftDay } from "./farm-festival";
import { parseTreasure, type TreasureDay } from "./farm-treasure";
import { emptyWild, parseHunt, parseWild, type HuntRecord, type WildDay } from "./farm-wild";
import { emptyStable, parseStable, type Stable } from "./farm-mounts";
import {
  ANIMALS,
  CROPS,
  DECOR,
  ITEMS,
  LEVEL_XP,
  NUMBERS_EN,
  ORDER_BONUS,
  ORDER_SLOTS,
  ORDER_TEMPLATES,
  ORDER_WAIT_MINUTES,
  PEN_PAIR,
  PEN_PRICES,
  PLOT_PRICES,
  POND_PAIR,
  POND_PRICES,
  PLOT_ROW,
  START_PENS,
  START_PLOTS,
  TALK_XP,
  WATER_SPEEDUP,
  FRUITS,
  ORCHARD_HOUSES,
  STREET_HOUSES,
  TREE_COUNT,
  fruitOfTree,
  sellPrice,
  DEBRIS,
  GARDEN,
  GARDEN_HOUSES,
  type DebrisKind,
  type VillagerJob,
  LOOK_OPTIONS,
  QUEST_TEXT,
  animalById,
  fishById,
  cropById,
  decorById,
  type QuestKind,
} from "@/content/farm";
import { notebookWord } from "@/content/farm-talk";
import { PET_LOVE, PET_TIME, petById } from "@/content/pets";
import { officeTask } from "@/content/office";
import { STAND_PARTS, type StandPart } from "@/content/standup";
import { shuffled, type Rng } from "./test-draw";

const MIN = 60_000;

export interface Plot {
  crop: string | null;
  plantedAt: number;
  readyAt: number;
  watered: boolean;
  /** the crop last harvested here: what a villager plants again */
  last?: string;
}
export interface Pen {
  animal: string | null;
  /** a fish pond: only fish live in it, and only there */
  water?: boolean;
  /** null: hungry, waiting for a meal; otherwise when its product is ready */
  readyAt: number | null;
  /** when the animal leaves the farm, its day over: 0 or missing until its clock starts */
  until?: number;
}
export interface OrderLine { item: string; qty: number }
export interface Order {
  id: string;
  template: number;
  lines: OrderLine[];
  coins: number;
  xp: number;
  /** the customer has been asked, fittingly, to wait: that reply pays its XP once */
  chat?: boolean;
}
export interface OrderSlot {
  order: Order | null;
  /** when an empty slot gets its next order */
  arrivesAt: number;
}
/** one of the day's tasks: done n of goal times; claimed once its reward is taken */
export interface Quest { kind: QuestKind; goal: number; n: number; claimed: boolean }
export interface QuestDay { day: string; list: Quest[]; chest: boolean }
/** the farmer's look: an index into each of LOOK_OPTIONS' colour lists */
export interface Look { skin: number; hair: number; shirt: number; pants: number }

export interface FarmState {
  version: 1;
  xp: number;
  plots: Plot[];
  pens: Pen[];
  barn: Record<string, number>;
  slots: OrderSlot[];
  decor: string[];
  welcomed: boolean;
  /** orders made so far, for unique ids */
  made: number;
  look: Look;
  /** the notebook: words found on the farm, by id ("item:wheat"), with when they were found */
  words: Record<string, number>;
  /** the day's three tasks, made on the first visit of the day */
  quests: QuestDay | null;
  /** days in a row with all three tasks done: the last such day, and how many */
  streak: { day: string; n: number };
  /** fish landed, by kind */
  fish: Record<string, number>;
  /** the biggest of each kind landed, in centimetres */
  fishBest: Record<string, number>;
  /**
   * the villagers, one for each house built by the road, in the order of VILLAGERS, with their job: whatever needs
   * doing, unless the learner told them one (told)
   */
  village: { job: VillagerJob; told?: boolean }[];
  /** the houses built by the orchard (their villagers pick the fruit) */
  grove: number;
  /** which of the orchard's villagers were told to stay at home, by house built */
  groveRest: boolean[];
  /** the orchard's trees, by index: when each bears ripe fruit again (0: ripe now) */
  trees: number[];
  /** the race track by the road: always there now, from the first day (kept so the map and old saves read the same) */
  track: boolean;
  /** the casino by the road, past the race track: always there too */
  casino: boolean;
  /** the gardener's shed (0 or 1 built), and whether the gardener was told to stay at home */
  garden: number;
  gardenRest: boolean;
  /** what has come up in the garden, each on its spot (by index into the map's DEBRIS_SPOTS) */
  debris: Debris[];
  /** when the next thing comes up (0: the garden has not begun to grow yet) */
  debrisAt: number;
  /** the pets bought, and the one walking with the farmer (-1: none) */
  pets: OwnedPet[];
  petOut: number;
  /** the office's day: its tasks, made on the first visit of the day, and how each was answered */
  office: OfficeDay | null;
  /** the office's tasks ever answered right, so new ones come first */
  officeKnown: string[];
  /** what was practised in English on the farm (lib/farm-log.ts) */
  log: PracticeLog;
  /** the words got wrong, coming back as weeds to pull by remembering them */
  weeds: WeedState;
  /** the farmhouse kitchen: its pots on the stove, and the dishes cooked so far */
  kitchen: Kitchen;
  /** the Winter Festival's gifts of the day: those opened, and how each was answered */
  gifts: GiftDay;
  /** the day's treasure hunt: the map found in the bottle, and whether its treasure was dug up */
  treasure: TreasureDay | null;
  /** the mounts bought at the pet shop, the one ridden, and whether the farmer is on it */
  stable: Stable;
  /** what was picked up today in the forest and on the beach */
  wild: WildDay;
  /** hunting in the lands: the hunter's experience, and the bosses felled today */
  hunt: HuntRecord;
  /** the villagers asked to work one more hour tonight: the night (its evening's date) and, by house, until when */
  late?: { night: string; until: Record<string, number> };
}

/**
 * a day at the office: the tasks picked for it, and those answered (right the first time, or after a miss); in
 * the meeting room, the lines heard right (by key) and the replies said
 */
export interface OfficeDay {
  day: string;
  picks: string[];
  done: Record<string, "first" | "later">;
  heard: Record<string, "first" | "later">;
  spoke: string[];
  /** the stand-up: its parts (y, t, b) answered, right at once or after a miss, and those then said out loud */
  stand: Record<string, "first" | "later">;
  standSaid: string[];
}

/** a pet of the farm: its kind, its name, how much it likes its owner, and the tricks that counted on its last day */
export interface OwnedPet {
  kind: string;
  name: string;
  love: number;
  day: string;
  n: number;
  /** when its time with the farmer runs out (ms; 0 until its clock is started) */
  until: number;
  /** its time ran out: it is back at the pet shop, to be brought home again for its price */
  gone: boolean;
}

/** a weed, branch, rock, sapling or a felled tree's stump on its spot: when it came up, and the chops it has had so far */
export interface Debris {
  spot: number;
  kind: Exclude<DebrisKind, "tree">;
  at: number;
  hits: number;
}

const emptyPlot = (): Plot => ({ crop: null, plantedAt: 0, readyAt: 0, watered: false });
const emptyPen = (): Pen => ({ animal: null, readyAt: null });
const emptyPond = (): Pen => ({ animal: null, readyAt: null, water: true });
/** whether an animal can live in a pen: fish in a pond, the others in a pen on land */
export const fitsPen = (p: Pen, animalId: string) => !!animalById(animalId)?.water === !!p.water;
/** the pens on land and the fish ponds, how many of each */
export const landPens = (f: FarmState) => f.pens.filter((p) => !p.water).length;
export const pondCount = (f: FarmState) => f.pens.filter((p) => p.water).length;

export function emptyFarm(): FarmState {
  return {
    version: 1,
    xp: 0,
    plots: Array.from({ length: START_PLOTS }, emptyPlot),
    pens: Array.from({ length: START_PENS }, emptyPen),
    barn: {},
    // the first orders are waiting on the first visit
    slots: Array.from({ length: ORDER_SLOTS }, () => ({ order: null, arrivesAt: 0 })),
    decor: [],
    welcomed: false,
    made: 0,
    words: {},
    look: { skin: 0, hair: 0, shirt: 0, pants: 0 },
    quests: null,
    streak: { day: "", n: 0 },
    fish: {},
    fishBest: {},
    village: [],
    grove: 0,
    groveRest: [],
    trees: Array.from({ length: TREE_COUNT }, () => 0),
    track: true,
    casino: true,
    garden: 0,
    gardenRest: false,
    debris: [],
    debrisAt: 0,
    pets: [],
    petOut: -1,
    office: null,
    officeKnown: [],
    log: emptyLog(),
    weeds: emptyWeeds(),
    kitchen: emptyKitchen(),
    gifts: emptyGifts(),
    treasure: null,
    stable: emptyStable(),
    wild: emptyWild(),
    hunt: { xp: 0, day: "", bosses: [] },
  };
}

/* ---- levels */

export function levelOf(xp: number): number {
  let level = 1;
  for (let i = 1; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) level = i + 1;
  return level;
}

/** XP gained inside the current level and the XP the level needs; need is 0 at the top level */
export function levelProgress(xp: number): { level: number; into: number; need: number } {
  const level = levelOf(xp);
  const from = LEVEL_XP[level - 1];
  const to = LEVEL_XP[level];
  return { level, into: xp - from, need: to === undefined ? 0 : to - from };
}

/* ---- crops */

export type PlotStage = "empty" | "growing" | "ready";

export function plotStage(p: Plot, now: number): PlotStage {
  if (!p.crop) return "empty";
  return now >= p.readyAt ? "ready" : "growing";
}

/** share of the growing time passed, 0 to 1 */
export function growth(p: Plot, now: number): number {
  if (!p.crop) return 0;
  const total = p.readyAt - p.plantedAt;
  return total <= 0 ? 1 : Math.min(1, Math.max(0, (now - p.plantedAt) / total));
}

const setAt = <T>(xs: T[], i: number, v: T) => xs.map((x, k) => (k === i ? v : x));

export function canPlant(f: FarmState, i: number, cropId: string): boolean {
  const c = cropById(cropId);
  return !!c && !!f.plots[i] && !f.plots[i].crop && levelOf(f.xp) >= c.unlock;
}

export function plant(f: FarmState, i: number, cropId: string, now: number): FarmState {
  if (!canPlant(f, i, cropId)) return f;
  const c = cropById(cropId)!;
  return { ...f, plots: setAt(f.plots, i, { crop: c.id, plantedAt: now, readyAt: now + c.growMinutes * MIN, watered: false }) };
}

export function canWater(f: FarmState, i: number, now: number): boolean {
  const p = f.plots[i];
  return !!p && plotStage(p, now) === "growing" && !p.watered;
}

/** Waters a growing crop: it is ready sooner by a share of its whole growing time. */
export function water(f: FarmState, i: number, now: number): FarmState {
  if (!canWater(f, i, now)) return f;
  const p = f.plots[i];
  const cut = (p.readyAt - p.plantedAt) * WATER_SPEEDUP;
  return { ...f, plots: setAt(f.plots, i, { ...p, readyAt: Math.max(now, p.readyAt - cut), watered: true }) };
}

/** Marks a crop as watered without the speed-up (a missed watering question). */
export function waterMissed(f: FarmState, i: number, now: number): FarmState {
  if (!canWater(f, i, now)) return f;
  return { ...f, plots: setAt(f.plots, i, { ...f.plots[i], watered: true }) };
}

export function harvest(f: FarmState, i: number, now: number): { farm: FarmState; item: string; qty: number; xp: number } | null {
  const p = f.plots[i];
  if (!p || plotStage(p, now) !== "ready") return null;
  const c = cropById(p.crop!)!;
  return {
    farm: { ...f, xp: f.xp + c.xp, plots: setAt(f.plots, i, { ...emptyPlot(), last: c.id }), barn: { ...f.barn, [c.item]: (f.barn[c.item] ?? 0) + c.yield } },
    item: c.item,
    qty: c.yield,
    xp: c.xp,
  };
}

/* ---- animals */

export type PenStage = "empty" | "hungry" | "producing" | "ready";

export function penStage(p: Pen, now: number): PenStage {
  if (!p.animal) return "empty";
  if (p.readyAt === null) return "hungry";
  return now >= p.readyAt ? "ready" : "producing";
}

export function canBuyAnimal(f: FarmState, i: number, animalId: string): boolean {
  const a = animalById(animalId);
  return !!a && !!f.pens[i] && !f.pens[i].animal && fitsPen(f.pens[i], animalId) && levelOf(f.xp) >= a.unlock;
}

/** an animal stays one day, like a pet: right answers in English keep it longer */
export const ANIMAL_TIME = PET_TIME;

export function placeAnimal(f: FarmState, i: number, animalId: string, now = 0): FarmState {
  if (!canBuyAnimal(f, i, animalId)) return f;
  return { ...f, pens: setAt(f.pens, i, { ...f.pens[i], animal: animalId, readyAt: null, until: now ? now + ANIMAL_TIME.start : 0 }) };
}

/** how long the animal in a pen has left; a day for one whose clock has not started */
export function penTimeLeft(p: Pen, now: number): number {
  if (!p.animal) return 0;
  return p.until ? Math.max(0, p.until - now) : ANIMAL_TIME.start;
}

export function canAddPenTime(p: Pen, now: number): boolean {
  return !!p.animal && penTimeLeft(p, now) > 0 && penTimeLeft(p, now) < ANIMAL_TIME.max;
}

/** ten more minutes for each right answer, never more than three days ahead */
export function addPenTime(f: FarmState, i: number, now: number, n = 1): FarmState {
  const p = f.pens[i];
  if (!p || !canAddPenTime(p, now)) return f;
  const until = Math.min(now + ANIMAL_TIME.max, Math.max(p.until || now + ANIMAL_TIME.start, now) + n * ANIMAL_TIME.add);
  return { ...f, pens: setAt(f.pens, i, { ...p, until }) };
}

export interface AnimalGone { pen: number; animal: string; item: string | null }

/**
 * The animals' clocks: one placed before the clock existed starts its day now, and one whose day is over
 * leaves the pen empty. A product it had ready by then is kept in the barn, never lost.
 */
export function tickPens(f: FarmState, now: number): { farm: FarmState; gone: AnimalGone[] } {
  const gone: AnimalGone[] = [];
  let changed = false;
  const barn = { ...f.barn };
  const pens = f.pens.map((p, i) => {
    if (!p.animal) return p;
    if (!p.until) {
      changed = true;
      return { ...p, until: now + ANIMAL_TIME.start };
    }
    if (now < p.until) return p;
    changed = true;
    const a = animalById(p.animal);
    const ready = !!a && p.readyAt !== null && p.readyAt <= p.until;
    if (ready) barn[a.gives] = (barn[a.gives] ?? 0) + 1;
    gone.push({ pen: i, animal: p.animal, item: ready ? a.gives : null });
    return p.water ? emptyPond() : emptyPen();
  });
  return changed ? { farm: { ...f, pens, barn }, gone } : { farm: f, gone };
}

export function canFeed(f: FarmState, i: number, now: number): boolean {
  const p = f.pens[i];
  if (!p || penStage(p, now) !== "hungry") return false;
  return (f.barn[animalById(p.animal!)!.eats] ?? 0) > 0;
}

export function feed(f: FarmState, i: number, now: number): FarmState {
  if (!canFeed(f, i, now)) return f;
  const a = animalById(f.pens[i].animal!)!;
  return {
    ...f,
    barn: { ...f.barn, [a.eats]: f.barn[a.eats] - 1 },
    pens: setAt(f.pens, i, { ...f.pens[i], readyAt: now + a.produceMinutes * MIN }),
  };
}

export function collect(f: FarmState, i: number, now: number): { farm: FarmState; item: string; xp: number } | null {
  const p = f.pens[i];
  if (!p || penStage(p, now) !== "ready") return null;
  const a = animalById(p.animal!)!;
  return {
    farm: { ...f, xp: f.xp + a.xp, pens: setAt(f.pens, i, { ...p, readyAt: null }), barn: { ...f.barn, [a.gives]: (f.barn[a.gives] ?? 0) + 1 } },
    item: a.gives,
    xp: a.xp,
  };
}

/* ---- the orchard */

export type TreeStage = "locked" | "growing" | "ready";

/** a tree's row bears once the farm reaches its level; then it is ripe, or growing its next fruit */
export function treeStage(f: FarmState, i: number, now: number): TreeStage {
  const fruit = fruitOfTree(i);
  if (!fruit || levelOf(f.xp) < fruit.unlock) return "locked";
  return now >= (f.trees[i] ?? 0) ? "ready" : "growing";
}

/** picks a ripe tree: its fruit into the barn, and the tree bears again after its time */
export function pickTree(f: FarmState, i: number, now: number): { farm: FarmState; item: string; qty: number; xp: number } | null {
  if (treeStage(f, i, now) !== "ready") return null;
  const fruit = fruitOfTree(i);
  const trees = Array.from({ length: TREE_COUNT }, (_, k) => (k === i ? now + fruit.growMinutes * MIN : f.trees[k] ?? 0));
  return {
    farm: { ...f, xp: f.xp + fruit.xp, trees, barn: { ...f.barn, [fruit.item]: (f.barn[fruit.item] ?? 0) + fruit.yield } },
    item: fruit.item,
    qty: fruit.yield,
    xp: fruit.xp,
  };
}

/* ---- the market stall */

/** how many of each good the open orders ask for */
export function wantedGoods(f: FarmState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of f.slots) for (const l of s.order?.lines ?? []) out[l.item] = (out[l.item] ?? 0) + l.qty;
  return out;
}

/** sells up to n of a good from the barn at the stall: the farm after it, the coins it pays and how many went */
export function sellGoods(f: FarmState, item: string, n: number): { farm: FarmState; coins: number; qty: number } | null {
  const have = f.barn[item] ?? 0;
  const qty = Math.min(have, Math.floor(n));
  if (!ITEMS[item] || qty <= 0) return null;
  return { farm: { ...f, barn: { ...f.barn, [item]: have - qty } }, coins: qty * sellPrice(item), qty };
}

/* ---- land, pens and decorations */

export const nextPlotPrice = (f: FarmState): number | null => PLOT_PRICES[(f.plots.length - START_PLOTS) / PLOT_ROW] ?? null;
export const nextPenPrice = (f: FarmState): number | null => PEN_PRICES[(landPens(f) - START_PENS) / PEN_PAIR] ?? null;
export const nextPondPrice = (f: FarmState): number | null => POND_PRICES[pondCount(f) / POND_PAIR] ?? null;

export function addPlots(f: FarmState): FarmState {
  return nextPlotPrice(f) === null ? f : { ...f, plots: [...f.plots, ...Array.from({ length: PLOT_ROW }, emptyPlot)] };
}

export function addPens(f: FarmState): FarmState {
  return nextPenPrice(f) === null ? f : { ...f, pens: [...f.pens, ...Array.from({ length: PEN_PAIR }, emptyPen)] };
}

export function addPonds(f: FarmState): FarmState {
  return nextPondPrice(f) === null ? f : { ...f, pens: [...f.pens, ...Array.from({ length: POND_PAIR }, emptyPond)] };
}


export function canBuyDecor(f: FarmState, id: string): boolean {
  const d = decorById(id);
  return !!d && !f.decor.includes(id) && levelOf(f.xp) >= d.unlock;
}

export function addDecor(f: FarmState, id: string): FarmState {
  return canBuyDecor(f, id) ? { ...f, decor: [...f.decor, id] } : f;
}

/* ---- the garden */

/** what a thing in the garden is now: a sapling left long enough has grown into a tree */
export const debrisKind = (d: Debris, now: number): DebrisKind =>
  d.kind === "sapling" && now - d.at >= GARDEN.treeHours * 60 * MIN ? "tree" : d.kind;
/** the thing on a spot, if any */
export const debrisOn = (f: FarmState, spot: number) => f.debris.find((d) => d.spot === spot);

/**
 * One tap (a pull, a chop, a blow of the hammer) on the thing on a spot: the farm after it, and once it gives way
 * (done) what it was and what came of it: logs or stones into the barn, and XP. A felled tree leaves its stump,
 * to dig up next. Null when nothing is there.
 */
export function hitDebris(
  f: FarmState,
  spot: number,
  now: number,
  hits = 1,
): { farm: FarmState; kind: DebrisKind; done: boolean; left: number; item?: string; qty: number; xp: number } | null {
  const d = debrisOn(f, spot);
  if (!d) return null;
  const kind = debrisKind(d, now);
  const info = DEBRIS[kind];
  const had = Math.min(info.hits, d.hits + Math.max(1, hits));
  if (had < info.hits) {
    return { farm: { ...f, debris: f.debris.map((x) => (x === d ? { ...x, hits: had } : x)) }, kind, done: false, left: info.hits - had, qty: 0, xp: 0 };
  }
  const barn = info.item ? { ...f.barn, [info.item]: (f.barn[info.item] ?? 0) + info.qty } : f.barn;
  return {
    farm: {
      ...f,
      barn,
      xp: f.xp + info.xp,
      debris: kind === "tree" ? f.debris.map((x) => (x === d ? { spot, kind: "stump" as const, at: now, hits: 0 } : x)) : f.debris.filter((x) => x !== d),
    },
    kind,
    done: true,
    left: 0,
    item: info.item,
    qty: info.item ? info.qty : 0,
    xp: info.xp,
  };
}
/** clears the thing on a spot at once, all its chops (the gardener's way; a tree's stump is left for the next go) */
export const clearDebris = (f: FarmState, spot: number, now: number) => hitDebris(f, spot, now, 99);

/* ---- orders */

/** Items an order may ask for: unlocked crops and fruit, the products of animals the farm keeps, and dishes cooked before. */
export function orderableItems(f: FarmState): string[] {
  const level = levelOf(f.xp);
  const crops = CROPS.filter((c) => c.unlock <= level).map((c) => c.item);
  const kept = new Set(f.pens.map((p) => p.animal).filter((a): a is string => !!a));
  const products = ANIMALS.filter((a) => kept.has(a.id)).map((a) => a.gives);
  const fruit = FRUITS.filter((x) => x.unlock <= level).map((x) => x.item);
  return [...crops, ...products, ...fruit, ...knownDishes(f, level)];
}

export function makeOrder(f: FarmState, rng: Rng): Order {
  const pool = orderableItems(f);
  const kinds = Math.min(pool.length, 1 + Math.floor(rng() * Math.min(3, 1 + levelOf(f.xp) / 2)));
  const picked = shuffled(pool, rng).slice(0, kinds);
  const lines = picked.map((item) => {
    // cheap things come by the handful, dear ones one or two at a time
    const max = ITEMS[item].value <= 6 ? 4 : ITEMS[item].value <= 16 ? 3 : 2;
    return { item, qty: 1 + Math.floor(rng() * max) };
  });
  const goods = lines.reduce((n, l) => n + ITEMS[l.item].value * l.qty, 0);
  const coins = Math.max(3, Math.round(goods * ORDER_BONUS));
  return { id: `o${f.made + 1}`, template: Math.floor(rng() * ORDER_TEMPLATES.length), lines, coins, xp: Math.max(2, Math.ceil(coins / 3)) };
}

/** Fills every empty slot whose wait is over. */
export function refreshOrders(f: FarmState, now: number, rng: Rng): FarmState {
  if (!f.slots.some((s) => !s.order && now >= s.arrivesAt)) return f;
  let next = f;
  const slots = f.slots.map((s) => {
    if (s.order || now < s.arrivesAt) return s;
    const order = makeOrder(next, rng);
    next = { ...next, made: next.made + 1 };
    return { order, arrivesAt: 0 };
  });
  return { ...next, slots };
}

export function canDeliver(f: FarmState, slot: number): boolean {
  const o = f.slots[slot]?.order;
  return !!o && o.lines.every((l) => (f.barn[l.item] ?? 0) >= l.qty);
}

export function deliver(f: FarmState, slot: number, now: number): { farm: FarmState; coins: number; xp: number } | null {
  if (!canDeliver(f, slot)) return null;
  const o = f.slots[slot].order!;
  const barn = { ...f.barn };
  for (const l of o.lines) barn[l.item] -= l.qty;
  return {
    farm: { ...f, xp: f.xp + o.xp, barn, slots: setAt(f.slots, slot, { order: null, arrivesAt: now + ORDER_WAIT_MINUTES * MIN }) },
    coins: o.coins,
    xp: o.xp,
  };
}

export function discardOrder(f: FarmState, slot: number, now: number): FarmState {
  if (!f.slots[slot]?.order) return f;
  return { ...f, slots: setAt(f.slots, slot, { order: null, arrivesAt: now + ORDER_WAIT_MINUTES * MIN }) };
}

const joinList = (xs: string[], and: string) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs[xs.length - 1]}`);

/** The order as a message: who sends it, and the text in English and in Vietnamese. */
export function orderText(o: Order): { from: string; en: string; vi: string } {
  const t = ORDER_TEMPLATES[o.template % ORDER_TEMPLATES.length];
  const en = joinList(o.lines.map((l) => `${NUMBERS_EN[l.qty] ?? l.qty} ${l.qty === 1 ? ITEMS[l.item].en : ITEMS[l.item].plural}`), "and");
  const vi = joinList(o.lines.map((l) => `${l.qty} ${ITEMS[l.item].vi}`), "và");
  return { from: t.from, en: t.en.replace("{items}", en), vi: t.vi.replace("{items}", vi) };
}

/* ---- talking to customers */

/** A fitting "please wait" to a customer: XP the first time for this order, nothing after. */
export function askToWait(f: FarmState, slot: number): { farm: FarmState; xp: number } {
  const o = f.slots[slot]?.order;
  if (!o || o.chat) return { farm: f, xp: 0 };
  const slots = f.slots.map((s, k) => (k === slot ? { ...s, order: { ...o, chat: true } } : s));
  return { farm: { ...f, slots, xp: f.xp + TALK_XP.later }, xp: TALK_XP.later };
}

/** Farm XP for handing an order over with a fitting reply. */
export const addTalkXp = (f: FarmState): FarmState => ({ ...f, xp: f.xp + TALK_XP.give });

/* ---- the notebook */

/** The notebook words the farm itself shows: goods in the barn, animals in the pens, decorations bought. */
export function ownedWords(f: FarmState): string[] {
  return [
    ...Object.entries(f.barn)
      .filter(([, n]) => n > 0)
      .map(([id]) => (ITEMS[id]?.yard ? `garden:${id}` : `item:${id}`)),
    ...f.pens.filter((p) => p.animal).map((p) => `animal:${p.animal}`),
    ...f.decor.map((d) => `decor:${d}`),
    ...f.pets.map((p) => `pet:${p.kind}`),
    ...f.stable.owned.map((m) => `pet:${m}`),
  ];
}

/** Adds words to the notebook; returns the farm (unchanged when nothing is new) and the words that were new. */
export function learnWords(f: FarmState, ids: string[], now: number): { farm: FarmState; added: string[] } {
  const added = [...new Set(ids)].filter((id) => !(id in f.words) && !!notebookWord(id));
  if (!added.length) return { farm: f, added };
  return { farm: { ...f, words: { ...f.words, ...Object.fromEntries(added.map((id) => [id, now])) } }, added };
}

/* ---- storage */

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const nonNeg = (v: unknown) => Math.max(0, Math.floor(num(v)));

/** the pets from storage: one of each kind, each as it makes sense; the one walking, if there is one */
function parsePets(v: unknown, out: unknown): { pets: OwnedPet[]; petOut: number } {
  const pets: OwnedPet[] = [];
  for (const o of Array.isArray(v) ? v : []) {
    if (!isRecord(o) || typeof o.kind !== "string" || !petById(o.kind) || pets.some((p) => p.kind === o.kind)) continue;
    pets.push({
      kind: o.kind,
      name: typeof o.name === "string" && o.name.trim() ? o.name.trim().slice(0, 16) : petById(o.kind)!.names[0],
      love: Math.min(PET_LOVE.max, nonNeg(o.love)),
      day: typeof o.day === "string" ? o.day : "",
      n: Math.min(PET_LOVE.perDay, nonNeg(o.n)),
      // before pets had a time, none: their clock starts on the next visit
      until: nonNeg(o.until),
      gone: o.gone === true,
    });
  }
  const i = typeof out === "number" && Number.isInteger(out) && out >= 0 && out < pets.length && !pets[out].gone ? out : -1;
  return { pets, petOut: i };
}

const DEBRIS_KINDS = ["weed", "branch", "rock", "sapling", "stump"] as const;
function parseDebris(v: unknown): Debris[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<number>();
  const out: Debris[] = [];
  for (const d of v) {
    if (!isRecord(d) || !DEBRIS_KINDS.includes(d.kind as (typeof DEBRIS_KINDS)[number])) continue;
    const spot = nonNeg(d.spot);
    if (seen.has(spot)) continue;
    seen.add(spot);
    out.push({ spot, kind: d.kind as Debris["kind"], at: num(d.at), hits: nonNeg(d.hits) });
  }
  return out.slice(0, GARDEN.max);
}

function parsePlot(v: unknown): Plot {
  const last = isRecord(v) && typeof v.last === "string" && cropById(v.last) ? { last: v.last } : {};
  if (!isRecord(v) || typeof v.crop !== "string" || !cropById(v.crop)) return { ...emptyPlot(), ...last };
  return { crop: v.crop, plantedAt: num(v.plantedAt), readyAt: num(v.readyAt), watered: v.watered === true, ...last };
}

function parsePen(v: unknown): Pen {
  const water = isRecord(v) && v.water === true;
  const empty = water ? emptyPond() : emptyPen();
  if (!isRecord(v) || typeof v.animal !== "string" || !animalById(v.animal) || !fitsPen(empty, v.animal)) return empty;
  return { ...empty, animal: v.animal, readyAt: typeof v.readyAt === "number" && Number.isFinite(v.readyAt) ? v.readyAt : null, until: nonNeg(v.until) };
}

function parseOrder(v: unknown): Order | null {
  if (!isRecord(v) || !Array.isArray(v.lines)) return null;
  const lines = v.lines.filter((l): l is OrderLine => isRecord(l) && typeof l.item === "string" && !!ITEMS[l.item] && nonNeg(l.qty) > 0);
  if (!lines.length || typeof v.id !== "string") return null;
  return {
    id: v.id,
    template: nonNeg(v.template),
    lines: lines.map((l) => ({ item: l.item, qty: nonNeg(l.qty) })),
    coins: nonNeg(v.coins),
    xp: nonNeg(v.xp),
    ...(v.chat === true ? { chat: true } : {}),
  };
}

function parseQuests(v: unknown): QuestDay | null {
  if (!isRecord(v) || typeof v.day !== "string" || !Array.isArray(v.list)) return null;
  const list = v.list
    .filter((q): q is Record<string, unknown> => isRecord(q) && typeof q.kind === "string" && q.kind in QUEST_TEXT)
    .map((q) => ({ kind: q.kind as QuestKind, goal: Math.max(1, nonNeg(q.goal)), n: nonNeg(q.n), claimed: q.claimed === true }))
    .map((q) => ({ ...q, n: Math.min(q.n, q.goal) }));
  return list.length ? { day: v.day, list, chest: v.chest === true } : null;
}

function parseLook(v: unknown): Look {
  const r = isRecord(v) ? v : {};
  const pick = (k: keyof Look) => {
    const n = nonNeg(r[k]);
    return n < LOOK_OPTIONS[k].length ? n : 0;
  };
  return { skin: pick("skin"), hair: pick("hair"), shirt: pick("shirt"), pants: pick("pants") };
}

const isStandPart = (k: string): k is StandPart => (STAND_PARTS as string[]).includes(k);

function parseOffice(v: unknown): OfficeDay | null {
  if (!isRecord(v) || typeof v.day !== "string" || !Array.isArray(v.picks)) return null;
  const picks = v.picks.filter((x): x is string => typeof x === "string" && !!officeTask(x));
  const done: Record<string, "first" | "later"> = {};
  if (isRecord(v.done)) for (const [k, r] of Object.entries(v.done)) if (picks.includes(k) && (r === "first" || r === "later")) done[k] = r;
  const heard: Record<string, "first" | "later"> = {};
  if (isRecord(v.heard)) for (const [k, r] of Object.entries(v.heard)) if (r === "first" || r === "later") heard[k] = r;
  const spoke = Array.isArray(v.spoke) ? [...new Set(v.spoke.filter((x): x is string => typeof x === "string"))] : [];
  const stand: Record<string, "first" | "later"> = {};
  if (isRecord(v.stand)) for (const [k, r] of Object.entries(v.stand)) if (isStandPart(k) && (r === "first" || r === "later")) stand[k] = r;
  const standSaid = Array.isArray(v.standSaid) ? [...new Set(v.standSaid.filter((x): x is string => typeof x === "string" && isStandPart(x) && !!stand[x]))] : [];
  return { day: v.day, picks, done, heard, spoke, stand, standSaid };
}

/** Reads a saved farm, keeping what is valid; the counts of plots and pens stay within what can be bought. */
export function parseFarm(raw: string | null): FarmState {
  const base = emptyFarm();
  let v: unknown;
  try {
    v = JSON.parse(raw ?? "null");
  } catch {
    return base;
  }
  if (!isRecord(v) || v.version !== 1) return base;
  const maxPlots = START_PLOTS + PLOT_PRICES.length * PLOT_ROW;
  const maxPens = START_PENS + PEN_PRICES.length * PEN_PAIR;
  const maxPonds = POND_PRICES.length * POND_PAIR;
  const plots = Array.isArray(v.plots) ? v.plots.slice(0, maxPlots).map(parsePlot) : base.plots;
  const all = Array.isArray(v.pens) ? v.pens.map(parsePen) : base.pens;
  const pens = all.filter((p) => !p.water).slice(0, maxPens);
  const ponds = all.filter((p) => p.water).slice(0, maxPonds);
  const slots = Array.isArray(v.slots)
    ? v.slots.slice(0, ORDER_SLOTS).map((s) => (isRecord(s) ? { order: parseOrder(s.order), arrivesAt: num(s.arrivesAt) } : { order: null, arrivesAt: 0 }))
    : base.slots;
  while (slots.length < ORDER_SLOTS) slots.push({ order: null, arrivesAt: 0 });
  const barn: Record<string, number> = {};
  if (isRecord(v.barn)) for (const [k, n] of Object.entries(v.barn)) if (ITEMS[k] && nonNeg(n) > 0) barn[k] = nonNeg(n);
  return {
    version: 1,
    xp: nonNeg(v.xp),
    // whole rows and pairs only, never fewer than at the start
    plots: plots.length < START_PLOTS ? base.plots : plots.slice(0, START_PLOTS + Math.floor((plots.length - START_PLOTS) / PLOT_ROW) * PLOT_ROW),
    // (the pens on land first, then the ponds: each kind keeps its own order, so its place on the map)
    pens: [
      ...(pens.length < START_PENS ? base.pens : pens.slice(0, START_PENS + Math.floor((pens.length - START_PENS) / PEN_PAIR) * PEN_PAIR)),
      ...ponds.slice(0, Math.floor(ponds.length / POND_PAIR) * POND_PAIR),
    ],
    barn,
    slots,
    decor: Array.isArray(v.decor) ? [...new Set(v.decor.filter((d): d is string => typeof d === "string" && !!decorById(d)))] : [],
    welcomed: v.welcomed === true,
    made: nonNeg(v.made),
    look: parseLook(v.look),
    quests: parseQuests(v.quests),
    streak: isRecord(v.streak) && typeof v.streak.day === "string" ? { day: v.streak.day, n: nonNeg(v.streak.n) } : { day: "", n: 0 },
    fish: isRecord(v.fish) ? Object.fromEntries(Object.entries(v.fish).filter(([k, n]) => !!fishById(k) && nonNeg(n) > 0).map(([k, n]) => [k, nonNeg(n)])) : {},
    fishBest: isRecord(v.fishBest) ? Object.fromEntries(Object.entries(v.fishBest).filter(([k, n]) => !!fishById(k) && nonNeg(n) > 0).map(([k, n]) => [k, nonNeg(n)])) : {},
    // a job the learner told is kept; otherwise (and from before villagers worked on their own) whatever needs doing
    village: Array.isArray(v.village)
      ? v.village
          .slice(0, STREET_HOUSES.length)
          .map((x) =>
            isRecord(x) && x.told === true && x.job === "rest" ? { job: "rest" as const, told: true } : { job: "auto" as const },
          )
      : [],
    grove: Math.min(ORCHARD_HOUSES.length, nonNeg(v.grove)),
    groveRest: Array.from({ length: Math.min(ORCHARD_HOUSES.length, nonNeg(v.grove)) }, (_, k) => Array.isArray(v.groveRest) && v.groveRest[k] === true),
    trees: Array.from({ length: TREE_COUNT }, (_, k) => (Array.isArray(v.trees) ? Math.max(0, num(v.trees[k])) : 0)),
    // the two houses of fun need no building: a farm saved before they were free has them too
    track: true,
    casino: true,
    garden: Math.min(GARDEN_HOUSES.length, nonNeg(v.garden)),
    gardenRest: nonNeg(v.garden) > 0 && v.gardenRest === true,
    debris: parseDebris(v.debris),
    debrisAt: num(v.debrisAt),
    ...parsePets(v.pets, v.petOut),
    office: parseOffice(v.office),
    log: parseLog(v.log),
    weeds: parseWeeds(v.weeds),
    kitchen: parseKitchen(v.kitchen),
    gifts: parseGifts(v.gifts),
    treasure: parseTreasure(v.treasure),
    stable: parseStable(v.stable),
    wild: parseWild(v.wild),
    hunt: parseHunt(v.hunt),
    ...(isRecord(v.late) && typeof v.late.night === "string" && isRecord(v.late.until)
      ? { late: { night: v.late.night, until: Object.fromEntries(Object.entries(v.late.until).filter((e): e is [string, number] => typeof e[1] === "number" && e[1] > 0)) } }
      : {}),
    officeKnown: Array.isArray(v.officeKnown) ? [...new Set(v.officeKnown.filter((x): x is string => typeof x === "string" && !!officeTask(x)))] : [],
    words: isRecord(v.words) ? Object.fromEntries(Object.entries(v.words).filter((e): e is [string, number] => !!notebookWord(e[0]) && typeof e[1] === "number")) : {},
  };
}

export { CROPS, ANIMALS, DECOR, ITEMS };
