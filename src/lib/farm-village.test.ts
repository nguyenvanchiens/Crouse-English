import { describe, expect, it } from "vitest";
import { CROPS, FRUITS, GARDEN_HOUSES, HOUSES, LEVEL_XP, ORCHARD_COLS, ORCHARD_HOUSES, STREET_HOUSES, TREE_COUNT, VILLAGERS, VILLAGE_SPARE, animalById, cropById, fruitOfTree } from "@/content/farm";
import { emptyFarm, harvest, orderableItems, parseFarm, pickTree, placeAnimal, plant, treeStage, type FarmState } from "./farm";
import { animalToBuy, askLate, buildHouse, builtHouses, canAskLate, canWork, dayTime, doWork, houseOffer, isBuilt, jobOf, nextHouse, nextWork, nightOf, onDuty, outOfSeedMoney, setJob, sowable, workKey } from "./farm-village";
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
    // sent home, and back to work
    const home = setJob(f, first, "rest");
    expect(jobOf(home, first)).toBe("rest");
    expect(nextWork(home, jobOf(home, first), T, { taken: none, coins: 0 })).toBeNull();
    expect(parseFarm(JSON.stringify(home)).groveRest).toEqual([true]);
    expect(jobOf(setJob(home, first, "fruit"), first)).toBe("fruit");
    expect(setJob(f, first, "auto")).toBe(f);
    expect(setJob(f, second, "rest")).toBe(f);
    expect(parseFarm(JSON.stringify(f)).grove).toBe(1);
    expect(parseFarm(JSON.stringify({ ...f, grove: 99 })).grove).toBe(ORCHARD_HOUSES.length);
  });

  it("has a villager, a lot and a door for every house", () => {
    expect(VILLAGERS).toHaveLength(HOUSES.length);
    expect(HOUSE_LOTS).toHaveLength(HOUSES.length);
    expect(STREET_HOUSES.length + ORCHARD_HOUSES.length + GARDEN_HOUSES.length).toBe(HOUSES.length);
  });

  it("keeps the villagers, at work or at home, through a save", () => {
    const f = setJob(buildHouse(atLevel(5), 0), 0, "rest");
    expect(jobOf(f, 0)).toBe("rest");
    expect(jobOf(setJob(f, 0, "auto"), 0)).toBe("auto");
    expect(setJob(f, 0, "fruit")).toBe(f);
    expect(parseFarm(JSON.stringify(f)).village).toEqual([{ job: "rest", told: true }]);
    // the one-job orders of before: back to work
    expect(parseFarm(JSON.stringify({ ...f, village: [{ job: "animals", told: true }, { job: "crops", told: true }] })).village).toEqual([{ job: "auto" }, { job: "auto" }]);
    expect(parseFarm(JSON.stringify({ ...f, village: [{ job: "dance", told: true }, 7] })).village).toEqual([{ job: "auto" }, { job: "auto" }]);
    expect(parseFarm(JSON.stringify({ ...f, village: undefined })).village).toEqual([]);
    // from before villagers worked on their own: whatever needs doing
    expect(parseFarm(JSON.stringify({ ...f, village: [{ job: "rest" }] })).village).toEqual([{ job: "auto" }]);
  });

  it("shows the next lot for sale and the houses built, on the map", () => {
    const lots = (f: FarmState) => worldObjects(f).filter((o) => o.kind === "house").map((o) => o.i);
    expect(lots(emptyFarm())).toEqual([0, ORCHARD_HOUSES[0], GARDEN_HOUSES[0]]);
    expect(lots(buildHouse(atLevel(3), 0))).toEqual([0, 1, ORCHARD_HOUSES[0], GARDEN_HOUSES[0]]);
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
  it("sows what the orders and the animals need first, else a mix of the crops the farm has unlocked", () => {
    const f = atLevel(4);
    const unlocked = CROPS.filter((c) => c.unlock <= 4).map((c) => c.id);
    // over the plots and some time, more than one kind of crop, and only unlocked ones the purse can pay
    const picks = new Set<string>();
    for (let i = 0; i < f.plots.length; i++) for (let t = 0; t < 6; t++) picks.add(sowable(f, i, 99, T + t * 10 * MIN)!);
    expect(picks.size).toBeGreaterThan(1);
    for (const p of picks) expect(unlocked).toContain(p);
    // the same pick while a villager walks to the plot
    expect(sowable(f, 0, 99, T)).toBe(sowable(f, 0, 99, T + MIN));
    // the cheapest only, when that is all the money pays for
    expect(sowable(f, 0, cropById("wheat")!.seedCost, T)).toBe("wheat");
    expect(sowable(f, 0, 0, T)).toBeNull();
    // a chicken to feed and no wheat in the barn: wheat
    expect(sowable(placeAnimal(f, 0, "chicken"), 0, 99, T)).toBe("wheat");
    // an order for carrots the barn cannot fill: carrots
    const ordered: FarmState = { ...f, slots: [{ order: { id: "o", template: 0, lines: [{ item: "carrot", qty: 4 }], coins: 1, xp: 1 }, wait: 0 }, ...f.slots.slice(1)] as FarmState["slots"] };
    expect(sowable(ordered, 0, 99, T)).toBe("carrot");
    expect(sowable({ ...ordered, barn: { carrot: 9 } }, 0, 99, T)).not.toBe(undefined);
  });

  it("does everything at work: the ripe and the goods, the hungry, the sowing, the watering", () => {
    let f = placeAnimal(plant(atLevel(2), 0, "wheat", T), 0, "chicken");
    f = plant(f, 1, "carrot", T);
    f = { ...f, barn: { wheat: 1 } };
    const at = T + 3 * MIN;
    expect(nextWork(f, "auto", at, { taken: none, coins: 5 })).toEqual({ kind: "harvest", plot: 0 });
    expect(nextWork(f, "auto", at, { taken: new Set(["plot:0"]), coins: 5 })).toEqual({ kind: "feed", pen: 0 });
    expect(nextWork(f, "auto", at, { taken: new Set(["plot:0", "pen:0"]), coins: 5 })).toMatchObject({ kind: "plant" });
    // no money for seeds: the crop to water
    expect(nextWork(f, "auto", at, { taken: new Set(["plot:0", "pen:0"]), coins: 0 })).toEqual({ kind: "water", plot: 1 });
    // at home: nothing
    expect(nextWork(f, "rest", at, { taken: none, coins: 99 })).toBeNull();
  });

  it("buys an animal for an empty pen when the coins left after the seeds can spare it", () => {
    // every plot growing, and its watering asked of the learner: nothing else to do
    let f = atLevel(4);
    f = f.plots.reduce((g, _, i) => plant(g, i, "wheat", T), f);
    const asked = f.plots.map((_, i) => `plot:${i}`);
    const cost = animalById("chicken")!.cost;
    expect(nextWork(f, "auto", T, { taken: new Set(asked), coins: cost + VILLAGE_SPARE - 1 })).toBeNull();
    const w = nextWork(f, "auto", T, { taken: new Set(asked), coins: 999 })!;
    expect(w).toMatchObject({ kind: "buy", pen: 0 });
    // the kind the farm has fewest of, the dearer between equals
    expect(animalToBuy(f, 999)).toBe("cow");
    expect(animalToBuy(placeAnimal(f, 0, "cow"), 999)).toBe("sheep");
    expect(animalToBuy(f, cost + VILLAGE_SPARE)).toBe("chicken");
    expect(animalToBuy(atLevel(1), 999)).toBeNull();
    // one at a time
    expect(nextWork(f, "auto", T, { taken: new Set([...asked, workKey(w)]), coins: 999 })).toBeNull();
    const r = doWork(f, w, T, 999)!;
    expect(r.cost).toBe(animalById((w as { animal: string }).animal)!.cost);
    expect(r.farm.pens[0].animal).toBe((w as { animal: string }).animal);
    expect(canWork(f, w, T, 10)).toBe(false);
  });

  it("stocks an empty fish pond with fish, never a pen with them", () => {
    let f = atLevel(7);
    f = f.plots.reduce((g, _, i) => plant(g, i, "wheat", T), f);
    f = { ...f, pens: [{ animal: "cow", readyAt: T + 99 * MIN }, { animal: "cow", readyAt: T + 99 * MIN }, { animal: null, readyAt: null, water: true }, { animal: null, readyAt: null, water: true }] };
    const asked = new Set(f.plots.map((_, i) => `plot:${i}`));
    const w = nextWork(f, "auto", T, { taken: asked, coins: 999 })!;
    expect(w).toMatchObject({ kind: "buy" });
    expect(f.pens[(w as { pen: number }).pen].water).toBe(true);
    expect(animalById((w as { animal: string }).animal)!.water).toBe(true);
    expect(animalToBuy(f, 999, true)).toBe("lobster");
    expect(animalToBuy(f, 999)).not.toBe("lobster");
  });

  it("says when there is no money even for the cheapest seed, while someone is at work", () => {
    let f = plant(atLevel(3), 0, "tomato", T);
    f = harvest(f, 0, T + 61 * MIN)!.farm;
    f = { ...f, plots: f.plots.slice(0, 1), village: [{ job: "auto" }] };
    expect(nextWork(f, "auto", T, { taken: none, coins: 3 })).toMatchObject({ kind: "plant", plot: 0 });
    expect(outOfSeedMoney(f, 3, T)).toBe(false);
    expect(outOfSeedMoney(f, 0, T)).toBe(true);
    // everyone at home: nothing to say
    expect(outOfSeedMoney({ ...f, village: [{ job: "rest", told: true }] }, 0, T)).toBe(false);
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
    const w = nextWork(f, "auto", T, { taken: none, coins: 99, near: (x) => ("plot" in x ? Math.abs(x.plot - 4) : 9) });
    expect(w).toMatchObject({ kind: "plant", plot: 4 });
  });

  it("spends the purse once over the plots it plans", () => {
    const f = atLevel(1);
    const c = cropById("wheat")!.seedCost;
    // enough for two seeds: two plots are planned, the rest wait
    const planned = new Set<string>();
    for (let k = 0; k < 6; k++) {
      const w = nextWork(f, "auto", T, { taken: planned, coins: c * 2 });
      if (!w) break;
      planned.add(workKey(w));
    }
    expect(planned.size).toBe(2);
  });

  it("looks after the animals: collects, then feeds from the barn", () => {
    let f = placeAnimal(atLevel(2), 0, "chicken");
    f = f.plots.reduce((g, _, i) => plant(g, i, "wheat", T), f);
    const asked = new Set(f.plots.map((_, i) => `plot:${i}`));
    expect(nextWork(f, "auto", T, { taken: asked, coins: 0 })).toBeNull();
    f = { ...f, barn: { wheat: 1 } };
    expect(nextWork(f, "auto", T, { taken: asked, coins: 0 })).toEqual({ kind: "feed", pen: 0 });
    const fed = doWork(f, { kind: "feed", pen: 0 }, T, 0)!;
    expect(fed.farm.barn.wheat).toBe(0);
    const ready = T + 21 * MIN;
    expect(nextWork(fed.farm, "auto", ready, { taken: asked, coins: 0 })).toEqual({ kind: "collect", pen: 0 });
    const got = doWork(fed.farm, { kind: "collect", pen: 0 }, ready, 0)!;
    expect(got.farm.barn.egg).toBe(1);
    expect(got.item).toBe("egg");
  });

  it("does the work only while it can still be done, and leaves watering to the learner", () => {
    const f = plant(atLevel(1), 0, "wheat", T);
    const at = T + 3 * MIN;
    const r = doWork(f, { kind: "harvest", plot: 0 }, at, 0)!;
    expect(r.farm.barn.wheat).toBe(2);
    // the goods, not the farmer's XP
    expect(r.farm.xp).toBe(f.xp);
    expect(cropById("wheat")!.xp).toBeGreaterThan(0);
    expect(doWork(r.farm, { kind: "harvest", plot: 0 }, at, 0)).toBeNull();
    const sown = doWork(r.farm, { kind: "plant", plot: 0, crop: "wheat" }, at, 5)!;
    expect(sown.cost).toBe(1);
    expect(sown.farm.plots[0].crop).toBe("wheat");
    expect(canWork(r.farm, { kind: "plant", plot: 0, crop: "wheat" }, at, 0)).toBe(false);
    expect(doWork(sown.farm, { kind: "water", plot: 0 }, at, 5)).toBeNull();
  });
});

