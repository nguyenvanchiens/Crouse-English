import { describe, expect, it } from "vitest";
import { POTION_MAX, POTIONS, TIER_ATK, weaponById } from "@/content/battle";
import { addPotion, addWeapon, bestTier, canMerge, choose, merge, parseKit, startKit, withPotions } from "./battle-gear";
import { drink, newBattle } from "./battle";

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
