import { describe, expect, it } from "vitest";
import { MONSTERS, STAGES, TOWER } from "@/content/battle";
import { TOWER_BOSSES, newBattle, power, step, towerBonus, towerBosses, towerChest, towerHp, towerKinds, towerStage, towerStarts, towerTraits, type Battle } from "./battle";

const dice = (seed = 1) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};
/** every monster on the floor felled at once, then one step to end the floor */
const winFloor = (b: Battle, rng: () => number) => {
  b.queue = [];
  b.mobs = [];
  step(b, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, rng);
};

describe("the Boss Tower", () => {
  it("climbs through every stage's bosses in order, then round again, with two on each tenth floor", () => {
    expect(TOWER_BOSSES).toHaveLength(STAGES.length * 2);
    expect(towerBosses(1)).toEqual(["golem"]);
    expect(towerBosses(2)).toEqual(["kingslime"]);
    expect(towerBosses(14)).toEqual(["blackdragon"]);
    expect(towerBosses(15)).toEqual(["golem"]);
    expect(towerBosses(10)).toEqual([TOWER_BOSSES[9], TOWER_BOSSES[10]]);
    expect(towerStage(1)).toBe("wood");
    expect(towerStage(3)).toBe("ice");
    expect(towerStage(14)).toBe("castle");
    for (let f = 1; f <= 60; f++) {
      const kinds = towerKinds(f);
      expect(kinds.filter((k) => MONSTERS[k].boss)).toEqual(towerBosses(f));
      // the boss's own stage's monsters at its side
      for (const k of kinds.filter((x) => !MONSTERS[x].boss)) expect(STAGES.find((s) => s.id === towerStage(f))!.pool).toContain(k);
    }
  });

  it("grows harder floor by floor, and gives bosses traits from floor 6 (two from 21)", () => {
    for (let f = 1; f < 80; f++) expect(towerHp(f + 1)).toBeGreaterThan(towerHp(f));
    expect(towerHp(10, true)).toBeLessThan(towerHp(10));
    expect(towerTraits(TOWER.traitFrom - 1)).toEqual([]);
    expect(towerTraits(TOWER.traitFrom)).toHaveLength(1);
    for (let f = TOWER.twoTraitsFrom; f < 80; f++) {
      const t = towerTraits(f);
      expect(t).toHaveLength(2);
      expect(new Set(t).size).toBe(2);
    }
  });

  it("starts from the bottom or the floor after any fifth one passed", () => {
    expect(towerStarts(0)).toEqual([1]);
    expect(towerStarts(4)).toEqual([1]);
    expect(towerStarts(5)).toEqual([1, 6]);
    expect(towerStarts(12)).toEqual([1, 6, 11]);
  });

  it("puts a climb on its floor's stage, with its bosses and their traits, and no elites", () => {
    const rng = dice(4);
    const b = newBattle(rng, { tower: 21, towerBest: 20 });
    expect(b.tower).toBe(true);
    expect(b.endless).toBe(false);
    expect(b.wave).toBe(21);
    expect(b.stage).toBe(towerStage(21));
    expect(b.traits).toEqual(towerTraits(21));
    expect(b.queue.map((q) => q.kind)).toEqual(towerKinds(21));
    expect(b.queue.some((q) => q.elite)).toBe(false);
  });

  it("makes the boss as strong as its floor and traits say", () => {
    const rng = dice(5);
    const b = newBattle(rng, { tower: 6 });
    for (let k = 0; k < 200 && !b.mobs.some((m) => MONSTERS[m.kind].boss); k++) step(b, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, rng);
    const boss = b.mobs.find((m) => MONSTERS[m.kind].boss)!;
    expect(boss.kind).toBe(towerBosses(6)[0]);
    const armored = b.traits.includes("armored");
    expect(boss.maxHp).toBe(Math.round(towerHp(6) * (armored ? 1.5 : 1)));
    expect(power(b, boss)).toBeGreaterThan(MONSTERS[boss.kind].dmg);
  });

  it("pays a floor's coins and chest only the first time it is won, rests the farmer, and climbs on", () => {
    const rng = dice(6);
    const fresh = newBattle(rng, { tower: 5, towerBest: 4 });
    fresh.hero.hp = 10;
    fresh.hero.mp = 0;
    winFloor(fresh, rng);
    expect(fresh.phase).toBe("rune");
    expect(towerChest(5)).toBe(true);
    const ev = fresh.events.find((e) => e.type === "floor");
    expect(ev).toEqual({ type: "floor", floor: 5, bonus: towerBonus(5), chest: true });
    expect(fresh.events.some((e) => e.type === "chest")).toBe(true);
    expect(fresh.hero.hp).toBeGreaterThan(10);
    expect(fresh.hero.mp).toBe(fresh.hero.maxMp);

    const again = newBattle(rng, { tower: 5, towerBest: 9 });
    const coins = again.coins;
    winFloor(again, rng);
    expect(again.events.find((e) => e.type === "floor")).toEqual({ type: "floor", floor: 5, bonus: 0, chest: false });
    expect(again.coins).toBe(coins);
    // the tower never ends in a win: there is always a floor above
    const top = newBattle(rng, { tower: 10, towerBest: 0 });
    winFloor(top, rng);
    expect(top.phase).toBe("rune");
  });
});

describe("the tower's English", () => {
  it("names a floor's bosses with their traits, as English puts adjectives", async () => {
    const { towerCall, towerName } = await import("./battle");
    expect(towerCall(1).en).toBe("Floor 1: a golem!");
    expect(towerName("frostgiant", ["swift", "furious"])).toBe("swift, furious frost giant");
    const ten = towerCall(10);
    expect(ten.en).toMatch(/^Floor 10: an? .+ and an? .+!$/);
    expect(towerCall(6).en).toMatch(/^Floor 6: an? (swift|armored|furious|crowded) /);
    expect(towerCall(1).vi).toBe("Tầng 1: người đá");
  });
});
