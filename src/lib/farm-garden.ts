/**
 * The garden grows on its own: every while (GARDEN.everyMin) a weed, a branch, a rock or a sapling comes up on a
 * free spot of the grass, up to GARDEN.max at once, and the time away is caught up on the next visit. A farm whose
 * garden has not begun yet starts with a few things, a grown tree among them. Pure: the caller gives the clock and
 * the dice.
 */
import { GARDEN } from "@/content/farm";
import type { Debris, FarmState } from "./farm";
import { DEBRIS_SPOTS, debrisSpotFree } from "./farm-world";
import type { Rng } from "./test-draw";

const MIN = 60_000;
const KINDS = Object.entries(GARDEN.weights) as [Debris["kind"], number][];
const TOTAL = KINDS.reduce((n, [, w]) => n + w, 0);

/** a kind, by its weight */
function pickKind(rng: Rng): Debris["kind"] {
  let r = rng() * TOTAL;
  for (const [k, w] of KINDS) {
    r -= w;
    if (r < 0) return k;
  }
  return KINDS[0][0];
}
/** the wait before the next thing comes up */
const waitMs = (rng: Rng) => (GARDEN.everyMin[0] + rng() * (GARDEN.everyMin[1] - GARDEN.everyMin[0])) * MIN;

/** the spots free for something new: open ground with nothing on it yet */
export function freeSpots(f: FarmState): number[] {
  const used = new Set(f.debris.map((d) => d.spot));
  return DEBRIS_SPOTS.flatMap((_, i) => (!used.has(i) && debrisSpotFree(f, i) ? [i] : []));
}

/**
 * The garden brought up to now: what was left under a plot or a pen bought since is gone, and what came up while
 * the learner was away is added (one thing each wait, at the time it came up), never more than GARDEN.max. The
 * same farm when nothing changed.
 */
export function growGarden(f: FarmState, now: number, rng: Rng): FarmState {
  let debris = f.debris.filter((d) => d.spot < DEBRIS_SPOTS.length && debrisSpotFree(f, d.spot));
  let at = f.debrisAt;
  let changed = debris.length !== f.debris.length;
  const add = (when: number, kind: Debris["kind"] = pickKind(rng)) => {
    const free = freeSpots({ ...f, debris });
    if (!free.length) return false;
    debris = [...debris, { spot: free[Math.floor(rng() * free.length)], kind, at: when, hits: 0 }];
    changed = true;
    return true;
  };
  if (!at) {
    // the first visit with a garden: a few things already there, one sapling grown into a tree
    add(now - GARDEN.treeHours * 60 * MIN - MIN, "sapling");
    for (let k = 1; k < GARDEN.start; k++) add(now - k * MIN);
    at = now + waitMs(rng);
    changed = true;
  }
  while (at <= now) {
    if (debris.length >= GARDEN.max) {
      // full: the next thing comes up a wait after there is room again
      at = now + waitMs(rng);
      break;
    }
    add(at);
    at += waitMs(rng);
  }
  if (at !== f.debrisAt) changed = true;
  return changed ? { ...f, debris, debrisAt: at } : f;
}
