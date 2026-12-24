/**
 * The farmer's gear for the Monster Wood, kept from run to run: how many of each weapon at each tier, the one taken
 * into the wood, and the potions carried. Two of a weapon at one tier forge into one of the next. Pure: the caller
 * pays the forge's prices.
 */
import { ARMORS, KITS, POTION_MAX, RINGS, SKILL_MAX, TIERS, WEAPONS, type ArmorId, type PotionId, type RingId, type SkillId, type Tier, type WeaponId } from "@/content/battle";
import { FAIL_STACK, MAT_IDS, MAT_MAX, PLUS_MAX, type MatId } from "@/content/forge";
import { parseHero, startHero, type Hero } from "./hero-gear";

/** per weapon, how many at the first, second and third tier */
export type Gear = Record<WeaponId, [number, number, number]>;
/** with the hunter's own gear and stat points (the bag, what is worn, the attributes) */
export interface Kit extends Hero {
  gear: Gear;
  /** the weapon taken into the wood, and its tier */
  weapon: WeaponId;
  tier: Tier;
  potions: Record<PotionId, number>;
  /** each skill's level (1 when never raised) */
  skills: Partial<Record<SkillId, number>>;
  /** armour and rings bought, and the one of each worn (null for none) */
  armors: ArmorId[];
  armor: ArmorId | null;
  rings: RingId[];
  ring: RingId | null;
  /** each weapon's level from the anvil (+1 to +10), by "<weapon>-<tier>"; none when plain */
  plus: Partial<Record<string, number>>;
  /** the anvil's materials kept */
  mats: Record<MatId, number>;
  /** failures at the anvil in a row (each makes the next strike surer) */
  stack: number;
}

export const emptyGear = (): Gear => Object.fromEntries(WEAPONS.map((w) => [w.id, [0, 0, 0]])) as unknown as Gear;
export const startKit = (): Kit => {
  const gear = emptyGear();
  gear.sword[0] = 1;
  return { gear, weapon: "sword", tier: 1, potions: { hp: 0, mp: 0 }, skills: {}, armors: [], armor: null, rings: [], ring: null, plus: {}, mats: { stone: 0, charm: 0, ward: 0, blessed: 0 }, stack: 0, ...startHero() };
};

export const countOf = (g: Gear, id: WeaponId, tier: Tier) => g[id][tier - 1];
/** whether any of a weapon is in the armory */
export const hasWeapon = (g: Gear, id: WeaponId) => g[id].some((n) => n > 0);
/** the best tier of a weapon in the armory, or 0 */
export const bestTier = (g: Gear, id: WeaponId): Tier | 0 => ([3, 2, 1] as Tier[]).find((t) => countOf(g, id, t) > 0) ?? 0;

/** a weapon added (bought, or found in a chest) */
export function addWeapon(k: Kit, id: WeaponId, tier: Tier = 1): Kit {
  const row = [...k.gear[id]] as [number, number, number];
  row[tier - 1] += 1;
  return { ...k, gear: { ...k.gear, [id]: row } };
}

/** whether two of a weapon at a tier can be forged into one of the next */
export const canMerge = (k: Kit, id: WeaponId, tier: Tier) => tier < 3 && countOf(k.gear, id, tier) >= 2;
/** two of a weapon forged into one of the next tier; taken in hand at once when it was the one in hand */
export function merge(k: Kit, id: WeaponId, tier: Tier): Kit {
  if (!canMerge(k, id, tier)) return k;
  const row = [...k.gear[id]] as [number, number, number];
  row[tier - 1] -= 2;
  row[tier as 1 | 2] += 1;
  const next: Kit = { ...k, gear: { ...k.gear, [id]: row } };
  // the forged one is taken in hand when it was this weapon in hand, or when the one in hand is gone
  if (k.weapon === id && (k.tier === tier || row[k.tier - 1] <= 0)) return { ...next, tier: (tier + 1) as Tier };
  return next;
}

/** a weapon taken in hand, if it is in the armory */
export function choose(k: Kit, id: WeaponId, tier: Tier): Kit {
  return countOf(k.gear, id, tier) > 0 ? { ...k, weapon: id, tier } : k;
}

