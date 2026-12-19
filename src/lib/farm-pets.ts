/**
 * The farm's pets: bought at the pet shop, each with a name; one at a time walks with the farmer (petOut). A trick
 * done on the right English command brings a pet closer to its owner (love, in hearts) and gives the farm a few XP,
 * a few times a day for each pet. Pure, like the farm's other rules: the caller pays for the pet.
 */
import { PETS, PET_LOVE, petById } from "@/content/pets";
import { levelOf, type FarmState, type OwnedPet } from "./farm";

/** whether a pet of this kind can be bought: one of each, once the farm's level allows it */
export function canBuyPet(f: FarmState, kind: string): boolean {
  const p = petById(kind);
  return !!p && levelOf(f.xp) >= p.unlock && !f.pets.some((x) => x.kind === kind);
}
/** a pet bought and named, walking with the farmer at once */
export function buyPet(f: FarmState, kind: string, name: string): FarmState {
  if (!canBuyPet(f, kind)) return f;
  const clean = name.trim().slice(0, 16) || petById(kind)!.names[0];
  return { ...f, pets: [...f.pets, { kind, name: clean, love: 0, day: "", n: 0 }], petOut: f.pets.length };
}
/** the pet that walks with the farmer: one of the farm's pets, or none (-1) */
export function setPetOut(f: FarmState, i: number): FarmState {
  const next = i >= 0 && i < f.pets.length ? i : -1;
  return next === f.petOut ? f : { ...f, petOut: next };
}
/** the pet walking with the farmer, if any */
export const petOut = (f: FarmState): OwnedPet | null => f.pets[f.petOut] ?? null;
/** a pet's hearts, out of PET_LOVE.max / PET_LOVE.heart */
export const heartsOf = (p: OwnedPet) => Math.floor(p.love / PET_LOVE.heart);
/** how many more tricks today bring a pet closer */
export const tricksLeft = (p: OwnedPet, today: string) => PET_LOVE.perDay - (p.day === today ? p.n : 0);

/**
 * A trick done on the right command: the pet likes its owner more and the farm gets XP, while it still counts today
 * (rewarded); otherwise the same farm. -1 or a pet that is not there: the same farm.
 */
export function doTrick(f: FarmState, i: number, today: string): { farm: FarmState; rewarded: boolean; xp: number } {
  const p = f.pets[i];
  if (!p || tricksLeft(p, today) <= 0) return { farm: f, rewarded: false, xp: 0 };
  const pet: OwnedPet = { ...p, love: Math.min(PET_LOVE.max, p.love + PET_LOVE.trick), day: today, n: (p.day === today ? p.n : 0) + 1 };
  return { farm: { ...f, xp: f.xp + PET_LOVE.xp, pets: f.pets.map((x, k) => (k === i ? pet : x)) }, rewarded: true, xp: PET_LOVE.xp };
}

export { PETS };
