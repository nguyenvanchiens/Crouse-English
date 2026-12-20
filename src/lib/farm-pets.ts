/**
 * The farm's pets: bought at the pet shop, each with a name; one at a time walks with the farmer (petOut). A trick
 * done on the right English command brings a pet closer to its owner (love, in hearts) and gives the farm a few XP,
 * a few times a day for each pet. Pure, like the farm's other rules: the caller pays for the pet.
 */
import { PETS, PET_LOVE, PET_TIME, petById } from "@/content/pets";
import { levelOf, type FarmState, type OwnedPet } from "./farm";

/** whether a pet of this kind can be bought: one of each, once the farm's level allows it */
export function canBuyPet(f: FarmState, kind: string): boolean {
  const p = petById(kind);
  return !!p && levelOf(f.xp) >= p.unlock && !f.pets.some((x) => x.kind === kind);
}
/** a pet bought and named, walking with the farmer at once, for a day (its clock started at `now`, or on the next visit) */
export function buyPet(f: FarmState, kind: string, name: string, now = 0): FarmState {
  if (!canBuyPet(f, kind)) return f;
  const clean = name.trim().slice(0, 16) || petById(kind)!.names[0];
  return { ...f, pets: [...f.pets, { kind, name: clean, love: 0, day: "", n: 0, until: now ? now + PET_TIME.start : 0, gone: false }], petOut: f.pets.length };
}

/** whether a pet whose time ran out can be brought home again (it is back at the shop) */
export const canBringBack = (f: FarmState, i: number) => !!f.pets[i]?.gone;
/** a pet brought home again (the caller pays its price): a new day with the farmer, its name and hearts kept, walking */
export function bringBack(f: FarmState, i: number, now: number): FarmState {
  if (!canBringBack(f, i)) return f;
  return { ...f, pets: f.pets.map((p, k) => (k === i ? { ...p, gone: false, until: now + PET_TIME.start } : p)), petOut: i };
}
/** the time a pet has left with the farmer (none once it has gone back) */
export const petTimeLeft = (p: OwnedPet, now: number) => (p.gone ? 0 : Math.max(0, p.until - now));
/** whether a pet's time can still grow (it is home, and less than the most ahead) */
export const canAddTime = (p: OwnedPet, now: number) => !p.gone && p.until - now < PET_TIME.max;
/** an English answer given right while playing with a pet: ten more minutes with it, up to three days ahead */
export function addPetTime(f: FarmState, i: number, now: number, n = 1): FarmState {
  const p = f.pets[i];
  if (!p || !canAddTime(p, now)) return f;
  const until = Math.min(now + PET_TIME.max, Math.max(p.until, now) + n * PET_TIME.add);
  return { ...f, pets: f.pets.map((x, k) => (k === i ? { ...x, until } : x)) };
}
/**
 * The pets' clocks on a visit: one never started (from before pets had a time) starts now with a day; one whose
 * time has run out goes back to the shop (and stops walking). Returns the same farm when nothing changed.
 */
export function tickPets(f: FarmState, now: number): { farm: FarmState; gone: OwnedPet[] } {
  const gone: OwnedPet[] = [];
  let changed = false;
  const pets = f.pets.map((p) => {
    if (p.gone) return p;
    if (!p.until) {
      changed = true;
      return { ...p, until: now + PET_TIME.start };
    }
    if (p.until > now) return p;
    changed = true;
    const q = { ...p, gone: true };
    gone.push(q);
    return q;
  });
  if (!changed) return { farm: f, gone };
  const out = f.pets[f.petOut];
  return { farm: { ...f, pets, petOut: out && pets[f.petOut].gone ? -1 : f.petOut }, gone };
}
/** the pet that walks with the farmer: one of the farm's pets, or none (-1) */
export function setPetOut(f: FarmState, i: number): FarmState {
  const next = i >= 0 && i < f.pets.length && !f.pets[i].gone ? i : -1;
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
  if (!p || p.gone || tricksLeft(p, today) <= 0) return { farm: f, rewarded: false, xp: 0 };
  const pet: OwnedPet = { ...p, love: Math.min(PET_LOVE.max, p.love + PET_LOVE.trick), day: today, n: (p.day === today ? p.n : 0) + 1 };
  return { farm: { ...f, xp: f.xp + PET_LOVE.xp, pets: f.pets.map((x, k) => (k === i ? pet : x)) }, rewarded: true, xp: PET_LOVE.xp };
}

export { PETS };
