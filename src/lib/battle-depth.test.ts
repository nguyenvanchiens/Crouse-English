import { describe, expect, it } from "vitest";
import { ARMORS, ENDLESS, MONSTERS, PET_FIGHT, RING_POWER, WAVES, armorById, stageById } from "@/content/battle";
import { PETS } from "@/content/pets";
import { endlessKinds, newBattle, startWave, step, type Battle } from "./battle";
import { addArmor, addRing, parseKit, startKit, wearArmor, wearRing } from "./battle-gear";

const dice = (seed = 1) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};
const still = { move: { x: 0, y: 0 }, cast: null };
const run = (b: Battle, seconds: number, rng: () => number) => {
  for (let k = 0; k < seconds * 60 && b.phase === "fight"; k++) step(b, still, 1 / 60, rng);
};

describe("armour and rings", () => {
  it("are bought once, worn at once, and taken off", () => {
    let k = addArmor(startKit(), "chain");
    expect(k.armors).toEqual(["chain"]);
    expect(k.armor).toBe("chain");
    expect(addArmor(k, "chain")).toBe(k);
    k = addArmor(k, "leather");
    k = wearArmor(k, "chain");
    expect(k.armor).toBe("chain");
    expect(wearArmor(k, "dragon")).toBe(k);
    expect(wearArmor(k, null).armor).toBeNull();
    k = addRing(k, "power");
    expect(wearRing(k, null).ring).toBeNull();
    expect(wearRing(k, "fortune")).toBe(k);
  });

  it("are kept in a save, and nonsense is dropped", () => {
    const k = addRing(addArmor(startKit(), "dragon"), "wisdom");
    expect(parseKit(JSON.parse(JSON.stringify(k)))).toEqual(k);
    const bad = parseKit({ armors: ["dragon", "paper"], armor: "chain", rings: "x", ring: "power" });
    expect(bad.armors).toEqual(["dragon"]);
    expect(bad.armor).toBeNull();
    expect(bad.rings).toEqual([]);
    expect(bad.ring).toBeNull();
    // an old kit without them
    expect(parseKit({ weapon: "sword" })).toMatchObject({ armors: [], armor: null, rings: [], ring: null });
  });

  it("change the farmer's numbers in a run", () => {
    const plain = newBattle(dice());
    const dragon = newBattle(dice(), { armor: "dragon" });
    expect(dragon.hero.maxHp).toBe(plain.hero.maxHp + armorById("dragon").hp);
    expect(dragon.hero.stats.armor).toBeCloseTo(plain.hero.stats.armor * armorById("dragon").guard);
    expect(newBattle(dice(), { ring: "power" }).hero.stats.dmgMul).toBeCloseTo(plain.hero.stats.dmgMul + RING_POWER.dmg);
    expect(newBattle(dice(), { ring: "wisdom" }).hero.maxMp).toBe(plain.hero.maxMp + RING_POWER.mp);
    expect(newBattle(dice(), { ring: "fortune" }).hero.stats.crit).toBeCloseTo(RING_POWER.crit);
    // dearer armour is better
    for (let i = 1; i < ARMORS.length; i++) {
      expect(ARMORS[i].price).toBeGreaterThan(ARMORS[i - 1].price);
      expect(ARMORS[i].guard).toBeLessThan(ARMORS[i - 1].guard);
    }
  });
});

describe("the pet in the wood", () => {
  it("every pet in the shop can fight", () => {
    for (const p of PETS) expect(PET_FIGHT[p.id]).toBeDefined();
  });

  it("comes along only when there is one, stronger with hearts", () => {
    expect(newBattle(dice()).pal).toBeNull();
    const b = newBattle(dice(), { pet: { kind: "dog", hearts: 0 } });
    const c = newBattle(dice(), { pet: { kind: "dog", hearts: 5 } });
    expect(b.pal?.kind).toBe("dog");
    expect(c.pal!.dmg).toBeGreaterThan(b.pal!.dmg);
    expect(newBattle(dice(), { pet: { kind: "dragon", hearts: 1 } }).pal).toBeNull();
  });

  it("runs at the monsters near the farmer and bites them", () => {
    const rng = dice(5);
    const b = newBattle(rng, { pet: { kind: "dog", hearts: 0 } });
    b.queue = [];
    startWave(b, rng);
    let bites = 0;
    for (let k = 0; k < 60 * 30 && b.phase === "fight"; k++) {
      step(b, still, 1 / 60, rng);
      bites += b.events.filter((e) => e.type === "bite").length;
    }
    expect(bites).toBeGreaterThan(0);
  });

  it("stays near the farmer when nothing is about", () => {
    const rng = dice(2);
    const b = newBattle(rng, { pet: { kind: "cat", hearts: 0 } });
    b.queue = [];
    b.hero.x += 150;
    for (let k = 0; k < 120; k++) step(b, still, 1 / 60, rng);
    expect(Math.hypot(b.pal!.x - b.hero.x, b.pal!.y - b.hero.y)).toBeLessThan(30);
  });

  it("fetches a coin lying near it", () => {
    const rng = dice(2);
    const b = newBattle(rng, { pet: { kind: "hamster", hearts: 0 } });
    b.queue = [];
    b.mobs = [{ ...b.hero, id: 999, kind: "slime", hp: 1e6, maxHp: 1e6, vx: 0, vy: 0, hitAt: -9, touchCd: 9, slowUntil: 0, frozenUntil: 0, mode: "walk", modeT: 9, aim: b.hero, seed: 0, shootCd: 9, splits: 0, face: 1, x: 140, y: 140 }];
    b.drops = [{ id: 1, kind: "coin", x: b.pal!.x + 30, y: b.pal!.y, z: 0, vz: 0, vx: 0, vy: 0, age: 1 }];
    for (let k = 0; k < 120; k++) step(b, still, 1 / 60, rng);
    expect(b.coins).toBe(1);
  });
});

describe("endless mode", () => {
  it("brings a boss every few waves, two later on, and more monsters each wave", () => {
    const st = stageById("wood");
    expect(endlessKinds(1, "wood").some((k) => MONSTERS[k].boss)).toBe(false);
    expect(endlessKinds(ENDLESS.bossEvery, "wood")[0]).toBe(st.bosses[0]);
    expect(endlessKinds(ENDLESS.bossEvery * 2, "wood")[0]).toBe(st.bosses[1]);
    expect(endlessKinds(ENDLESS.twoBossesFrom, "wood").filter((k) => MONSTERS[k].boss)).toHaveLength(2);
    expect(endlessKinds(4, "wood").length).toBeGreaterThan(endlessKinds(1, "wood").length);
    expect(endlessKinds(200, "wood").length).toBeLessThanOrEqual(ENDLESS.maxCount);
  });

  it("goes on past the last wave instead of ending won", () => {
    const rng = dice(4);
    const b = newBattle(rng, { endless: true });
    b.wave = WAVES - 1;
    startWave(b, rng);
    b.queue = [];
    b.mobs = [];
    run(b, 1, rng);
    expect(b.phase).toBe("rune");
    const c = newBattle(rng);
    c.wave = WAVES - 1;
    startWave(c, rng);
    c.queue = [];
    c.mobs = [];
    run(c, 1, rng);
    expect(c.phase).toBe("won");
  });
});
