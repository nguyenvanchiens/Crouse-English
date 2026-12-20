/**
 * The village: houses built by the road, each with a villager who works on the farm, and houses by the orchard,
 * whose villagers pick its fruit. A villager at work does whatever needs doing on their own (harvests, sows a mix of
 * crops, feeds, collects, buys animals for empty pens with the coins to spare; picks the ripe fruit), until the
 * learner tells them in English to stay at home, and brings the work's English questions back to the learner: a crop
 * to water waits for the learner to answer its word. They keep a working day by the learner's clock (six in the
 * morning to ten at night, an hour more at night when asked in English), and their work brings goods, not the
 * farmer's XP: the level is the learner's own.
 * Pure functions, like the farm's own rules: seeds are paid by the caller, which says what it can afford.
 */
import {
  ANIMALS,
  CROPS,
  FARM_JOBS,
  GARDEN_HOUSES,
  GARDEN_JOBS,
  GROVE_JOBS,
  HOUSES,
  ORCHARD_HOUSES,
  STREET_HOUSES,
  TREE_COUNT,
  VILLAGERS,
  VILLAGE_SPARE,
  WORKDAY,
  animalById,
  cropById,
  type VillagerJob,
} from "@/content/farm";
import {
  canBuyAnimal,
  canFeed,
  canPlant,
  canWater,
  clearDebris,
  collect,
  feed,
  harvest,
  levelOf,
  penStage,
  pickTree,
  placeAnimal,
  plant,
  plotStage,
  treeStage,
  wantedGoods,
  type FarmState,
} from "./farm";

export type HouseRow = "street" | "orchard" | "garden";
/** a house that can be built next in its row: which (index into HOUSES and VILLAGERS), its price and level */
export interface HouseOffer { i: number; row: HouseRow; price: number; unlock: number; open: boolean }

const rowOf = (row: HouseRow) => (row === "street" ? STREET_HOUSES : row === "orchard" ? ORCHARD_HOUSES : GARDEN_HOUSES);
const builtIn = (f: FarmState, row: HouseRow) => (row === "street" ? f.village.length : row === "orchard" ? f.grove : f.garden);

/* ---- the working day */

