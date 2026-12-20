import { describe, expect, it } from "vitest";
import { DEBRIS, GARDEN, GARDEN_HOUSES, HOUSES, ITEMS, LEVEL_XP, VILLAGERS } from "@/content/farm";
import { NOTEBOOK } from "@/content/farm-talk";
import { addPlots, clearDebris, debrisKind, emptyFarm, hitDebris, ownedWords, parseFarm, type Debris, type FarmState } from "./farm";
import { freeSpots, growGarden } from "./farm-garden";
import { buildHouse, canWork, doWork, isBuilt, jobOf, nextWork, setJob } from "./farm-village";
import {
  DEBRIS_SPOTS,
  GARDEN_LOT,
  HOUSE_LOTS,
  SHELF_ITEMS,
  START,
  WOODPILE,
  debrisObject,
  debrisSpotFree,
  findPath,
  liveDebris,
  moveFeet,
  plotRect,
  solids,
  worldObjects,
} from "./farm-world";

const T = 10_000_000_000;
const MIN = 60_000;
const HOUR = 60 * MIN;
/** dice that go round a fixed list, so a test sees the same garden every run */
const dice = (...xs: number[]) => {
  let k = 0;
  return () => xs[k++ % xs.length];
};
const roll = dice(0.13, 0.71, 0.42, 0.95, 0.28, 0.6, 0.05, 0.84);
const withDebris = (list: Partial<Debris>[], f: FarmState = emptyFarm()): FarmState => ({
  ...f,
  debrisAt: T + HOUR,
  debris: list.map((d, k) => ({ spot: freeSpots(f)[k], kind: "weed", at: T, hits: 0, ...d })),
});
const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

describe("the garden's spots", () => {
  const walls = solids(HOUSES.map((_, i) => i), true);

  it("has plenty of places for things to come up, apart from each other", () => {
    expect(DEBRIS_SPOTS.length).toBeGreaterThan(60);
    for (const [k, a] of DEBRIS_SPOTS.entries())
      for (const b of DEBRIS_SPOTS.slice(k + 1)) expect(Math.abs(a.x - b.x) >= 18 || Math.abs(a.y - b.y) >= 16).toBe(true);
  });

  it("keeps them off the buildings, the lots, the woodpile and anything in the way, and each can be walked to", () => {
    for (let i = 0; i < DEBRIS_SPOTS.length; i++) {
      const o = debrisObject(i);
      for (const w of walls) expect(overlaps(o.rect, w)).toBe(false);
      for (const lot of [...HOUSE_LOTS, WOODPILE]) expect(overlaps(o.rect, lot)).toBe(false);
      expect(moveFeet(o.spot.x, o.spot.y, 0, 0, walls)).toEqual(o.spot);
    }
    // a sample across the map (a path for every one is slow): all reachable from the start
    for (let i = 0; i < DEBRIS_SPOTS.length; i += 7) expect(findPath(START, debrisObject(i).spot, walls)).not.toBeNull();
  }, 20_000);

  it("lets the field grow over the spots of the land not bought yet, never over a plot", () => {
    const f = emptyFarm();
    const under = DEBRIS_SPOTS.findIndex((p) => overlaps({ x: p.x - 9, y: p.y - 12, w: 18, h: 14 }, plotRect(0)));
    if (under >= 0) expect(debrisSpotFree(f, under)).toBe(false);
    const free = freeSpots(f);
    expect(free.length).toBeGreaterThan(40);
    for (const s of free) for (let i = 0; i < f.plots.length; i++) expect(overlaps(debrisObject(s).rect, plotRect(i))).toBe(false);
  });

  it("puts the gardener's shed in the clearing north of the farm, its door reachable", () => {
    expect(HOUSE_LOTS[GARDEN_HOUSES[0]]).toBe(GARDEN_LOT);
    expect(VILLAGERS[GARDEN_HOUSES[0]].name).toBe("Tom");
  });
});

