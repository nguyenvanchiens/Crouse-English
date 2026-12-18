import { describe, expect, it } from "vitest";
import { FISH } from "@/content/farm";
import { emptyFarm, parseFarm } from "./farm";
import { CAST_MS, fishSize, planCast } from "./farm-fishing";
import { landFish } from "./farm-quests";
import { LAKE, JETTY } from "./farm-world";

/** a repeatable stand-in for Math.random */
const dice = (seed = 1) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

describe("a trip to the jetty", () => {
  it("lands the float in the water ahead of the jetty, and the fish comes from the water", () => {
    const rng = dice(5);
    for (let k = 0; k < 200; k++) {
      const c = planCast(rng, 1000);
      expect(c.bob.y).toBeGreaterThan(JETTY.y + JETTY.h);
      expect(c.bob.y).toBeLessThan(LAKE.y + LAKE.h);
      expect(c.bob.x).toBeGreaterThan(LAKE.x);
      expect(c.bob.x).toBeLessThan(LAKE.x + LAKE.w);
      expect(c.from.y).toBeGreaterThanOrEqual(LAKE.y);
      expect(c.from.y).toBeLessThanOrEqual(LAKE.y + LAKE.h);
      // a bite never comes before the float is in, nor after a long wait
      expect(c.biteAt - 1000).toBeGreaterThan(CAST_MS + 1000);
      expect(c.biteAt - 1000).toBeLessThan(CAST_MS + 5000);
    }
  });

  it("makes a quicker pick a bigger fish, always within its kind's sizes", () => {
    const rng = dice(9);
    for (const fish of FISH) {
      for (let k = 0; k < 50; k++) {
        const n = fishSize(fish, rng(), rng);
        expect(n).toBeGreaterThanOrEqual(fish.cm[0]);
        expect(n).toBeLessThanOrEqual(fish.cm[1]);
      }
      const avg = (left: number) => {
        let sum = 0;
        for (let k = 0; k < 200; k++) sum += fishSize(fish, left, rng);
        return sum / 200;
      };
      expect(avg(1)).toBeGreaterThan(avg(0.1));
    }
  });

  it("keeps the biggest of each kind, and the record survives a reload", () => {
    const carp = FISH.find((x) => x.id === "carp")!;
    let f = landFish(emptyFarm(), carp, 30);
    expect(f.fishBest.carp).toBe(30);
    f = landFish(f, carp, 22);
    expect(f.fishBest.carp).toBe(30);
    f = landFish(f, carp, 41);
    expect(f.fishBest.carp).toBe(41);
    expect(f.fish.carp).toBe(3);
    const back = parseFarm(JSON.stringify({ ...f, fishBest: { ...f.fishBest, nope: 9, trout: -2 } }));
    expect(back.fishBest).toEqual({ carp: 41 });
    // an old save without records loads with none
    const { fishBest: _, ...old } = f;
    void _;
    expect(parseFarm(JSON.stringify(old)).fishBest).toEqual({});
  });
});