const pad = (n: number) => String(n).padStart(2, "0");
/** the night a moment belongs to: the date of its evening (the small hours count with the night before) */
export function nightOf(now: number): string {
  const d = new Date(now);
  if (d.getHours() < WORKDAY.wake) d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
/** whether it is the villagers' working day (from six in the morning to ten at night, by the learner's clock) */
export function dayTime(now: number): boolean {
  const h = new Date(now).getHours();
  return h >= WORKDAY.wake && h < WORKDAY.sleep;
}
/** until when villager i works late tonight (0: not asked tonight) */
export function lateUntil(f: FarmState, i: number, now: number): number {
  return f.late && f.late.night === nightOf(now) ? (f.late.until[i] ?? 0) : 0;
}
/** whether villager i is working now: in the day, or in the hour more they were asked for tonight */
export function onDuty(f: FarmState, i: number, now: number): boolean {
  return dayTime(now) || lateUntil(f, i, now) > now;
}
/** whether villager i can be asked to work late now: at night, not asked yet tonight */
export const canAskLate = (f: FarmState, i: number, now: number): boolean => !dayTime(now) && isBuilt(f, i) && lateUntil(f, i, now) === 0;
/** villager i works one more hour from now, tonight */
export function askLate(f: FarmState, i: number, now: number): FarmState {
  if (!canAskLate(f, i, now)) return f;
  const night = nightOf(now);
  const until = f.late?.night === night ? f.late.until : {};
  return { ...f, late: { night, until: { ...until, [i]: now + WORKDAY.overtimeMinutes * 60_000 } } };
}

/** whether house i (index into HOUSES) has been built */
export function isBuilt(f: FarmState, i: number): boolean {
  const h = HOUSES[i];
  return !!h && rowOf(h.row).indexOf(i) < builtIn(f, h.row);
}
/** the houses built, by index into HOUSES */
export const builtHouses = (f: FarmState): number[] => HOUSES.flatMap((_, i) => (isBuilt(f, i) ? [i] : []));

/** a villager's job: at work (the farm's, or the orchard's for its villagers) or at home */
export function jobOf(f: FarmState, i: number): VillagerJob {
  if (HOUSES[i]?.row === "orchard") return f.groveRest[ORCHARD_HOUSES.indexOf(i)] ? "rest" : "fruit";
  if (HOUSES[i]?.row === "garden") return f.gardenRest ? "rest" : "tidy";
  return f.village[STREET_HOUSES.indexOf(i)]?.job === "rest" ? "rest" : "auto";
}
/** what a villager can be told: to go to work or to stay at home */
export const jobsFor = (i: number): VillagerJob[] => (HOUSES[i]?.row === "orchard" ? GROVE_JOBS : HOUSES[i]?.row === "garden" ? GARDEN_JOBS : FARM_JOBS);

/** the next house that can be built in a row, and whether the farm's level allows it yet */
export function nextHouse(f: FarmState, row: HouseRow = "street"): HouseOffer | null {
  const i = rowOf(row)[builtIn(f, row)];
  const h = HOUSES[i];
  if (i === undefined || !h) return null;
  return { i, row, price: h.price, unlock: h.unlock, open: levelOf(f.xp) >= h.unlock };
}
/** house i, when it is the next to build in its row */
export function houseOffer(f: FarmState, i: number): HouseOffer | null {
  const h = HOUSES[i];
  const next = h ? nextHouse(f, h.row) : null;
  return next && next.i === i ? next : null;
}

/** builds house i when it is the next in its row; a farm villager moves in doing whatever needs doing */
export function buildHouse(f: FarmState, i: number): FarmState {
  const h = houseOffer(f, i);
  if (!h || !h.open) return f;
  if (h.row === "garden") return { ...f, garden: f.garden + 1, gardenRest: false };
  return h.row === "street" ? { ...f, village: [...f.village, { job: "auto" }] } : { ...f, grove: f.grove + 1, groveRest: [...f.groveRest, false] };
}

/** the learner tells the villager of house i to go to work or to stay at home */
export function setJob(f: FarmState, i: number, job: VillagerJob): FarmState {
  if (!isBuilt(f, i) || !jobsFor(i).includes(job)) return f;
  if (HOUSES[i].row === "garden") return { ...f, gardenRest: job === "rest" };
  if (HOUSES[i].row === "orchard") {
    const k = ORCHARD_HOUSES.indexOf(i);
    return { ...f, groveRest: Array.from({ length: f.grove }, (_, n) => (n === k ? job === "rest" : !!f.groveRest[n])) };
  }
  const k = STREET_HOUSES.indexOf(i);
  return { ...f, village: f.village.map((v, n) => (n === k ? { job, told: true } : v)) };
}

export const villagerOf = (i: number) => VILLAGERS[i];

/** what a villager does next, on a plot, a pen or a tree */
export type Work =
  | { kind: "harvest"; plot: number }
  | { kind: "plant"; plot: number; crop: string }
  | { kind: "water"; plot: number }
  | { kind: "collect"; pen: number }
  | { kind: "feed"; pen: number }
  | { kind: "pick"; tree: number }
  | { kind: "buy"; pen: number; animal: string }
  | { kind: "clear"; spot: number };

/** a key for what a piece of work is done to, so two villagers never go for the same thing */
export const workKey = (w: Work) =>
  "plot" in w ? `plot:${w.plot}` : "pen" in w ? `pen:${w.pen}` : "spot" in w ? `debris:${w.spot}` : `tree:${w.tree}`;

/** a number from a few things, the same each time they are: the villagers' "random" picks stay put while they walk */
const mix = (...n: number[]) => n.reduce((h, x) => Math.imul(h ^ Math.floor(x), 2654435761) >>> 0, 2166136261);
/** how long a villager keeps to the same pick of crop for a plot */
const PICK_MS = 10 * 60_000;

/**
 * The crop a villager sows on empty plot i with the money there is: first what the open orders and the animals need
 * and the barn (with what grows) cannot give; otherwise any crop the farm has unlocked and the money can pay for,
 * picked at random, so the field grows a mix. Null when not even the cheapest seed can be paid for.
 */
export function sowable(f: FarmState, i: number, money: number, now: number): string | null {
  const level = levelOf(f.xp);
  const ok = CROPS.filter((c) => c.unlock <= level && c.seedCost <= money && canPlant(f, i, c.id));
  if (!ok.length) return null;
  const need = wantedGoods(f);
  for (const p of f.pens) {
    const a = p.animal ? animalById(p.animal) : undefined;
    if (a) need[a.eats] = (need[a.eats] ?? 0) + 2;
  }
  const short = (id: string, item: string) => {
    const growing = f.plots.filter((p) => p.crop === id).length * (cropById(id)?.yield ?? 0);
    return (need[item] ?? 0) - (f.barn[item] ?? 0) - growing;
  };
  const wanted = ok.filter((c) => short(c.id, c.item) > 0).sort((a, b) => short(b.id, b.item) - short(a.id, a.item));
  if (wanted.length) return wanted[0].id;
  return ok[mix(i + 1, Math.floor(now / PICK_MS), f.plots.filter((p) => p.crop).length) % ok.length].id;
}

/**
 * The animal the villagers buy for an empty pen (or the fish for an empty pond), with VILLAGE_SPARE coins left over:
 * what the open orders want, else the kind the farm has fewest of (the dearer between equals); null when the purse
 * has none to spare.
 */
export function animalToBuy(f: FarmState, money: number, water = false): string | null {
  const level = levelOf(f.xp);
  const want = wantedGoods(f);
  const count = (id: string) => f.pens.filter((p) => p.animal === id).length;
  const ok = ANIMALS.filter((a) => !!a.water === water && a.unlock <= level && money >= a.cost + VILLAGE_SPARE);
  ok.sort((a, b) => Number((want[b.gives] ?? 0) > 0) - Number((want[a.gives] ?? 0) > 0) || count(a.id) - count(b.id) || b.cost - a.cost);
  return ok[0]?.id ?? null;
}

/**
 * Whether the farm's villagers are stuck for seed money: one of them is at work, and an empty plot waits for a seed
 * the coins cannot pay for, not even the cheapest. The game then tells the learner to go and earn some.
 */
export function outOfSeedMoney(f: FarmState, coins: number, now: number): boolean {
  if (!f.village.some((v) => v.job !== "rest")) return false;
  const level = levelOf(f.xp);
  if (!CROPS.some((c) => c.unlock <= level)) return false;
  return f.plots.some((p, i) => plotStage(p, now) === "empty" && !sowable(f, i, coins, now));
}

/**
 * A villager's next piece of work, nearest first to where they stand: the ripe crops, the goods and the ripe fruit
 * first, then the hungry animals, the empty plots (when a seed can be paid for), the crops to water, and last an
 * animal for an empty pen, when the coins left after the seeds can spare one. `taken` holds what others are doing or
 * what waits for the learner (keys of workKey).
 */
export function nextWork(
  f: FarmState,
  job: VillagerJob,
  now: number,
  opts: { taken: Set<string>; coins: number; near?: (w: Work) => number },
): Work | null {
  const { taken, coins } = opts;
  const free = (w: Work) => !taken.has(workKey(w));
  const nearest = (list: Work[]) => {
    const ok = list.filter(free);
    if (!ok.length) return null;
    const d = opts.near;
    return d ? ok.reduce((a, b) => (d(b) < d(a) ? b : a)) : ok[0];
  };
  if (job === "tidy") return nearest(f.debris.map((d) => ({ kind: "clear" as const, spot: d.spot })));
  if (job === "fruit") {
    const ripe: Work[] = [];
    for (let i = 0; i < TREE_COUNT; i++) if (treeStage(f, i, now) === "ready") ripe.push({ kind: "pick", tree: i });
    return nearest(ripe);
  }
  if (job !== "auto") return null;
  const ripe: Work[] = [];
  const sow: Work[] = [];
  const dry: Work[] = [];
  const goods: Work[] = [];
  const hungry: Work[] = [];
  // the seeds of the plots others are on their way to plant come out of the same purse
  let money = coins;
  f.plots.forEach((p, i) => {
    const crop = taken.has(`plot:${i}`) && plotStage(p, now) === "empty" ? sowable(f, i, money, now) : null;
    if (crop) money -= cropById(crop)?.seedCost ?? 0;
  });
  f.plots.forEach((p, i) => {
    const stage = plotStage(p, now);
    if (stage === "ready") ripe.push({ kind: "harvest", plot: i });
    else if (stage === "empty") {
      const crop = taken.has(`plot:${i}`) ? null : sowable(f, i, money, now);
      if (crop) {
        sow.push({ kind: "plant", plot: i, crop });
        money -= cropById(crop)?.seedCost ?? 0;
      }
    } else if (canWater(f, i, now)) dry.push({ kind: "water", plot: i });
  });
  f.pens.forEach((p, i) => {
    const stage = penStage(p, now);
    if (stage === "ready") goods.push({ kind: "collect", pen: i });
    else if (stage === "hungry" && canFeed(f, i, now)) hungry.push({ kind: "feed", pen: i });
  });
  // one animal at a time, and only once every empty plot has its seed
  const empties = f.pens.flatMap((p, i) => (p.animal ? [] : [i]));
  const buying = empties.some((i) => taken.has(`pen:${i}`));
  const onLand = empties.filter((i) => !f.pens[i].water);
  const inWater = empties.filter((i) => f.pens[i].water);
  const animal = !buying && onLand.length ? animalToBuy(f, money) : null;
  const fish = !buying && inWater.length ? animalToBuy(f, money, true) : null;
  const buy: Work[] = [
    ...(animal ? onLand.map((pen) => ({ kind: "buy" as const, pen, animal })) : []),
    ...(fish ? inWater.map((pen) => ({ kind: "buy" as const, pen, animal: fish })) : []),
  ];
  return nearest([...ripe, ...goods]) ?? nearest(hungry) ?? nearest(sow) ?? nearest(dry) ?? nearest(buy);
}

/** whether a piece of work can still be done (the farm may have changed on the way to it) */
export function canWork(f: FarmState, w: Work, now: number, coins: number): boolean {
  if (w.kind === "harvest") return !!f.plots[w.plot] && plotStage(f.plots[w.plot], now) === "ready";
  if (w.kind === "plant") return canPlant(f, w.plot, w.crop) && coins >= (cropById(w.crop)?.seedCost ?? Infinity);
  if (w.kind === "water") return canWater(f, w.plot, now);
  if (w.kind === "collect") return !!f.pens[w.pen] && penStage(f.pens[w.pen], now) === "ready";
  if (w.kind === "pick") return treeStage(f, w.tree, now) === "ready";
  if (w.kind === "clear") return f.debris.some((d) => d.spot === w.spot);
  if (w.kind === "buy") return canBuyAnimal(f, w.pen, w.animal) && coins >= (animalById(w.animal)?.cost ?? Infinity) + VILLAGE_SPARE;
  return canFeed(f, w.pen, now);
}

/**
 * Does a villager's work: the farm after it, what came of it (goods into the barn; no XP, which is the farmer's
 * own) and the seeds to pay. Watering is not done here: it waits for the learner's answer. Null when it can no
 * longer be done.
 */
export function doWork(
  f: FarmState,
  w: Work,
  now: number,
  coins: number,
): { farm: FarmState; item?: string; qty?: number; cost?: number } | null {
  const r = work(f, w, now, coins);
  // the farm's own rules give the XP to whoever does the work: here it is not the farmer
  return r && { ...r, farm: { ...r.farm, xp: f.xp } };
}
function work(f: FarmState, w: Work, now: number, coins: number): { farm: FarmState; item?: string; qty?: number; cost?: number } | null {
  if (!canWork(f, w, now, coins)) return null;
  if (w.kind === "harvest") {
    const r = harvest(f, w.plot, now);
    return r && { farm: r.farm, item: r.item, qty: r.qty };
  }
  if (w.kind === "plant") return { farm: plant(f, w.plot, w.crop, now), cost: cropById(w.crop)!.seedCost };
  if (w.kind === "collect") {
    const r = collect(f, w.pen, now);
    return r && { farm: r.farm, item: r.item, qty: 1 };
  }
  if (w.kind === "pick") {
    const r = pickTree(f, w.tree, now);
    return r && { farm: r.farm, item: r.item, qty: r.qty };
  }
  if (w.kind === "clear") {
    const r = clearDebris(f, w.spot, now);
    return r && { farm: r.farm, item: r.item, qty: r.qty };
  }
  if (w.kind === "feed") return { farm: feed(f, w.pen, now), item: animalById(f.pens[w.pen].animal!)!.eats };
  if (w.kind === "buy") return { farm: placeAnimal(f, w.pen, w.animal), cost: animalById(w.animal)!.cost };
  return null;
}
