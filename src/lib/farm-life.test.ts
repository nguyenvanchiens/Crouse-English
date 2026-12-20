import { describe, expect, it } from "vitest";
import { PET_TIME } from "@/content/pets";
import { ANIMAL_TIME, addPenTime, canAddPenTime, emptyFarm, levelOf, parseFarm, penTimeLeft, placeAnimal, tickPens, type FarmState } from "./farm";
import { addPetTime, bringBack, buyPet, canAddTime, canBringBack, doTrick, petTimeLeft, setPetOut, tickPets } from "./farm-pets";

const H = 3600_000;
const T = Date.UTC(2026, 11, 20, 8);
const xpFor = (level: number) => {
  let xp = 0;
  while (levelOf(xp) < level) xp += 10;
  return xp;
};
const at = (level: number): FarmState => ({ ...emptyFarm(), xp: xpFor(level) });
const roundTrip = (f: FarmState) => parseFarm(JSON.stringify(f));

describe("a pet's day", () => {
  it("lives one day from when it is bought, ten minutes more for each right answer, never past three days", () => {
    let f = buyPet(at(3), "hamster", "Peanut", T);
    expect(petTimeLeft(f.pets[0], T)).toBe(PET_TIME.start);
    f = addPetTime(f, 0, T, 3);
    expect(f.pets[0].until).toBe(T + 24 * H + 30 * 60_000);
    f = addPetTime(f, 0, T, 10_000);
    expect(f.pets[0].until).toBe(T + PET_TIME.max);
    expect(canAddTime(f.pets[0], T)).toBe(false);
    expect(addPetTime(f, 0, T)).toBe(f);
  });

  it("goes back to the shop when its time is up, and comes home again for its price, name and hearts kept", () => {
    let f = buyPet(at(3), "hamster", "Peanut", T);
    f = doTrick(f, 0, "2026-12-20").farm;
    const love = f.pets[0].love;
    expect(tickPets(f, T + H).farm).toBe(f); // nothing to change yet
    const r = tickPets(f, T + 24 * H);
    expect(r.gone.map((p) => p.name)).toEqual(["Peanut"]);
    f = r.farm;
    expect(f.pets[0].gone).toBe(true);
    expect(f.petOut).toBe(-1);
    // a gone pet does nothing: no walk, no tricks, no time
    expect(setPetOut(f, 0).petOut).toBe(-1);
    expect(doTrick(f, 0, "2026-12-21").farm).toBe(f);
    expect(addPetTime(f, 0, T + 25 * H)).toBe(f);
    expect(canBringBack(f, 0)).toBe(true);
    f = bringBack(f, 0, T + 30 * H);
    expect(f.pets[0]).toMatchObject({ name: "Peanut", love, gone: false, until: T + 30 * H + PET_TIME.start });
    expect(f.petOut).toBe(0);
    expect(canBringBack(f, 0)).toBe(false);
  });

  it("starts the day of a pet from before the clock, and keeps the clock in storage", () => {
    const old = buyPet(at(3), "hamster", "Peanut"); // no time given: from before
    expect(old.pets[0].until).toBe(0);
    const started = tickPets(old, T).farm;
    expect(started.pets[0].until).toBe(T + PET_TIME.start);
    expect(roundTrip(started).pets[0]).toMatchObject({ until: T + PET_TIME.start, gone: false });
    const gone = tickPets(started, T + 99 * H).farm;
    expect(roundTrip(gone).pets[0].gone).toBe(true);
    expect(roundTrip(gone).petOut).toBe(-1);
  });
});

describe("an animal's day", () => {
  it("stays one day from when it is placed, ten minutes more for each right answer, never past three days", () => {
    let f = placeAnimal(at(2), 0, "chicken", T);
    expect(penTimeLeft(f.pens[0], T + H)).toBe(23 * H);
    f = addPenTime(f, 0, T, 2);
    expect(f.pens[0].until).toBe(T + ANIMAL_TIME.start + 20 * 60_000);
    f = addPenTime(f, 0, T, 10_000);
    expect(f.pens[0].until).toBe(T + ANIMAL_TIME.max);
    expect(canAddPenTime(f.pens[0], T)).toBe(false);
    expect(canAddPenTime(emptyFarm().pens[0], T)).toBe(false);
  });

  it("leaves the pen empty when its day is over, its ready product kept in the barn", () => {
    let f = placeAnimal(at(2), 0, "chicken", T);
    f = placeAnimal(f, 1, "chicken", T + H);
    // the first has an egg ready before it leaves, the second is still laying
    f = { ...f, pens: f.pens.map((p, i) => (i === 0 ? { ...p, readyAt: T + 2 * H } : i === 1 ? { ...p, readyAt: T + 30 * H } : p)) };
    const eggs = f.barn.egg ?? 0;
    const r = tickPens(f, T + 24 * H);
    expect(r.gone).toEqual([{ pen: 0, animal: "chicken", item: "egg" }]);
    expect(r.farm.pens[0]).toEqual({ animal: null, readyAt: null });
    expect(r.farm.barn.egg).toBe(eggs + 1);
    expect(r.farm.pens[1].animal).toBe("chicken");
    const later = tickPens(r.farm, T + 25 * H);
    expect(later.gone).toEqual([{ pen: 1, animal: "chicken", item: null }]);
    expect(later.farm.barn.egg).toBe(eggs + 1);
    expect(tickPens(later.farm, T + 26 * H).farm).toBe(later.farm);
  });

  it("starts the day of an animal from before the clock, and keeps the clock in storage", () => {
    const old = placeAnimal(at(2), 0, "chicken");
    expect(penTimeLeft(old.pens[0], T)).toBe(ANIMAL_TIME.start);
    const started = tickPens(old, T).farm;
    expect(started.pens[0].until).toBe(T + ANIMAL_TIME.start);
    expect(roundTrip(started).pens[0].until).toBe(T + ANIMAL_TIME.start);
  });
});
