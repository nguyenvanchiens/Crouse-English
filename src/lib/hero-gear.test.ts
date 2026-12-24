import { describe, expect, it } from "vitest";
import { BAG_MAX, MAIN, POINTS_PER_LEVEL, SETS, SLOTS, STAT_CAP } from "@/content/hero-gear";
import { parseKit, startKit, type Kit } from "./battle-gear";
import { combatPower, fighterOf } from "./farm-hunt";
import { newBattle } from "./battle";
import { addAttr, addPiece, bagFull, bonusParts, equip, heroBonus, junk, parseHero, pieceScore, points, resetAttrs, rollPiece, rollRarity, salvage, setCounts, setForLevel, sortBag, toggleLock, unequip, wearBest, wornPieces, type Loot } from "./hero-gear";

/** random numbers from a list, round and round */
const seq = (...xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};
const loot = (over: Partial<Loot> = {}): Loot => ({ slot: "helmet", set: 0, rarity: 0, lv: 1, stats: { hp: 10, def: 2 }, ...over });

describe("rolling a piece", () => {
  it("picks the set by item level", () => {
    expect(setForLevel(1)).toBe(0);
    expect(setForLevel(4)).toBe(1);
    expect(setForLevel(10)).toBe(2);
    expect(setForLevel(11)).toBe(3);
    expect(setForLevel(30)).toBe(SETS.length - 1);
  });
  it("rolls rarity from the odds", () => {
    expect(rollRarity("mob", () => 0.01)).toBe(3);
    expect(rollRarity("mob", () => 0.05)).toBe(2);
    expect(rollRarity("mob", () => 0.2)).toBe(1);
    expect(rollRarity("mob", () => 0.9)).toBe(0);
    // a boss never drops a common piece
    expect(rollRarity("boss", () => 0.999)).toBe(1);
  });
  it("gives a piece its slot's stats and as many extras as its rarity", () => {
    for (let r = 0; r < 200; r++) {
      const rng = seq(Math.random(), Math.random(), Math.random(), Math.random(), Math.random());
      const p = rollPiece(1 + (r % 30), r % 3 ? "mob" : "boss", rng);
      expect(SLOTS).toContain(p.slot);
      for (const m of MAIN[p.slot]) expect(p.stats[m.stat]).toBeGreaterThan(0);
      expect(Object.keys(p.stats).length).toBe(MAIN[p.slot].length + p.rarity);
      expect(p.fresh).toBe(true);
    }
  });
  it("makes a rarer piece of a slot stronger", () => {
    const common = rollPiece(10, "mob", seq(0.99, 0.5), "amulet");
    const legend = rollPiece(10, "mob", seq(0.001, 0.5), "amulet");
    expect(common.rarity).toBe(0);
    expect(legend.rarity).toBe(3);
    expect(legend.stats.atk!).toBeGreaterThan(common.stats.atk! * 1.7);
    expect(pieceScore(legend)).toBeGreaterThan(pieceScore(common));
  });
});

describe("the bag", () => {
  it("numbers pieces and stops when full", () => {
    let k: Kit = startKit();
    for (let i = 0; i < BAG_MAX + 3; i++) k = addPiece(k, loot());
    expect(k.bag).toHaveLength(BAG_MAX);
    expect(bagFull(k)).toBe(true);
    expect(new Set(k.bag.map((p) => p.id)).size).toBe(BAG_MAX);
  });
  it("puts on and takes off, one piece a slot", () => {
    let k = addPiece(addPiece(startKit(), loot({ fresh: true })), loot({ stats: { hp: 50 } }));
    const [a, b] = k.bag;
    k = equip(k, a.id);
    expect(wornPieces(k).helmet?.id).toBe(a.id);
    expect(k.bag[0].fresh).toBe(false);
    k = equip(k, b.id);
    expect(wornPieces(k).helmet?.id).toBe(b.id);
    k = unequip(k, "helmet");
    expect(wornPieces(k).helmet).toBeUndefined();
  });
  it("breaks down only what is neither worn nor locked", () => {
    let k = addPiece(addPiece(addPiece(startKit(), loot()), loot({ rarity: 3 })), loot({ rarity: 2 }));
    const [a, b, c] = k.bag;
    k = toggleLock(equip(k, a.id), b.id);
    const r = salvage(k, [a.id, b.id, c.id]);
    expect(r.n).toBe(1);
    expect(r.stones).toBe(4);
    expect(r.kit.bag.map((p) => p.id)).toEqual([a.id, b.id]);
    expect(r.kit.mats.stone).toBe(4);
  });
  it("calls junk only what is weaker than what is worn", () => {
    let k = addPiece(addPiece(addPiece(startKit(), loot({ stats: { hp: 100 } })), loot({ stats: { hp: 5 } })), loot({ slot: "boots", stats: { hp: 1 } }));
    const [best, weak, boots] = k.bag;
    k = equip(k, best.id);
    expect(junk(k, 1)).toEqual([weak.id]);
    expect(junk(k, 1)).not.toContain(boots.id);
  });
  it("wears the best of each slot and sorts", () => {
    let k = addPiece(addPiece(addPiece(startKit(), loot({ slot: "boots", stats: { dodge: 1 } })), loot({ stats: { hp: 5 } })), loot({ stats: { hp: 80 }, rarity: 2 }));
    k = wearBest(k);
    expect(wornPieces(k).helmet?.stats.hp).toBe(80);
    expect(wornPieces(k).boots).toBeDefined();
    const sorted = sortBag(k).bag;
    expect(sorted[0].slot).toBe("helmet");
    expect(sorted[0].rarity).toBe(2);
    expect(sorted[sorted.length - 1].slot).toBe("boots");
  });
});