export const canAddPotion = (k: Kit, id: PotionId) => k.potions[id] < POTION_MAX;
export function addPotion(k: Kit, id: PotionId): Kit {
  return canAddPotion(k, id) ? { ...k, potions: { ...k.potions, [id]: k.potions[id] + 1 } } : k;
}
/** a skill's level */
export const skillLevel = (k: Kit, id: SkillId) => k.skills[id] ?? 1;
/** whether a skill can be raised a level (it is not at the top) */
export const canLevel = (k: Kit, id: SkillId) => skillLevel(k, id) < SKILL_MAX;
/** a skill a level up */
export function levelUp(k: Kit, id: SkillId): Kit {
  return canLevel(k, id) ? { ...k, skills: { ...k.skills, [id]: skillLevel(k, id) + 1 } } : k;
}
/** armour or a ring bought: kept, and worn at once */
export function addArmor(k: Kit, id: ArmorId): Kit {
  return k.armors.includes(id) ? k : { ...k, armors: [...k.armors, id], armor: id };
}
export function addRing(k: Kit, id: RingId): Kit {
  return k.rings.includes(id) ? k : { ...k, rings: [...k.rings, id], ring: id };
}
/** armour or a ring worn (one that is owned), or taken off (null) */
export function wearArmor(k: Kit, id: ArmorId | null): Kit {
  return id === null || k.armors.includes(id) ? { ...k, armor: id } : k;
}
export function wearRing(k: Kit, id: RingId | null): Kit {
  return id === null || k.rings.includes(id) ? { ...k, ring: id } : k;
}
/** the potions left after a run */
export const withPotions = (k: Kit, potions: Record<PotionId, number>): Kit => ({ ...k, potions: { hp: Math.max(0, potions.hp), mp: Math.max(0, potions.mp) } });

/**
 * The kit from storage. Before tiers, the record kept a list of the weapons found: each becomes one of the first
 * tier. Whatever makes no sense is dropped; the farmer always has a wooden sword to fall back on.
 */
export function parseKit(v: unknown): Kit {
  const k = startKit();
  if (typeof v !== "object" || v === null) return k;
  const o = v as Record<string, unknown>;
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.min(99, Math.floor(x))) : 0);
  const isId = (x: unknown): x is WeaponId => WEAPONS.some((w) => w.id === x);
  if (typeof o.gear === "object" && o.gear !== null) {
    for (const w of WEAPONS) {
      const row = (o.gear as Record<string, unknown>)[w.id];
      if (Array.isArray(row)) k.gear[w.id] = [n(row[0]), n(row[1]), n(row[2])];
    }
  } else if (Array.isArray(o.weapons)) {
    for (const id of o.weapons) if (isId(id)) k.gear[id][0] = Math.max(1, k.gear[id][0]);
  }
  if (!WEAPONS.some((w) => hasWeapon(k.gear, w.id))) k.gear.sword[0] = 1;
  const tier = TIERS.includes(o.tier as Tier) ? (o.tier as Tier) : 1;
  if (isId(o.weapon) && countOf(k.gear, o.weapon, tier) > 0) {
    k.weapon = o.weapon;
    k.tier = tier;
  } else {
    // the best of what there is
    const id = isId(o.weapon) && hasWeapon(k.gear, o.weapon) ? o.weapon : WEAPONS.find((w) => hasWeapon(k.gear, w.id))!.id;
    k.weapon = id;
    k.tier = bestTier(k.gear, id) || 1;
  }
  if (typeof o.skills === "object" && o.skills !== null) {
    const sk = o.skills as Record<string, unknown>;
    for (const id of Object.values(KITS).flat()) {
      const lv = Math.min(SKILL_MAX, n(sk[id]));
      if (lv > 1) k.skills[id] = lv;
    }
  }
  const armors = Array.isArray(o.armors) ? ARMORS.filter((a) => (o.armors as unknown[]).includes(a.id)).map((a) => a.id) : [];
  const rings = Array.isArray(o.rings) ? RINGS.filter((r) => (o.rings as unknown[]).includes(r.id)).map((r) => r.id) : [];
  k.armors = armors;
  k.rings = rings;
  k.armor = armors.includes(o.armor as ArmorId) ? (o.armor as ArmorId) : null;
  k.ring = rings.includes(o.ring as RingId) ? (o.ring as RingId) : null;
  if (typeof o.potions === "object" && o.potions !== null) {
    const p = o.potions as Record<string, unknown>;
    k.potions = { hp: Math.min(POTION_MAX, n(p.hp)), mp: Math.min(POTION_MAX, n(p.mp)) };
  }
  // the anvil's: levels of weapons there are, the materials, the failures in a row
  if (typeof o.plus === "object" && o.plus !== null) {
    for (const [key, v] of Object.entries(o.plus as Record<string, unknown>)) {
      const [id, t] = key.split("-");
      const lv = Math.min(PLUS_MAX, n(v));
      if (isId(id) && TIERS.includes(Number(t) as Tier) && countOf(k.gear, id, Number(t) as Tier) > 0 && lv > 0) k.plus[key] = lv;
    }
  }
  if (typeof o.mats === "object" && o.mats !== null) {
    const m = o.mats as Record<string, unknown>;
    for (const id of MAT_IDS) k.mats[id] = Math.min(MAT_MAX, typeof m[id] === "number" && Number.isFinite(m[id]) ? Math.max(0, Math.floor(m[id] as number)) : 0);
  }
  k.stack = Math.min(FAIL_STACK.max, n(o.stack));
  return { ...k, ...parseHero(o) };
}
