import { describe, expect, it } from "vitest";
import { MONSTERS, PATCHES, POTION_MAX, POTIONS, STAGES, TIER_ATK, WAVES, flies, weaponById } from "@/content/battle";
import { addPotion, addWeapon, bestTier, canMerge, choose, merge, parseKit, startKit, withPotions } from "./battle-gear";
import { drink, groundAt, newBattle, step, waveKinds } from "./battle";

const dice = (seed = 1) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

describe("the forge", () => {
  it("starts with a wooden sword in hand and nothing else", () => {
    const k = startKit();
    expect(k.weapon).toBe("sword");
    expect(k.tier).toBe(1);
    expect(k.gear.sword).toEqual([1, 0, 0]);
    expect(k.gear.bow).toEqual([0, 0, 0]);
  });

  it("forges two of a weapon into one of the next tier, and takes it in hand when that weapon was in hand", () => {
    let k = startKit();
    expect(canMerge(k, "sword", 1)).toBe(false);
    expect(merge(k, "sword", 1)).toBe(k);
    k = addWeapon(k, "sword");
    expect(canMerge(k, "sword", 1)).toBe(true);
    k = merge(k, "sword", 1);
    expect(k.gear.sword).toEqual([0, 1, 0]);
    expect(k.tier).toBe(2);
    k = addWeapon(k, "sword", 2);
    k = merge(k, "sword", 2);
    expect(k.gear.sword).toEqual([0, 0, 1]);
    expect(k.tier).toBe(3);
    expect(canMerge(addWeapon(k, "sword", 3), "sword", 3)).toBe(false);
  });

  it("leaves the weapon in hand alone when another is forged", () => {
    let k = addWeapon(addWeapon(startKit(), "bow"), "bow");
    k = merge(k, "bow", 1);
    expect(k.weapon).toBe("sword");
    expect(k.gear.bow).toEqual([0, 1, 0]);
    expect(bestTier(k.gear, "bow")).toBe(2);
    expect(choose(k, "bow", 1)).toBe(k);
    expect(choose(k, "bow", 2)).toMatchObject({ weapon: "bow", tier: 2 });
  });

  it("carries at most five of each potion", () => {
    let k = startKit();
    for (let i = 0; i < 9; i++) k = addPotion(k, "hp");
    expect(k.potions.hp).toBe(POTION_MAX);
    expect(withPotions(k, { hp: -1, mp: 2 }).potions).toEqual({ hp: 0, mp: 2 });
  });

  it("turns the old list of weapons found into weapons of the first tier, and drops what makes no sense", () => {
    const old = parseKit({ best: 10, weapons: ["sword", "bow", "laser"], weapon: "bow" });
    expect(old.gear.bow).toEqual([1, 0, 0]);
    expect(old.weapon).toBe("bow");
    expect(parseKit(null)).toEqual(startKit());
    const odd = parseKit({ gear: { sword: [0, 0, 0], axe: [-3, 2.7, "x"] }, weapon: "axe", tier: 1, potions: { hp: 40, mp: "a" } });
    expect(odd.gear.axe).toEqual([0, 2, 0]);
    expect(odd).toMatchObject({ weapon: "axe", tier: 2, potions: { hp: POTION_MAX, mp: 0 } });
    expect(parseKit({ gear: {} }).gear.sword).toEqual([1, 0, 0]);
  });
});

describe("potions and tiers in the fight", () => {
  it("hits harder with a weapon of a higher tier", () => {
    const one = newBattle(dice(), { weapon: "axe", tier: 1 });
    const three = newBattle(dice(), { weapon: "axe", tier: 3 });
    expect(one.hero.stats.atk).toBe(Math.round(weaponById("axe").atk * TIER_ATK[0]));
    expect(three.hero.stats.atk).toBe(Math.round(weaponById("axe").atk * TIER_ATK[2]));
    expect(three.hero.stats.atkEvery).toBeLessThan(one.hero.stats.atkEvery);
  });

  it("drinks a potion only when it helps, and only one there is", () => {
    const b = newBattle(dice(), { potions: { hp: 1, mp: 0 } });
    drink(b, "hp");
    expect(b.potions.hp).toBe(1);
    b.hero.hp = 10;
    drink(b, "hp");
    expect(b.hero.hp).toBe(10 + Math.round(b.hero.maxHp * POTIONS.hp.gives));
    expect(b.potions.hp).toBe(0);
    expect(b.events.some((e) => e.type === "drink")).toBe(true);
    b.hero.hp = 10;
    drink(b, "hp");
    expect(b.hero.hp).toBe(10);
    b.hero.mp = 0;
    drink(b, "mp");
    expect(b.hero.mp).toBe(0);
  });
});

