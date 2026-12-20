import { describe, expect, it } from "vitest";
import { PETS, PET_LOVE, petById } from "@/content/pets";
import { emptyFarm, levelOf, ownedWords, parseFarm, type FarmState } from "./farm";
import { buyPet, canBuyPet, doTrick, heartsOf, petOut, setPetOut, tricksLeft } from "./farm-pets";
import { PET_SHOP_SPOT, findPath, moveFeet, petObject, signposts, solids, START, worldObjects, WORLD_H, WORLD_W } from "./farm-world";
import { notebookWord } from "@/content/farm-talk";

const xpFor = (level: number) => {
  let xp = 0;
  while (levelOf(xp) < level) xp += 10;
  return xp;
};
const at = (level: number): FarmState => ({ ...emptyFarm(), xp: xpFor(level) });

describe("the pets", () => {
  it("are six, each with names to pick from, a praise and commands that differ", () => {
    expect(PETS).toHaveLength(6);
    for (const p of PETS) {
      expect(p.names.length).toBeGreaterThanOrEqual(4);
      expect(new Set(p.tricks.map((t) => t.en)).size).toBe(p.tricks.length);
      for (const t of p.tricks) expect(t.vi).toContain("{name}");
      expect(notebookWord(`pet:${p.id}`)?.en).toBe(p.en);
    }
  });

  it("are bought one of each, once the level allows, and the new one walks with the farmer", () => {
    const f = at(1);
    expect(canBuyPet(f, "dog")).toBe(false); // level 2
    expect(canBuyPet(f, "nope")).toBe(false);
    const a = buyPet(f, "hamster", "  Peanut ");
    expect(a.pets).toEqual([{ kind: "hamster", name: "Peanut", love: 0, day: "", n: 0, until: 0, gone: false }]);
    expect(petOut(a)?.name).toBe("Peanut");
    expect(buyPet(a, "hamster", "Again")).toBe(a);
    const b = buyPet({ ...a, xp: xpFor(2) }, "dog", "");
    expect(b.pets[1].name).toBe(petById("dog")!.names[0]);
    expect(b.petOut).toBe(1);
    expect(ownedWords(b)).toEqual(expect.arrayContaining(["pet:hamster", "pet:dog"]));
  });

  it("walk one at a time, or stay home", () => {
    const f = buyPet(buyPet(at(2), "cat", "Luna"), "rabbit", "Hazel");
    expect(setPetOut(f, 0).petOut).toBe(0);
    expect(setPetOut(f, -1).petOut).toBe(-1);
    expect(setPetOut(f, 9).petOut).toBe(-1);
    expect(setPetOut(f, 1)).toBe(f);
  });

  it("grow fond of their owner with each trick, a few a day, with XP for the farm", () => {
    let f = buyPet(at(1), "rabbit", "Clover");
    const xp = f.xp;
    for (let k = 0; k < PET_LOVE.perDay; k++) {
      const r = doTrick(f, 0, "2026-12-19");
      expect(r.rewarded).toBe(true);
      f = r.farm;
    }
    expect(f.pets[0].love).toBe(PET_LOVE.trick * PET_LOVE.perDay);
    expect(f.xp).toBe(xp + PET_LOVE.xp * PET_LOVE.perDay);
    expect(tricksLeft(f.pets[0], "2026-12-19")).toBe(0);
    expect(doTrick(f, 0, "2026-12-19")).toEqual({ farm: f, rewarded: false, xp: 0 });
    // a new day counts again
    expect(tricksLeft(f.pets[0], "2026-12-20")).toBe(PET_LOVE.perDay);
    expect(doTrick(f, 0, "2026-12-20").rewarded).toBe(true);
    expect(heartsOf({ ...f.pets[0], love: 45 })).toBe(2);
    expect(doTrick(f, 5, "2026-12-20").farm).toBe(f);
  });

  it("are kept in storage, and what makes no sense is dropped", () => {
    const f = buyPet(buyPet(at(2), "dog", "Buddy"), "cat", "Luna");
    const back = parseFarm(JSON.stringify(f));
    expect(back.pets).toEqual(f.pets);
    expect(back.petOut).toBe(1);
    const odd = parseFarm(JSON.stringify({ ...f, pets: [{ kind: "dragon" }, { kind: "dog", name: "", love: 999, n: 50 }, { kind: "dog", name: "Twice" }], petOut: 4 }));
    expect(odd.pets).toEqual([{ kind: "dog", name: "Buddy", love: PET_LOVE.max, day: "", n: PET_LOVE.perDay, until: 0, gone: false }]);
    expect(odd.petOut).toBe(-1);
    expect(parseFarm(JSON.stringify({ version: 1 })).pets).toEqual([]);
  });
});

describe("the pet shop on the map", () => {
  it("stands by the road, reached from the start, with its sign, clear of the track", () => {
    const walls = solids([], true);
    expect(moveFeet(PET_SHOP_SPOT.x, PET_SHOP_SPOT.y, 0, 0, walls)).toEqual(PET_SHOP_SPOT);
    expect(findPath(START, PET_SHOP_SPOT, walls, { w: WORLD_W, h: WORLD_H })).not.toBeNull();
    expect(worldObjects(emptyFarm()).some((o) => o.kind === "petshop")).toBe(true);
    expect(signposts(emptyFarm()).some((s) => s.title === "Pet Shop")).toBe(true);
    const pet = petObject(100, 100);
    expect(pet.hit!.y + pet.hit!.h).toBeGreaterThanOrEqual(100);
  });
});
