import { describe, expect, it } from "vitest";
import { FRUITS, HOUSES, LEVEL_XP, ORCHARD_COLS, ORCHARD_HOUSES, STREET_HOUSES, TREE_COUNT, VILLAGERS, cropById, fruitOfTree } from "@/content/farm";
import { emptyFarm, harvest, orderableItems, parseFarm, pickTree, placeAnimal, plant, treeStage, type FarmState } from "./farm";
import { buildHouse, builtHouses, canWork, doWork, houseOffer, isBuilt, jobOf, nextHouse, nextWork, outOfSeedMoney, seedFor, setJob, workKey } from "./farm-village";
import { HOUSE_LOTS, ORCHARD_TREES, START, findPath, houseBase, houseDoor, moveFeet, solids, worldObjects } from "./farm-world";

const T = 1_000_000;
const MIN = 60_000;
const atLevel = (level: number): FarmState => ({ ...emptyFarm(), xp: LEVEL_XP[level - 1] });
const none = new Set<string>();

describe("the village's houses", () => {
  it("builds the houses of each row in order, each once the farm's level allows it", () => {
    expect(nextHouse(atLevel(1))).toMatchObject({ i: 0, price: HOUSES[0].price, open: false });
    expect(buildHouse(atLevel(1), 0).village).toEqual([]);
    let f = buildHouse(atLevel(HOUSES[0].unlock), 0);
    // a villager moves in doing whatever needs doing
    expect(f.village).toEqual([{ job: "auto" }]);
    expect(nextHouse(f)).toMatchObject({ i: 1, open: false });
    // not out of order
    expect(buildHouse({ ...f, xp: LEVEL_XP[8] }, 2)).toEqual({ ...f, xp: LEVEL_XP[8] });
    f = { ...f, xp: LEVEL_XP[HOUSES[2].unlock - 1] };
    f = buildHouse(buildHouse(f, 1), 2);
    expect(f.village).toHaveLength(3);
    expect(nextHouse(f)).toBeNull();
    expect(buildHouse(f, 2)).toBe(f);
  });

  it("builds the orchard houses in a row of their own, whose villagers pick the fruit", () => {
    const [first, second] = ORCHARD_HOUSES;
    let f = atLevel(HOUSES[first].unlock);
    expect(houseOffer(f, first)).toMatchObject({ row: "orchard", open: true });
    expect(houseOffer(f, second)).toBeNull();
    f = buildHouse(f, first);
    expect(f.grove).toBe(1);
    expect(f.village).toEqual([]);
    expect(isBuilt(f, first)).toBe(true);
    expect(builtHouses(f)).toEqual([first]);
    expect(jobOf(f, first)).toBe("fruit");
    expect(setJob(f, first, "rest")).toBe(f);
    expect(parseFarm(JSON.stringify(f)).grove).toBe(1);
    expect(parseFarm(JSON.stringify({ ...f, grove: 99 })).grove).toBe(ORCHARD_HOUSES.length);
  });

  it("has a villager, a lot and a door for every house", () => {
    expect(VILLAGERS).toHaveLength(HOUSES.length);
    expect(HOUSE_LOTS).toHaveLength(HOUSES.length);
    expect(STREET_HOUSES.length + ORCHARD_HOUSES.length).toBe(HOUSES.length);
  });

  it("keeps the villagers and their jobs through a save", () => {
    const f = setJob(buildHouse(atLevel(5), 0), 0, "animals");
    expect(parseFarm(JSON.stringify(f)).village).toEqual([{ job: "animals", told: true }]);
    expect(parseFarm(JSON.stringify({ ...f, village: [{ job: "dance", told: true }, 7] })).village).toEqual([{ job: "auto" }, { job: "auto" }]);
    expect(parseFarm(JSON.stringify({ ...f, village: undefined })).village).toEqual([]);
    // from before villagers worked on their own: whatever needs doing
    expect(parseFarm(JSON.stringify({ ...f, village: [{ job: "rest" }] })).village).toEqual([{ job: "auto" }]);
  });

  it("shows the next lot for sale and the houses built, on the map", () => {
    const lots = (f: FarmState) => worldObjects(f).filter((o) => o.kind === "house").map((o) => o.i);
    expect(lots(emptyFarm())).toEqual([0, ORCHARD_HOUSES[0]]);
    expect(lots(buildHouse(atLevel(3), 0))).toEqual([0, 1, ORCHARD_HOUSES[0]]);
  });

  it("puts the houses where nothing else stands, with a door that can be walked to", () => {
    const all = HOUSES.map((_, i) => i);
    const walls = solids(all);
    for (const r of HOUSE_LOTS.map(houseBase))
      for (const w of solids()) expect(r.x < w.x + w.w && r.x + r.w > w.x && r.y < w.y + w.h && r.y + r.h > w.y).toBe(false);
    for (let i = 0; i < HOUSE_LOTS.length; i++) {
      const d = houseDoor(i);
      expect(moveFeet(d.x, d.y, 0, 0, walls)).toEqual(d);
      expect(findPath(START, d, walls)).not.toBeNull();
    }
    // a house built is in the way
    const mid = houseBase(HOUSE_LOTS[0]);
    expect(moveFeet(mid.x + mid.w / 2, mid.y + mid.h + 7, 0, -12, solids([0])).y).toBeGreaterThan(mid.y + mid.h);
    expect(solids([0])).toBe(solids([0]));
  });
});