describe("each weapon's own skill", () => {
  const ring = (b: ReturnType<typeof newBattle>, d: number) => {
    // one monster just beside the farmer, the rest of the wave held back
    b.queue = [];
    b.mobs = [];
    b.mobs.push({ id: 999, kind: "mushroom", x: b.hero.x + d, y: b.hero.y, hp: 500, maxHp: 500, vx: 0, vy: 0, hitAt: -9, touchCd: 9, slowUntil: 0, frozenUntil: 0, mode: "walk", modeT: 9, aim: { x: 0, y: 0 }, seed: 0, shootCd: 9, splits: 0, face: 1 });
    return b.mobs[0];
  };
  const go = (b: ReturnType<typeof newBattle>, seconds: number, rng: () => number, art = false) => {
    for (let k = 0; k < seconds * 60; k++) step(b, { move: { x: 0, y: 0 }, cast: null, art: art && k === 0 }, 1 / 60, rng);
  };

  it("spins the sword, quakes the axe (stunning), charges the spear, rains arrows and drops a meteor", () => {
    for (const weapon of ["sword", "axe", "spear", "bow", "staff"] as const) {
      const rng = dice(5);
      const b = newBattle(rng, { weapon });
      b.hero.stats.atkRange = 0;
      b.hero.stats.shotRange = 0;
      const m = ring(b, 20);
      const mp = b.hero.mp;
      go(b, 1.2, rng, true);
      expect(b.hero.mp, weapon).toBeLessThan(mp + 1.2 * b.hero.stats.mpRegen);
      expect(m.hp, weapon).toBeLessThan(500);
      expect(b.hero.artCd, weapon).toBeGreaterThan(0);
      if (weapon === "axe") expect(m.frozenUntil).toBeGreaterThan(0);
    }
  });

  it("hits harder at a higher tier, and waits out its cooldown", () => {
    const hurt = (tier: 1 | 3) => {
      const rng = dice(9);
      const b = newBattle(rng, { weapon: "axe", tier });
      b.hero.stats.atkRange = 0;
      b.hero.stats.shotRange = 0;
      const m = ring(b, 20);
      go(b, 0.1, rng, true);
      return 500 - m.hp;
    };
    expect(hurt(3)).toBeGreaterThan(hurt(1) * 1.8);
    const rng = dice(2);
    const b = newBattle(rng, { weapon: "axe" });
    ring(b, 20);
    go(b, 0.1, rng, true);
    const mp = b.hero.mp;
    go(b, 0.05, rng, true);
    expect(b.hero.mp).toBeGreaterThanOrEqual(mp);
  });
});

describe("the stages", () => {
  it("brings each stage's own monsters, and its two bosses on the fifth and the last wave", () => {
    for (const st of STAGES) {
      expect(waveKinds(1, st.id).every((k) => k === st.pool[0])).toBe(true);
      expect(waveKinds(5, st.id)[0]).toBe(st.bosses[0]);
      expect(waveKinds(WAVES, st.id)[0]).toBe(st.bosses[1]);
      for (let n = 1; n <= WAVES; n++) for (const k of waveKinds(n, st.id)) expect(st.pool.includes(k) || st.bosses.includes(k)).toBe(true);
    }
  });

  it("slides the farmer on ice and burns them on lava, but not in the wood", () => {
    const at = PATCHES[0];
    const ice = newBattle(dice(), { stage: "ice" });
    const wood = newBattle(dice(), { stage: "wood" });
    const lava = newBattle(dice(), { stage: "lava" });
    for (const b of [ice, wood, lava]) {
      // one monster still to come, so the wave goes on
      b.queue = [{ kind: 'slime', at: 99, x: 40, y: 60 }];
      b.mobs = [];
      b.hero.x = at.x;
      b.hero.y = at.y;
    }
    expect(groundAt(ice, ice.hero)).toBe("ice");
    expect(groundAt(wood, wood.hero)).toBe(null);
    const push = { move: { x: 1, y: 0 }, cast: null };
    step(ice, push, 1 / 60, dice());
    step(wood, push, 1 / 60, dice());
    expect(ice.hero.x - at.x).toBeLessThan((wood.hero.x - at.x) / 2);
    const hp = lava.hero.hp;
    step(lava, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, dice());
    expect(lava.hero.hp).toBeLessThan(hp);
  });

  it("has the frost giant throw boulders where the farmer stands, and the phoenix rain fire, flying over the rocks", () => {
    for (const kind of ["frostgiant", "phoenix"] as const) {
      const rng = dice(4);
      const b = newBattle(rng, { stage: kind === "phoenix" ? "lava" : "ice" });
      b.queue = [];
      b.mobs = [];
      b.hero.invuln = 99;
      b.queue.push({ kind, at: 0, x: 240, y: 80 });
      let marks = 0;
      for (let k = 0; k < 60 * 8; k++) {
        step(b, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, rng);
        marks = Math.max(marks, b.marks.length);
      }
      expect(marks, kind).toBeGreaterThan(0);
    }
    expect(flies("phoenix")).toBe(true);
    expect(flies("frostgiant")).toBe(false);
    expect(MONSTERS.phoenix.boss && MONSTERS.yeti.boss).toBe(true);
  });
});