describe("the villagers' working day", () => {
  // by the learner's own clock
  const at = (h: number, m = 0) => new Date(2026, 11, 20, h, m).getTime();
  const built = () => buildHouse(atLevel(HOUSES[0].unlock), 0);

  it("works from six in the morning to ten at night, and sleeps the rest", () => {
    expect(dayTime(at(6))).toBe(true);
    expect(dayTime(at(21, 59))).toBe(true);
    expect(dayTime(at(22))).toBe(false);
    expect(dayTime(at(3))).toBe(false);
    expect(dayTime(at(5, 59))).toBe(false);
    expect(onDuty(built(), 0, at(12))).toBe(true);
    expect(onDuty(built(), 0, at(23))).toBe(false);
  });

  it("counts the small hours with the night before", () => {
    expect(nightOf(at(23))).toBe("2026-12-20");
    expect(nightOf(at(2))).toBe("2026-12-19");
    expect(nightOf(at(7))).toBe("2026-12-20");
  });

  it("works one more hour at night when asked, once a night", () => {
    const f = built();
    expect(canAskLate(f, 0, at(12))).toBe(false);
    expect(canAskLate(f, 0, at(22, 30))).toBe(true);
    const late = askLate(f, 0, at(22, 30));
    expect(onDuty(late, 0, at(23, 29))).toBe(true);
    expect(onDuty(late, 0, at(23, 31))).toBe(false);
    expect(canAskLate(late, 0, at(23, 40))).toBe(false);
    expect(askLate(late, 0, at(23, 40))).toBe(late);
    // after midnight it is still the same night
    expect(canAskLate(late, 0, at(1) + 86_400_000)).toBe(false);
    // the next night it can be asked again, and the farm keeps it through a reload
    expect(canAskLate(late, 0, at(22, 30) + 86_400_000)).toBe(true);
    expect(parseFarm(JSON.stringify(late)).late).toEqual(late.late);
    // a house not built has no villager to ask
    expect(canAskLate(atLevel(1), 0, at(23))).toBe(false);
  });
});