describe("the garden growing", () => {
  it("starts a farm's garden with a few things, one of them a grown tree", () => {
    const f = growGarden(emptyFarm(), T, roll);
    expect(f.debris).toHaveLength(GARDEN.start);
    expect(f.debris.filter((d) => debrisKind(d, T) === "tree")).toHaveLength(1);
    expect(f.debrisAt).toBeGreaterThan(T);
    expect(new Set(f.debris.map((d) => d.spot)).size).toBe(f.debris.length);
    // nothing new before the wait is over: the same farm
    expect(growGarden(f, T + MIN, roll)).toBe(f);
  });

  it("catches up on the time away, a thing every while, never past the most there can be", () => {
    const f = growGarden(emptyFarm(), T, roll);
    const later = growGarden(f, f.debrisAt + 1, roll);
    expect(later.debris).toHaveLength(GARDEN.start + 1);
    expect(later.debris.at(-1)!.at).toBe(f.debrisAt);
    const days = growGarden(f, T + 48 * HOUR, roll);
    expect(days.debris).toHaveLength(GARDEN.max);
    expect(days.debrisAt).toBeGreaterThan(T + 48 * HOUR);
    // once full it waits for room
    expect(growGarden(days, T + 48 * HOUR + 1, roll)).toBe(days);
  });

  it("drops what was under land bought since", () => {
    let f = emptyFarm();
    const bought = addPlots({ ...f, xp: LEVEL_XP[5] });
    const spot = DEBRIS_SPOTS.findIndex((_, i) => debrisSpotFree(f, i) && !debrisSpotFree(bought, i));
    expect(spot).toBeGreaterThanOrEqual(0);
    f = { ...bought, debrisAt: T + HOUR, debris: [{ spot, kind: "rock", at: T, hits: 0 }] };
    expect(liveDebris(f)).toEqual([]);
    expect(growGarden(f, T, roll).debris).toEqual([]);
  });

  it("grows a sapling left alone into a tree", () => {
    const d: Debris = { spot: 0, kind: "sapling", at: T, hits: 0 };
    expect(debrisKind(d, T + GARDEN.treeHours * HOUR - 1)).toBe("sapling");
    expect(debrisKind(d, T + GARDEN.treeHours * HOUR)).toBe("tree");
  });
});

describe("clearing the garden", () => {
  it("takes a chop for each of a tree's hits, gives its logs and XP, and leaves its stump to dig up", () => {
    let f = withDebris([{ kind: "sapling", at: T - 10 * HOUR }]);
    const spot = f.debris[0].spot;
    for (let k = 1; k < DEBRIS.tree.hits; k++) {
      const r = hitDebris(f, spot, T)!;
      expect(r).toMatchObject({ kind: "tree", done: false, left: DEBRIS.tree.hits - k });
      f = r.farm;
    }
    const r = hitDebris(f, spot, T)!;
    expect(r).toMatchObject({ kind: "tree", done: true, item: "log", qty: DEBRIS.tree.qty, xp: DEBRIS.tree.xp });
    expect(r.farm.debris).toEqual([{ spot, kind: "stump", at: T, hits: 0 }]);
    expect(r.farm.barn.log).toBe(DEBRIS.tree.qty);
    expect(r.farm.xp).toBe(DEBRIS.tree.xp);
    // the stump: two digs, one more log
    const dug = hitDebris(r.farm, spot, T)!;
    expect(dug).toMatchObject({ kind: "stump", done: false, left: 1 });
    const gone = hitDebris(dug.farm, spot, T)!;
    expect(gone).toMatchObject({ kind: "stump", done: true, item: "log", qty: DEBRIS.stump.qty });
    expect(gone.farm.debris).toEqual([]);
    expect(gone.farm.barn.log).toBe(DEBRIS.tree.qty + DEBRIS.stump.qty);
    expect(hitDebris(gone.farm, spot, T)).toBeNull();
  });

  it("pulls up weeds at a tap, for XP only; breaks a rock into stones", () => {
    const f = withDebris([{ kind: "weed" }, { kind: "rock" }]);
    const [weed, rock] = f.debris.map((d) => d.spot);
    const w = hitDebris(f, weed, T)!;
    expect(w).toMatchObject({ kind: "weed", done: true, qty: 0, xp: DEBRIS.weed.xp });
    expect(w.farm.barn).toEqual({});
    const c = clearDebris(f, rock, T)!;
    expect(c).toMatchObject({ kind: "rock", done: true, item: "stone", qty: DEBRIS.rock.qty });
  });

  it("keeps the garden through a save, and throws away what makes no sense", () => {
    const f = { ...withDebris([{ kind: "rock", hits: 1 }, { kind: "sapling" }]), garden: 1, gardenRest: true };
    const back = parseFarm(JSON.stringify(f));
    expect(back.debris).toEqual(f.debris);
    expect(back.debrisAt).toBe(f.debrisAt);
    expect(back.garden).toBe(1);
    expect(back.gardenRest).toBe(true);
    const bad = parseFarm(JSON.stringify({ ...f, garden: 9, debris: [{ spot: 3, kind: "tree" }, { spot: 4, kind: "weed" }, { spot: 4, kind: "rock" }, 7, { spot: 5, kind: "stump", hits: 1 }] }));
    expect(bad.garden).toBe(1);
    expect(bad.debris).toEqual([{ spot: 4, kind: "weed", at: 0, hits: 0 }, { spot: 5, kind: "stump", at: 0, hits: 1 }]);
    expect(parseFarm("{}")).toMatchObject({ garden: 0, gardenRest: false, debris: [], debrisAt: 0 });
  });

  it("puts the garden on the map to tap: a tree by its whole crown", () => {
    const f = withDebris([{ kind: "sapling", at: T - 10 * HOUR }, { kind: "weed" }]);
    const objs = worldObjects(f, T).filter((o) => o.kind === "debris");
    expect(objs.map((o) => o.i)).toEqual(f.debris.map((d) => d.spot));
    expect(objs[0].hit!.h).toBeGreaterThan(objs[1].hit!.h);
  });

  it("keeps logs and stones off the barn's shelves, sells them, and teaches their words", () => {
    expect(ITEMS.log.yard && ITEMS.stone.yard).toBe(true);
    expect(SHELF_ITEMS).not.toContain("log");
    expect(SHELF_ITEMS).not.toContain("stone");
    expect(ownedWords({ ...emptyFarm(), barn: { log: 2, wheat: 1 } })).toEqual(["garden:log", "item:wheat"]);
    for (const k of Object.keys(DEBRIS)) expect(NOTEBOOK.some((w) => w.id === `garden:${k}`)).toBe(true);
    expect(NOTEBOOK.some((w) => w.id === "item:log")).toBe(false);
  });
});

