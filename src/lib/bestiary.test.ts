import { describe, expect, it } from "vitest";
import { LANDS_ONLY, MONSTERS, STAGES, type MonsterId } from "@/content/battle";
import { LORE, MASTERY } from "@/content/bestiary";
import { addToBook, bookCount, masteryMul, masteryOf, nextStar, pageDone, pageOf, parseBook, starCoins, starKey, starsOf, stageOfMonster, unpaid } from "./bestiary";
import { newBattle, step, type Battle } from "./battle";

const dice = (seed = 1) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

describe("the Monster Book", () => {
  it("has a short English line and its Vietnamese for every monster", () => {
    for (const id of Object.keys(MONSTERS) as MonsterId[]) {
      const l = LORE[id];
      expect(l.en.length).toBeGreaterThan(20);
      expect(l.en.length).toBeLessThan(90);
      expect(l.en).toMatch(/[.!]$/);
      expect(l.vi.length).toBeGreaterThan(10);
    }
    // every monster is on one stage's page
    const all = STAGES.flatMap((s) => pageOf(s.id));
    expect(new Set(all).size).toBe(Object.keys(MONSTERS).length - LANDS_ONLY.length);
    for (const k of LANDS_ONLY) expect(all).not.toContain(k);
    expect(stageOfMonster("yeti")).toBe("ice");
    expect(stageOfMonster("slime")).toBe("wood");
  });

  it("gives stars at 10, 50 and 200 for a common monster and 1, 5 and 20 for a boss", () => {
    expect(starsOf("slime", 9)).toBe(0);
    expect(starsOf("slime", 10)).toBe(1);
    expect(starsOf("slime", 199)).toBe(2);
    expect(starsOf("slime", 5000)).toBe(3);
    expect(starsOf("golem", 1)).toBe(1);
    expect(starsOf("golem", 20)).toBe(3);
    expect(nextStar("slime", 12)).toEqual({ at: 50, left: 38 });
    expect(nextStar("golem", 0)).toEqual({ at: 1, left: 1 });
    expect(nextStar("golem", 20)).toBeNull();
    expect(starCoins("slime", 1)).toBe(MASTERY.coins.common[0]);
    expect(starCoins("golem", 3)).toBe(MASTERY.coins.boss[2]);
  });

  it("adds a run to the book and says which stars it reached", () => {
    const { book, stars } = addToBook({ slime: 8, golem: 4 }, { slime: 45, golem: 1, bat: 2 });
    expect(book).toEqual({ slime: 53, golem: 5, bat: 2 });
    expect(stars).toEqual([
      { kind: "slime", star: 1 },
      { kind: "slime", star: 2 },
      { kind: "golem", star: 2 },
    ]);
    expect(bookCount(book)).toEqual({ met: 3, of: Object.keys(MONSTERS).length });
  });

  it("pays each star once", () => {
    const book = { slime: 60, golem: 1 };
    const all = unpaid(book, []);
    expect(all.map((u) => u.key)).toEqual([starKey("slime", 1), starKey("slime", 2), starKey("golem", 1)]);
    expect(unpaid(book, [starKey("slime", 1), starKey("golem", 1)]).map((u) => u.key)).toEqual([starKey("slime", 2)]);
  });

  it("knows a finished page", () => {
    const wood = Object.fromEntries(pageOf("wood").map((k) => [k, MONSTERS[k].boss ? 1 : 10]));
    expect(pageDone(wood, "wood")).toBe(true);
    expect(pageDone({ ...wood, ghost: 9 }, "wood")).toBe(false);
  });

  it("reads a saved book safely", () => {
    expect(parseBook(null)).toEqual({});
    expect(parseBook({ slime: "12", nope: 4, bat: -2, wolf: 3.7 })).toEqual({ slime: 12, wolf: 3 });
  });

  it("counts what a run beats, and hits a kind with stars harder", () => {
    expect(masteryOf({ slime: 60, bat: 3 })).toEqual({ slime: 2 });
    expect(masteryMul(0)).toBe(1);
    expect(masteryMul(3)).toBeCloseTo(1 + 3 * MASTERY.dmg);

    // the first blow of a run, with and without three stars on every monster of the wood
    const firstHit = (mastery: Partial<Record<MonsterId, number>>) => {
      const rng = dice(7);
      const b: Battle = newBattle(rng, { stage: "wood", mastery });
      b.hero.stats.crit = 0;
      for (let k = 0; k < 60 * 20; k++) {
        step(b, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, rng);
        const hit = b.events.find((e) => e.type === "hit");
        if (hit && hit.type === "hit") return hit.dmg;
        b.events = [];
      }
      return 0;
    };
    const plain = firstHit({});
    const starred = firstHit(Object.fromEntries(pageOf("wood").map((k) => [k, 3])));
    expect(plain).toBeGreaterThan(0);
    // rounded to whole points: harder, by about the stars' share
    expect(starred).toBeGreaterThan(plain);
    expect(Math.abs(starred - plain * masteryMul(3))).toBeLessThanOrEqual(1);

    // what a run fells is counted by kind
    const rng = dice(3);
    const b: Battle = newBattle(rng, { stage: "wood" });
    for (let k = 0; k < 60 * 6 && !b.mobs.length; k++) step(b, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, rng);
    const kinds = b.mobs.map((m) => m.kind);
    for (const m of b.mobs) m.hp = 0;
    step(b, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, rng);
    expect(kinds.length).toBeGreaterThan(0);
    expect(Object.values(b.killsBy).reduce((x, c) => x + (c ?? 0), 0)).toBe(kinds.length);
    expect(newBattle(dice(), { stage: "wood", mastery: { slime: 2 } }).mastery).toEqual({ slime: 2 });
  });
});
