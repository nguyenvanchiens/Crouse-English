/**
 * The village: houses built by the road, each with a villager who works on the farm, and houses by the orchard,
 * whose villagers pick its fruit. A villager does whatever needs doing on their own (harvests, plants again, feeds,
 * collects; picks the ripe fruit), unless the learner tells them in English to keep to one job, and brings the
 * work's English questions back to the learner: a crop to water waits for the learner to answer its word.
 * Pure functions, like the farm's own rules: seeds are paid by the caller, which says what it can afford.
 */
import { HOUSES, ORCHARD_HOUSES, STREET_HOUSES, TREE_COUNT, VILLAGERS, cropById, animalById, type VillagerJob } from "@/content/farm";
import { canFeed, canPlant, canWater, collect, feed, harvest, levelOf, penStage, pickTree, plant, plotStage, treeStage, type FarmState } from "./farm";

export type HouseRow = "street" | "orchard";
/** a house that can be built next in its row: which (index into HOUSES and VILLAGERS), its price and level */
export interface HouseOffer { i: number; row: HouseRow; price: number; unlock: number; open: boolean }

const rowOf = (row: HouseRow) => (row === "street" ? STREET_HOUSES : ORCHARD_HOUSES);
const builtIn = (f: FarmState, row: HouseRow) => (row === "street" ? f.village.length : f.grove);

/** whether house i (index into HOUSES) has been built */
export function isBuilt(f: FarmState, i: number): boolean {
  const h = HOUSES[i];
  return !!h && rowOf(h.row).indexOf(i) < builtIn(f, h.row);
}
/** the houses built, by index into HOUSES */
export const builtHouses = (f: FarmState): number[] => HOUSES.flatMap((_, i) => (isBuilt(f, i) ? [i] : []));

/** a villager's job: a farm villager's own (whatever needs doing, unless told), the orchard's for its villagers */
export function jobOf(f: FarmState, i: number): VillagerJob {
  if (HOUSES[i]?.row === "orchard") return "fruit";
  return f.village[STREET_HOUSES.indexOf(i)]?.job ?? "auto";
}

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
  return h.row === "street" ? { ...f, village: [...f.village, { job: "auto" }] } : { ...f, grove: f.grove + 1 };
}