describe("the gardener", () => {
  const g = GARDEN_HOUSES[0];
  const atLevel = (level: number, f: FarmState = emptyFarm()): FarmState => ({ ...f, xp: LEVEL_XP[level - 1] });

  it("moves in once the shed is built, and clears the garden nearest first", () => {
    expect(buildHouse(atLevel(HOUSES[g].unlock - 1), g).garden).toBe(0);
    const f = buildHouse(atLevel(HOUSES[g].unlock, withDebris([{ kind: "weed" }, { kind: "sapling", at: T - 10 * HOUR }])), g);
    expect(f.garden).toBe(1);
    expect(isBuilt(f, g)).toBe(true);
    expect(jobOf(f, g)).toBe("tidy");
    const [a, b] = f.debris.map((d) => d.spot);
    const near = (spot: number) => (spot === b ? 1 : 5);
    const w = nextWork(f, "tidy", T, { taken: new Set(), coins: 0, near: (x) => near((x as { spot: number }).spot) })!;
    expect(w).toEqual({ kind: "clear", spot: b });
    // two never go for the same one
    expect(nextWork(f, "tidy", T, { taken: new Set([`debris:${b}`]), coins: 0 })).toEqual({ kind: "clear", spot: a });
    const r = doWork(f, w, T, 0)!;
    // the logs, not the farmer's XP
    expect(r).toMatchObject({ item: "log", qty: DEBRIS.tree.qty });
    expect(r.farm.xp).toBe(f.xp);
    // the tree's stump is left, the next thing to clear there
    expect(r.farm.debris.map((d) => `${d.spot}:${d.kind}`)).toEqual([`${a}:weed`, `${b}:stump`]);
    expect(canWork(r.farm, w, T, 0)).toBe(true);
    const s = doWork(r.farm, w, T, 0)!;
    expect(s.farm.debris.map((d) => d.spot)).toEqual([a]);
    expect(canWork(s.farm, w, T, 0)).toBe(false);
  });

  it("stays at home when told to, and goes back to work", () => {
    const f = buildHouse(atLevel(HOUSES[g].unlock, withDebris([{ kind: "weed" }])), g);
    const home = setJob(f, g, "rest");
    expect(jobOf(home, g)).toBe("rest");
    expect(nextWork(home, jobOf(home, g), T, { taken: new Set(), coins: 0 })).toBeNull();
    expect(jobOf(setJob(home, g, "tidy"), g)).toBe("tidy");
    expect(setJob(f, g, "auto")).toBe(f);
  });
});