describe("points and bonuses", () => {
  it("gives three points a level and spends no more than there are", () => {
    let k = startKit();
    expect(points(k, 1).total).toBe(0);
    expect(points(k, 5).free).toBe(4 * POINTS_PER_LEVEL);
    k = addAttr(k, "str", 99, 5);
    expect(k.attrs.str).toBe(12);
    expect(points(k, 5).free).toBe(0);
    k = addAttr(k, "str", -5, 5);
    expect(k.attrs.str).toBe(7);
    expect(resetAttrs(k).attrs.str).toBe(0);
  });
  it("adds the sets' bonuses for two and four pieces", () => {
    let k = startKit();
    for (const slot of SLOTS) k = addPiece(k, loot({ slot, set: 1, stats: {} }));
    for (const p of k.bag.slice(0, 2)) k = equip(k, p.id);
    expect(setCounts(k)[1]).toBe(2);
    expect(bonusParts(k, 1).sets).toEqual(SETS[1].two);
    for (const p of k.bag) k = equip(k, p.id);
    expect(bonusParts(k, 1).sets.atk).toBe(SETS[1].four.atk);
  });
  it("keeps every stat to its cap", () => {
    let k = startKit();
    for (const slot of SLOTS) k = addPiece(k, loot({ slot, stats: { dodge: 30 } }));
    for (const p of k.bag) k = equip(k, p.id);
    expect(heroBonus(k, 1).dodge).toBe(STAT_CAP.dodge);
  });
  it("makes the fighter stronger and the combat power higher", () => {
    const plain = fighterOf(startKit(), 10);
    let k = addPiece(addPiece(startKit(), loot({ slot: "amulet", stats: { atk: 20, mp: 10 } })), loot({ slot: "boots", set: 2, stats: { dodge: 10, hp: 40 } }));
    for (const p of k.bag) k = equip(k, p.id);
    k = addAttr(k, "agi", 10, 10);
    const geared = fighterOf(k, 10);
    expect(geared.atk).toBeCloseTo(plain.atk * 1.2, 5);
    expect(geared.maxHp).toBe(plain.maxHp + 40);
    expect(geared.maxMp).toBe(plain.maxMp + 10);
    expect(geared.dodge).toBeCloseTo(0.13, 5);
    expect(geared.every).toBeLessThan(plain.every);
    expect(combatPower(geared)).toBeGreaterThan(combatPower(plain));
  });
});

describe("in the Monster Wood", () => {
  it("brings the sheet's bonuses into a run", () => {
    const plain = newBattle(() => 0.5, {});
    const geared = newBattle(() => 0.5, { bonus: { hp: 50, mp: 10, atk: 20, crit: 5, def: 10, haste: 10 } });
    expect(geared.hero.maxHp).toBe(plain.hero.maxHp + 50);
    expect(geared.hero.maxMp).toBe(plain.hero.maxMp + 10);
    expect(geared.hero.stats.dmgMul).toBeCloseTo(plain.hero.stats.dmgMul + 0.2, 5);
    expect(geared.hero.stats.crit).toBeCloseTo(plain.hero.stats.crit + 0.05, 5);
    expect(geared.hero.stats.armor).toBeCloseTo(plain.hero.stats.armor * 0.9, 5);
    expect(geared.hero.stats.atkEvery).toBeLessThan(plain.hero.stats.atkEvery);
  });
});

describe("from storage", () => {
  it("keeps a good record and drops what makes no sense", () => {
    let k = addPiece(addPiece(startKit(), loot()), loot({ slot: "gloves", stats: { crit: 3 } }));
    k = equip(addAttr(k, "vit", 3, 3), k.bag[1].id);
    const back = parseKit(JSON.parse(JSON.stringify(k)));
    expect(back.bag).toEqual(k.bag);
    expect(back.worn).toEqual(k.worn);
    expect(back.attrs.vit).toBe(3);
    expect(back.seq).toBe(k.seq);
    const h = parseHero({ bag: [{ id: 1, slot: "nope", set: 0, rarity: 0, lv: 1 }, { id: 2, slot: "boots", set: 9, rarity: 7, lv: 99, stats: { hp: -5, dodge: 2 } }, "x"], worn: { boots: 1, helmet: 2 }, seq: 0 });
    expect(h.bag).toHaveLength(1);
    expect(h.bag[0]).toMatchObject({ id: 2, set: SETS.length - 1, rarity: 3, lv: 30, stats: { dodge: 2 } });
    expect(h.worn).toEqual({});
    expect(h.seq).toBe(3);
  });
  it("reads an old kit with no hero part", () => {
    const k = parseKit({ gear: { sword: [1, 0, 0] }, weapon: "sword", tier: 1 });
    expect(k.bag).toEqual([]);
    expect(k.attrs).toEqual({ str: 0, vit: 0, spi: 0, agi: 0 });
  });
});