/** the learner tells a farm villager (house i) to keep to a job */
export function setJob(f: FarmState, i: number, job: VillagerJob): FarmState {
  const k = STREET_HOUSES.indexOf(i);
  if (k < 0 || !f.village[k] || job === "fruit") return f;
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
  | { kind: "pick"; tree: number };

/** a key for what a piece of work is done to, so two villagers never go for the same thing */
export const workKey = (w: Work) => ("plot" in w ? `plot:${w.plot}` : "pen" in w ? `pen:${w.pen}` : `tree:${w.tree}`);

/** the crop a villager plants on an empty plot: what grew there last, else wheat; only one the farm has unlocked */
export function seedFor(f: FarmState, i: number): string | null {
  const want = f.plots[i]?.last ?? "wheat";
  const c = cropById(want);
  if (c && levelOf(f.xp) >= c.unlock) return c.id;
  return levelOf(f.xp) >= (cropById("wheat")?.unlock ?? 1) ? "wheat" : null;
}

/** the seed a villager can pay for on an empty plot: its own (seedFor), else wheat when that is too dear */
function sowable(f: FarmState, i: number, money: number): string | null {
  for (const id of [seedFor(f, i), "wheat"]) {
    const c = id ? cropById(id) : undefined;
    if (c && canPlant(f, i, c.id) && money >= c.seedCost) return c.id;
  }
  return null;
}

/**
 * Whether the farm's villagers are stuck for seed money: one of them looks after the crops, and an empty plot waits
 * for a seed the coins cannot pay for, not even wheat. The game then tells the learner to go and earn some.
 */
export function outOfSeedMoney(f: FarmState, coins: number, now: number): boolean {
  if (!f.village.some((v) => v.job === "auto" || v.job === "crops")) return false;
  return f.plots.some((p, i) => plotStage(p, now) === "empty" && !!seedFor(f, i) && !sowable(f, i, coins));
}

/**
 * A villager's next piece of work for their job, nearest first to where they stand: the ripe crops, the goods and
 * the ripe fruit first, then the hungry animals, the empty plots (when the seed can be paid for), then the crops to
 * water. `taken` holds what others are doing or what waits for the learner (keys of workKey).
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
  if (job === "fruit") {
    const ripe: Work[] = [];
    for (let i = 0; i < TREE_COUNT; i++) if (treeStage(f, i, now) === "ready") ripe.push({ kind: "pick", tree: i });
    return nearest(ripe);
  }
  const crops = job === "crops" || job === "auto";
  const animals = job === "animals" || job === "auto";
  const ripe: Work[] = [];
  const sow: Work[] = [];
  const dry: Work[] = [];
  const goods: Work[] = [];
  const hungry: Work[] = [];
  if (crops) {
    // the seeds of the plots others are on their way to plant come out of the same purse
    let money = coins;
    f.plots.forEach((p, i) => {
      const crop = taken.has(`plot:${i}`) && plotStage(p, now) === "empty" ? sowable(f, i, money) : null;
      if (crop) money -= cropById(crop)?.seedCost ?? 0;
    });
    f.plots.forEach((p, i) => {
      const stage = plotStage(p, now);
      if (stage === "ready") ripe.push({ kind: "harvest", plot: i });
      else if (stage === "empty") {
        const crop = taken.has(`plot:${i}`) ? null : sowable(f, i, money);
        if (crop) sow.push({ kind: "plant", plot: i, crop });
      } else if (canWater(f, i, now)) dry.push({ kind: "water", plot: i });
    });
  }
  if (animals)
    f.pens.forEach((p, i) => {
      const stage = penStage(p, now);
      if (stage === "ready") goods.push({ kind: "collect", pen: i });
      else if (stage === "hungry" && canFeed(f, i, now)) hungry.push({ kind: "feed", pen: i });
    });
  if (job === "crops") return nearest(ripe) ?? nearest(sow) ?? nearest(dry);
  if (job === "animals") return nearest(goods) ?? nearest(hungry);
  if (job === "auto") return nearest([...ripe, ...goods]) ?? nearest(hungry) ?? nearest(sow) ?? nearest(dry);
  return null;
}

/** whether a piece of work can still be done (the farm may have changed on the way to it) */
export function canWork(f: FarmState, w: Work, now: number, coins: number): boolean {
  if (w.kind === "harvest") return !!f.plots[w.plot] && plotStage(f.plots[w.plot], now) === "ready";
  if (w.kind === "plant") return canPlant(f, w.plot, w.crop) && coins >= (cropById(w.crop)?.seedCost ?? Infinity);
  if (w.kind === "water") return canWater(f, w.plot, now);
  if (w.kind === "collect") return !!f.pens[w.pen] && penStage(f.pens[w.pen], now) === "ready";
  if (w.kind === "pick") return treeStage(f, w.tree, now) === "ready";
  return canFeed(f, w.pen, now);
}

/**
 * Does a villager's work: the farm after it, what came of it (goods into the barn, XP as the farmer's own work
 * gives) and the seeds to pay. Watering is not done here: it waits for the learner's answer. Null when it can no
 * longer be done.
 */
export function doWork(
  f: FarmState,
  w: Work,
  now: number,
  coins: number,
): { farm: FarmState; item?: string; qty?: number; xp?: number; cost?: number } | null {
  if (!canWork(f, w, now, coins)) return null;
  if (w.kind === "harvest") {
    const r = harvest(f, w.plot, now);
    return r && { farm: r.farm, item: r.item, qty: r.qty, xp: r.xp };
  }
  if (w.kind === "plant") return { farm: plant(f, w.plot, w.crop, now), cost: cropById(w.crop)!.seedCost };
  if (w.kind === "collect") {
    const r = collect(f, w.pen, now);
    return r && { farm: r.farm, item: r.item, qty: 1, xp: r.xp };
  }
  if (w.kind === "pick") {
    const r = pickTree(f, w.tree, now);
    return r && { farm: r.farm, item: r.item, qty: r.qty, xp: r.xp };
  }
  if (w.kind === "feed") return { farm: feed(f, w.pen, now), item: animalById(f.pens[w.pen].animal!)!.eats };
  return null;
}
