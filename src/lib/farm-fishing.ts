/**
 * A trip to the jetty, played out on the map: cast, watch the float while a fish's shadow comes round, strike
 * when it goes under, then hear a word and pick it to land the fish; the quicker the pick, the bigger the fish.
 * The timing and the sums are here; the drawing is the map's and the words are the game's.
 */
import type { Fish } from "@/content/farm";
import { FISH_SPOT, LAKE } from "./farm-world";
import type { Cast } from "./farm-quests";
import type { Rng } from "./test-draw";

export type FishPhase = "cast" | "wait" | "bite" | "hooked" | "reel" | "show" | "lost";

export interface FishTrip {
  /** one per cast, so a timer left from an earlier cast does nothing */
  id: number;
  phase: FishPhase;
  /** when the phase began, on the page's clock (performance.now) */
  since: number;
  /** where the float lands, in map pixels */
  bob: { x: number; y: number };
  /** where the fish's shadow sets off from, towards the float */
  from: { x: number; y: number };
  /** when it bites, on the page's clock */
  biteAt: number;
  /** on the line: the word to hear and the choices; and when the line gives */
  cast?: Cast;
  ends?: number;
  /** landed */
  fish?: Fish;
  size?: number;
  record?: boolean;
  first?: boolean;
  /** got away: too slow to strike, the wrong word, or too long on the line */
  why?: "slow" | "wrong" | "time";
  picked?: string;
}

/** the swing of the rod until the float lands */
export const CAST_MS = 450;
/** after the float goes under, this long to strike */
export const HOOK_MS = 2000;
/** this long on the line to pick the word before it breaks */
export const FIGHT_MS = 15000;
/** the fish's flight from the water to the farmer's hands */
export const REEL_MS = 900;
/** the shadow is seen this long before the bite */
export const SHADOW_MS = 2400;

/** a point in the lake's water (inside its oval, clear of the shore) */
function inWater(x: number, y: number) {
  const cx = LAKE.x + LAKE.w / 2;
  const cy = LAKE.y + LAKE.h / 2 + 2;
  return ((x - cx) / (LAKE.w / 2 - 8)) ** 2 + ((y - cy) / (LAKE.h / 2 - 5)) ** 2 <= 1;
}

/** Where the float lands (a little ahead of the jetty), where the fish comes from, and when it bites. */
export function planCast(rng: Rng, now: number): Pick<FishTrip, "bob" | "from" | "biteAt"> {
  const bob = { x: Math.round(FISH_SPOT.x + (rng() - 0.5) * 24), y: Math.round(FISH_SPOT.y + 13 + rng() * 4) };
  let from = { x: bob.x - 30, y: bob.y };
  for (let k = 0; k < 12; k++) {
    const a = rng() * Math.PI * 2;
    const p = { x: Math.round(bob.x + Math.cos(a) * 34), y: Math.round(bob.y + Math.sin(a) * 9) };
    if (inWater(p.x, p.y)) {
      from = p;
      break;
    }
  }
  return { bob, from, biteAt: now + CAST_MS + 1800 + rng() * 2600 };
}

/**
 * How big a landed fish is, in centimetres: within its kind's sizes, bigger the more line was left (a quick,
 * sure pick), with a little luck on top.
 */
export function fishSize(fish: Fish, left: number, rng: Rng): number {
  const q = Math.min(1, Math.max(0, left));
  const [lo, hi] = fish.cm;
  return Math.round(lo + (hi - lo) * (0.65 * q + 0.35 * rng()));
}
