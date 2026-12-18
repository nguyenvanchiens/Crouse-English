/**
 * The village: houses built by the road, each with a villager who works on the farm. The learner tells a villager
 * their job in English; the villager then does the hands' work (harvests, plants again, feeds, collects) and brings
 * the work's English questions back to the learner: a crop to water waits for the learner to answer its word.
 * Pure functions, like the farm's own rules: seeds are paid by the caller, which says what it can afford.
 */
import { HOUSES, VILLAGERS, cropById, animalById, type VillagerJob } from "@/content/farm";
import { canFeed, canPlant, canWater, collect, feed, harvest, levelOf, penStage, plant, plotStage, type FarmState } from "./farm";

/** the next house that can be built, which villager it brings, and whether the farm's level allows it yet */
export function nextHouse(f: FarmState): { i: number; price: number; unlock: number; open: boolean } | null {
  const i = f.village.length;
  const h = HOUSES[i];
  if (!h) return null;
  return { i, price: h.price, unlock: h.unlock, open: levelOf(f.xp) >= h.unlock };
}

/** builds the next house; its villager moves in with no job yet (resting until told) */
export function buildHouse(f: FarmState): FarmState {
  const h = nextHouse(f);
  if (!h || !h.open) return f;
  return { ...f, village: [...f.village, { job: "rest" }] };
}

export function setJob(f: FarmState, i: number, job: VillagerJob): FarmState {
  if (!f.village[i]) return f;
  return { ...f, village: f.village.map((v, k) => (k === i ? { job } : v)) };
}

export const villagerOf = (i: number) => VILLAGERS[i];

/** what a villager does next, on a plot or a pen */
export type Work =
  | { kind: "harvest"; plot: number }
  | { kind: "plant"; plot: number; crop: string }
  | { kind: "water"; plot: number }
  | { kind: "collect"; pen: number }
  | { kind: "feed"; pen: number };

/** a key for what a piece of work is done to, so two villagers never go for the same thing */
export const workKey = (w: Work) => ("plot" in w ? `plot:${w.plot}` : `pen:${w.pen}`);

/** the crop a villager plants on an empty plot: what grew there last, else wheat; only one the farm has unlocked */
export function seedFor(f: FarmState, i: number): string | null {
  const want = f.plots[i]?.last ?? "wheat";
  const c = cropById(want);
  if (c && levelOf(f.xp) >= c.unlock) return c.id;
  return levelOf(f.xp) >= (cropById("wheat")?.unlock ?? 1) ? "wheat" : null;
}

/**
 * A villager's next piece of work for their job, nearest first to where they stand: the ripe crops and the goods,
 * then the hungry animals and the empty plots (when the seed can be paid for), then the crops to water. `taken`
 * holds what others are doing or what waits for the learner (keys of workKey).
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
  if (job === "crops") {
    const ripe: Work[] = [];
    const sow: Work[] = [];
    const dry: Work[] = [];
    // the seeds of the plots others are on their way to plant come out of the same purse
    let money = coins;
    f.plots.forEach((p, i) => {
      const crop = taken.has(`plot:${i}`) && plotStage(p, now) === "empty" ? seedFor(f, i) : null;
      if (crop) money -= cropById(crop)?.seedCost ?? 0;
    });
    f.plots.forEach((p, i) => {
      const stage = plotStage(p, now);
      if (stage === "ready") ripe.push({ kind: "harvest", plot: i });
      else if (stage === "empty") {
        const crop = seedFor(f, i);
        const c = crop ? cropById(crop) : undefined;
        if (c && canPlant(f, i, c.id) && money >= c.seedCost) sow.push({ kind: "plant", plot: i, crop: c.id });
      } else if (canWater(f, i, now)) dry.push({ kind: "water", plot: i });
    });
    return nearest(ripe) ?? nearest(sow) ?? nearest(dry);
  }
  if (job === "animals") {
    const goods: Work[] = [];
    const hungry: Work[] = [];
    f.pens.forEach((p, i) => {
      const stage = penStage(p, now);
      if (stage === "ready") goods.push({ kind: "collect", pen: i });
      else if (stage === "hungry" && canFeed(f, i, now)) hungry.push({ kind: "feed", pen: i });
    });
    return nearest(goods) ?? nearest(hungry);
  }
  return null;
}

/** whether a piece of work can still be done (the farm may have changed on the way to it) */
export function canWork(f: FarmState, w: Work, now: number, coins: number): boolean {
  if (w.kind === "harvest") return !!f.plots[w.plot] && plotStage(f.plots[w.plot], now) === "ready";
  if (w.kind === "plant") return canPlant(f, w.plot, w.crop) && coins >= (cropById(w.crop)?.seedCost ?? Infinity);
  if (w.kind === "water") return canWater(f, w.plot, now);
  if (w.kind === "collect") return !!f.pens[w.pen] && penStage(f.pens[w.pen], now) === "ready";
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
  if (w.kind === "feed") return { farm: feed(f, w.pen, now), item: animalById(f.pens[w.pen].animal!)!.eats };
  return null;
}
