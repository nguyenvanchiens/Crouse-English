/**
 * The anvil's sums, pure: a weapon's level, the chance and the cost of the next strike, the strike itself (the caller
 * pays its coins), materials added, and a spare weapon broken into stones. See src/content/forge.ts for the rules.
 */
import { TIERS, WEAPONS, type Tier, type WeaponId } from "@/content/battle";
import { BLESSED_TOP, CHARM_BONUS, FAIL_STACK, MAT_MAX, PLUS, PLUS_MAX, PLUS_POWER, SALVAGE, TIER_COINS, type FailCost, type MatId } from "@/content/forge";
import { countOf, type Kit } from "./battle-gear";

export const plusKey = (id: WeaponId, tier: Tier) => `${id}-${tier}`;
/** a weapon's level from the anvil (0 when plain) */
export const plusOf = (k: Kit, id: WeaponId, tier: Tier) => k.plus[plusKey(id, tier)] ?? 0;
/** how much harder a weapon at a level hits: 1 when plain */
export const plusMul = (n: number) => 1 + PLUS_POWER[Math.max(0, Math.min(PLUS_MAX, Math.floor(n)))];

/** what a strike is made with, beyond the stones: a lucky charm, a ward, a blessed stone in place of the stones */
export interface StrikeWith {
  charm?: boolean;
  ward?: boolean;
  blessed?: boolean;
}

/** whether a blessed stone may be used on a weapon at this level */
export const blessedFits = (n: number) => n < BLESSED_TOP;

/** the chance (0 to 1) the next strike lands, and how it is made up */
export function chanceOf(k: Kit, id: WeaponId, tier: Tier, w: StrikeWith = {}) {
  const n = plusOf(k, id, tier);
  if (n >= PLUS_MAX) return { total: 0, base: 0, charm: 0, stack: 0, sure: false };
  if (w.blessed && blessedFits(n)) return { total: 1, base: PLUS[n].rate, charm: 0, stack: 0, sure: true };
  const base = PLUS[n].rate;
  const charm = w.charm ? CHARM_BONUS : 0;
  const stack = k.stack * FAIL_STACK.step;
  return { total: Math.min(1, base + charm + stack), base, charm, stack, sure: false };
}

/** what the next strike takes: stones (none with a blessed stone) and coins; and what a failure would cost */
export function costOf(k: Kit, id: WeaponId, tier: Tier, w: StrikeWith = {}) {
  const n = plusOf(k, id, tier);
  if (n >= PLUS_MAX) return null;
  const step = PLUS[n];
  const blessed = !!w.blessed && blessedFits(n);
  return { stones: blessed ? 0 : step.stones, coins: step.coins * TIER_COINS[tier], fail: (w.ward ? "keep" : step.fail) as FailCost };
}

export type StrikeBlock = "none" | "max" | "stones" | "charm" | "ward" | "blessed" | "blessedTop" | "coins";
/** why a strike cannot be made now, or null when it can */
export function strikeBlock(k: Kit, id: WeaponId, tier: Tier, w: StrikeWith, coins: number): StrikeBlock | null {
  if (countOf(k.gear, id, tier) <= 0) return "none";
  const cost = costOf(k, id, tier, w);
  if (!cost) return "max";
  if (w.blessed && !blessedFits(plusOf(k, id, tier))) return "blessedTop";
  if (w.blessed && k.mats.blessed <= 0) return "blessed";
  if (k.mats.stone < cost.stones) return "stones";
  if (w.charm && k.mats.charm <= 0) return "charm";
  if (w.ward && k.mats.ward <= 0) return "ward";
  if (coins < cost.coins) return "coins";
  return null;
}

/** a strike's outcome: the kit after, whether it landed, the levels before and after, the coins to pay */
export interface Strike {
  kit: Kit;
  ok: boolean;
  from: number;
  to: number;
  coins: number;
  /** the chance it had */
  chance: number;
}

/**
 * A strike at the anvil (check strikeBlock first; null when it cannot be made). The materials are used up whatever
 * happens; landed, the weapon goes up a level and the failures in a row are forgotten; failed, the weapon keeps its
 * level, or goes down one or two (never with a ward), and the next strike is a little surer.
 */
export function strike(k: Kit, id: WeaponId, tier: Tier, w: StrikeWith, coins: number, rng: () => number): Strike | null {
  if (strikeBlock(k, id, tier, w, coins)) return null;
  const from = plusOf(k, id, tier);
  const cost = costOf(k, id, tier, w)!;
  const chance = chanceOf(k, id, tier, w);
  const blessed = !!w.blessed && blessedFits(from);
  const mats = {
    ...k.mats,
    stone: k.mats.stone - cost.stones,
    blessed: k.mats.blessed - (blessed ? 1 : 0),
    charm: k.mats.charm - (w.charm && !blessed ? 1 : 0),
    ward: k.mats.ward - (w.ward && !blessed ? 1 : 0),
  };
  const ok = chance.sure || rng() < chance.total;
  const to = ok ? from + 1 : cost.fail === "crack" ? Math.max(0, from - 2) : cost.fail === "down" ? Math.max(0, from - 1) : from;
  const plus = { ...k.plus };
  if (to > 0) plus[plusKey(id, tier)] = to;
  else delete plus[plusKey(id, tier)];
  const stack = ok ? 0 : Math.min(FAIL_STACK.max, k.stack + 1);
  return { kit: { ...k, mats, plus, stack }, ok, from, to, coins: cost.coins, chance: chance.total };
}

/** materials added (bought, or picked up), up to the most kept */
export function addMats(k: Kit, id: MatId, n: number): Kit {
  return { ...k, mats: { ...k.mats, [id]: Math.max(0, Math.min(MAT_MAX, k.mats[id] + n)) } };
}

/** how many weapons there are in all */
const weaponsIn = (k: Kit) => WEAPONS.reduce((sum, w) => sum + TIERS.reduce((s, t) => s + countOf(k.gear, w.id, t), 0), 0);
/** whether one of a weapon can be broken into stones: one there is, not the last of the one in hand, not the last weapon */
export function canSalvage(k: Kit, id: WeaponId, tier: Tier) {
  const n = countOf(k.gear, id, tier);
  if (n <= 0 || weaponsIn(k) <= 1) return false;
  return !(k.weapon === id && k.tier === tier && n <= 1);
}
/** one of a weapon broken into stones; its level goes with the last of it */
export function salvage(k: Kit, id: WeaponId, tier: Tier): Kit {
  if (!canSalvage(k, id, tier)) return k;
  const row = [...k.gear[id]] as [number, number, number];
  row[tier - 1] -= 1;
  const plus = { ...k.plus };
  if (row[tier - 1] <= 0) delete plus[plusKey(id, tier)];
  return addMats({ ...k, gear: { ...k.gear, [id]: row }, plus }, "stone", SALVAGE[tier]);
}