describe("the orchard", () => {
  it("has one fruit to a row, each bearing from its level", () => {
    expect(ORCHARD_TREES).toHaveLength(TREE_COUNT);
    expect(fruitOfTree(0)).toBe(FRUITS[0]);
    expect(fruitOfTree(ORCHARD_COLS)).toBe(FRUITS[1]);
    const f = atLevel(1);
    expect(treeStage(f, 0, T)).toBe("ready");
    expect(treeStage(f, ORCHARD_COLS, T)).toBe("locked");
    expect(orderableItems(f)).toContain("apple");
    expect(orderableItems(f)).not.toContain("orange");
  });

  it("picks a ripe tree into the barn, and the tree bears again after its time", () => {
    const f = atLevel(1);
    const r = pickTree(f, 0, T)!;
    expect(r.farm.barn.apple).toBe(FRUITS[0].yield);
    expect(r.farm.xp).toBe(f.xp + FRUITS[0].xp);
    expect(treeStage(r.farm, 0, T)).toBe("growing");
    expect(pickTree(r.farm, 0, T)).toBeNull();
    expect(treeStage(r.farm, 0, T + FRUITS[0].growMinutes * MIN)).toBe("ready");
    expect(pickTree(f, ORCHARD_COLS, T)).toBeNull();
    expect(parseFarm(JSON.stringify(r.farm)).trees[0]).toBe(T + FRUITS[0].growMinutes * MIN);
  });

  it("puts every tree where it can be walked to and picked", () => {
    const walls = solids(HOUSES.map((_, i) => i));
    for (let i = 0; i < TREE_COUNT; i += 3) {
      const spot = worldObjects(emptyFarm()).find((o) => o.kind === "tree" && o.i === i)!.spot;
      expect(moveFeet(spot.x, spot.y, 0, 0, walls)).toEqual(spot);
      expect(findPath(houseDoor(ORCHARD_HOUSES[0]), spot, walls)).not.toBeNull();
    }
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

  it("does whatever needs doing when not told: the ripe and the goods, the hungry, the sowing, the watering", () => {
    let f = placeAnimal(plant(atLevel(2), 0, "wheat", T), 0, "chicken");
    f = { ...f, barn: { wheat: 1 } };
    const at = T + 3 * MIN;
    expect(nextWork(f, "auto", at, { taken: none, coins: 5 })).toEqual({ kind: "harvest", plot: 0 });
    expect(nextWork(f, "auto", at, { taken: new Set(["plot:0"]), coins: 5 })).toEqual({ kind: "feed", pen: 0 });
    expect(nextWork(f, "auto", at, { taken: new Set(["plot:0", "pen:0"]), coins: 5 })).toMatchObject({ kind: "plant" });
  });

  it("sows wheat when the plot's own seed is too dear, and says when there is no money even for that", () => {
    let f = plant(atLevel(3), 0, "tomato", T);
    f = harvest(f, 0, T + 61 * MIN)!.farm;
    f = { ...f, plots: f.plots.slice(0, 1), village: [{ job: "auto" }] };
    expect(nextWork(f, "crops", T, { taken: none, coins: 3 })).toEqual({ kind: "plant", plot: 0, crop: "wheat" });
    expect(outOfSeedMoney(f, 3, T)).toBe(false);
    expect(outOfSeedMoney(f, 0, T)).toBe(true);
    // no one looks after the crops: nothing to say
    expect(outOfSeedMoney({ ...f, village: [{ job: "animals", told: true }] }, 0, T)).toBe(false);
  });

  it("picks the ripe fruit, nearest first, and none of a row not yet bearing", () => {
    const f = atLevel(1);
    expect(nextWork(f, "fruit", T, { taken: none, coins: 0, near: (w) => (w.kind === "pick" ? Math.abs(w.tree - 3) : 99) })).toEqual({ kind: "pick", tree: 3 });
    const all = new Set(Array.from({ length: ORCHARD_COLS }, (_, i) => `tree:${i}`));
    expect(nextWork(f, "fruit", T, { taken: all, coins: 0 })).toBeNull();
    const r = doWork(f, { kind: "pick", tree: 3 }, T, 0)!;
    expect(r.item).toBe("apple");
    expect(canWork(r.farm, { kind: "pick", tree: 3 }, T, 0)).toBe(false);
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
