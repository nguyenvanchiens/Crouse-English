import { describe, expect, it } from "vitest";
import { HOUSES, LEVEL_XP, VILLAGERS, cropById } from "@/content/farm";
import { emptyFarm, harvest, parseFarm, placeAnimal, plant, type FarmState } from "./farm";
import { buildHouse, canWork, doWork, nextHouse, nextWork, seedFor, setJob, workKey } from "./farm-village";
import { HOUSE_LOTS, START, findPath, houseBase, houseDoor, moveFeet, solids, worldObjects } from "./farm-world";

const T = 1_000_000;
const MIN = 60_000;
const atLevel = (level: number): FarmState => ({ ...emptyFarm(), xp: LEVEL_XP[level - 1] });
const none = new Set<string>();

describe("the village's houses", () => {
  it("builds the houses in order, each once the farm's level allows it", () => {
    expect(nextHouse(atLevel(1))).toMatchObject({ i: 0, price: HOUSES[0].price, open: false });
    expect(buildHouse(atLevel(1)).village).toEqual([]);
    let f = buildHouse(atLevel(HOUSES[0].unlock));
    expect(f.village).toEqual([{ job: "rest" }]);
    expect(nextHouse(f)).toMatchObject({ i: 1, open: false });
    f = { ...f, xp: LEVEL_XP[HOUSES[2].unlock - 1] };
    f = buildHouse(buildHouse(f));
    expect(f.village).toHaveLength(3);
    expect(nextHouse(f)).toBeNull();
    expect(buildHouse(f)).toBe(f);
  });

  it("has a villager, a lot and a door for every house", () => {
    expect(VILLAGERS).toHaveLength(HOUSES.length);
    expect(HOUSE_LOTS).toHaveLength(HOUSES.length);
  });

  it("keeps the villagers and their jobs through a save", () => {
    const f = setJob(buildHouse(atLevel(5)), 0, "animals");
    expect(parseFarm(JSON.stringify(f)).village).toEqual([{ job: "animals" }]);
    expect(parseFarm(JSON.stringify({ ...f, village: [{ job: "dance" }, 7] })).village).toEqual([{ job: "rest" }, { job: "rest" }]);
    expect(parseFarm(JSON.stringify({ ...f, village: undefined })).village).toEqual([]);
  });

  it("shows the next lot for sale and the houses built, on the map", () => {
    const lots = (f: FarmState) => worldObjects(f).filter((o) => o.kind === "house").map((o) => o.i);
    expect(lots(emptyFarm())).toEqual([0]);
    expect(lots(buildHouse(atLevel(3)))).toEqual([0, 1]);
  });

  it("puts the houses where nothing else stands, with a door that can be walked to", () => {
    const walls = solids(3);
    for (const r of HOUSE_LOTS.map(houseBase))
      for (const w of solids(0)) expect(r.x < w.x + w.w && r.x + r.w > w.x && r.y < w.y + w.h && r.y + r.h > w.y).toBe(false);
    for (let i = 0; i < HOUSE_LOTS.length; i++) {
      const d = houseDoor(i);
      expect(moveFeet(d.x, d.y, 0, 0, walls)).toEqual(d);
      expect(findPath(START, d, walls)).not.toBeNull();
    }
    // a house built is in the way
    const mid = houseBase(HOUSE_LOTS[0]);
    expect(moveFeet(mid.x + mid.w / 2, mid.y + mid.h + 7, 0, -12, solids(1)).y).toBeGreaterThan(mid.y + mid.h);
  });
});

describe("a villager's work", () => {
  it("plants again what grew on a plot, else wheat, and only crops the farm has unlocked", () => {
    let f = plant(atLevel(3), 0, "corn", T);
    f = harvest(f, 0, T + 31 * MIN)!.farm;
    expect(f.plots[0].last).toBe("corn");
    expect(seedFor(f, 0)).toBe("corn");
    expect(seedFor(f, 1)).toBe("wheat");
    expect(seedFor({ ...f, xp: 0 }, 0)).toBe("wheat");
  });

  it("looks after the crops: the ripe first, then the empty plots it can pay for, then those to water", () => {
    let f = plant(atLevel(1), 0, "wheat", T);
    f = plant(f, 1, "carrot", T);
    const at = T + 3 * MIN;
    expect(nextWork(f, "crops", at, { taken: none, coins: 10 })).toEqual({ kind: "harvest", plot: 0 });
    expect(nextWork(f, "crops", at, { taken: new Set(["plot:0"]), coins: 10 })).toEqual({ kind: "plant", plot: 2, crop: "wheat" });
    // no money for seeds: the crop to water
    expect(nextWork(f, "crops", at, { taken: new Set(["plot:0"]), coins: 0 })).toEqual({ kind: "water", plot: 1 });
    expect(nextWork(f, "rest", at, { taken: none, coins: 10 })).toBeNull();
  });

  it("goes for the nearest of the work of a kind", () => {
    const f = atLevel(1);
    const w = nextWork(f, "crops", T, { taken: none, coins: 99, near: (x) => ("plot" in x ? Math.abs(x.plot - 4) : 9) });
    expect(w).toEqual({ kind: "plant", plot: 4, crop: "wheat" });
  });

  it("spends the purse once over the plots it plans", () => {
    const f = atLevel(1);
    const c = cropById("wheat")!.seedCost;
    // enough for two seeds: two plots are planned, the rest wait
    const planned = new Set<string>();
    for (let k = 0; k < 6; k++) {
      const w = nextWork(f, "crops", T, { taken: planned, coins: c * 2 });
      if (!w) break;
      planned.add(workKey(w));
    }
    expect(planned.size).toBe(2);
  });

  it("looks after the animals: collects, then feeds from the barn", () => {
    let f = placeAnimal(atLevel(2), 0, "chicken");
    expect(nextWork(f, "animals", T, { taken: none, coins: 0 })).toBeNull();
    f = { ...f, barn: { wheat: 1 } };
    expect(nextWork(f, "animals", T, { taken: none, coins: 0 })).toEqual({ kind: "feed", pen: 0 });
    const fed = doWork(f, { kind: "feed", pen: 0 }, T, 0)!;
    expect(fed.farm.barn.wheat).toBe(0);
    const ready = T + 21 * MIN;
    expect(nextWork(fed.farm, "animals", ready, { taken: none, coins: 0 })).toEqual({ kind: "collect", pen: 0 });
    const got = doWork(fed.farm, { kind: "collect", pen: 0 }, ready, 0)!;
    expect(got.farm.barn.egg).toBe(1);
    expect(got.item).toBe("egg");
  });

  it("does the work only while it can still be done, and leaves watering to the learner", () => {
    const f = plant(atLevel(1), 0, "wheat", T);
    const at = T + 3 * MIN;
    const r = doWork(f, { kind: "harvest", plot: 0 }, at, 0)!;
    expect(r.farm.barn.wheat).toBe(2);
    expect(r.xp).toBe(cropById("wheat")!.xp);
    expect(doWork(r.farm, { kind: "harvest", plot: 0 }, at, 0)).toBeNull();
    const sown = doWork(r.farm, { kind: "plant", plot: 0, crop: "wheat" }, at, 5)!;
    expect(sown.cost).toBe(1);
    expect(sown.farm.plots[0].crop).toBe("wheat");
    expect(canWork(r.farm, { kind: "plant", plot: 0, crop: "wheat" }, at, 0)).toBe(false);
    expect(doWork(sown.farm, { kind: "water", plot: 0 }, at, 5)).toBeNull();
  });
});
