import { describe, expect, it } from "vitest";
import { CLUES, TREASURE } from "@/content/treasure";
import { HOUSES } from "@/content/farm";
import { emptyFarm, parseFarm } from "./farm";
import { BOTTLE, FEET, TREASURE_PLACES, findPath, nearest, solids, START, treasurePlace, worldObjects } from "./farm-world";
import { bottleWaiting, clueOf, digTreasure, huntOn, openBottle, parseTreasure, seeMapVi } from "./farm-treasure";

const JUNE = new Date(2026, 5, 10, 12).getTime();
const DAY = "2026-06-10";
const walls = solids(HOUSES.map((_, i) => i), true, true);
const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const standable = (p: { x: number; y: number }) => !walls.some((w) => overlaps({ x: p.x - FEET.w / 2, y: p.y - FEET.h, w: FEET.w, h: FEET.h }, w));

describe("the treasure maps", () => {
  it("each tells of a place on the map, with Vietnamese and the words of place to keep", () => {
    expect(new Set(CLUES.map((c) => c.id)).size).toBe(CLUES.length);
    for (const c of CLUES) {
      expect(TREASURE_PLACES[c.place]).toBeTruthy();
      expect(c.en.split(/\s+/).length).toBeLessThan(30);
      expect(c.vi.length).toBeGreaterThan(c.en.length * 0.6);
      expect(c.en.toLowerCase()).toContain(c.key.en.split(" … ")[0]);
    }
  });

  it("bury every treasure on ground the farmer can reach, away from what is used there", () => {
    const f = emptyFarm();
    const fixed = worldObjects(f, JUNE).filter((o) => !["dig", "plot", "pen", "tree", "debris", "weed", "gift", "land", "pens", "ponds", "house"].includes(o.kind));
    for (const [id, p] of Object.entries(TREASURE_PLACES)) {
      expect(standable(p), id).toBe(true);
      // the way there from the farm's start
      expect(findPath(START, p, walls), id).not.toBeNull();
      // standing on it, the dig is what is near, not a building's door
      for (const o of fixed) expect(Math.hypot(o.spot.x - p.x, o.spot.y - p.y), `${id} by ${o.kind}`).toBeGreaterThan(18);
    }
    expect(standable({ x: BOTTLE.x, y: BOTTLE.y - 4 })).toBe(true);
  });
});

describe("the treasure hunt", () => {
  it("finds a bottle each day, its map read, then the treasure dug where the map says", () => {
    let f = emptyFarm();
    expect(bottleWaiting(f, DAY)).toBe(true);
    expect(worldObjects(f, JUNE).some((o) => o.kind === "bottle")).toBe(true);
    const clue = clueOf(DAY);
    f = openBottle(f, DAY, clue.id)!;
    expect(bottleWaiting(f, DAY)).toBe(false);
    expect(openBottle(f, DAY, clue.id)).toBeNull();
    expect(huntOn(f, DAY)).toBe(true);
    const p = treasurePlace(f, JUNE)!;
    expect(p).toEqual(TREASURE_PLACES[clue.place]);
    const objs = worldObjects(f, JUNE);
    expect(objs.some((o) => o.kind === "bottle")).toBe(false);
    expect(nearest(objs, p.x, p.y)?.kind).toBe("dig");
    const r = digTreasure(f, DAY)!;
    expect(r.coins).toBe(TREASURE.coins + TREASURE.english);
    expect(r.english).toBe(true);
    expect(r.farm.xp).toBe(f.xp + TREASURE.xp);
    expect(digTreasure(r.farm, DAY)).toBeNull();
    expect(worldObjects(r.farm, JUNE).some((o) => o.kind === "dig")).toBe(false);
    // the next day, another bottle and another clue
    expect(bottleWaiting(r.farm, "2026-06-11")).toBe(true);
    expect(clueOf("2026-06-11").id).not.toBe(clue.id);
  });

  it("pays less once the map's Vietnamese is looked at", () => {
    let f = openBottle(emptyFarm(), DAY, CLUES[0].id)!;
    f = seeMapVi(f);
    const r = digTreasure(f, DAY)!;
    expect(r.coins).toBe(TREASURE.coins);
    expect(r.english).toBe(false);
  });

  it("skips a clue whose place cannot be dug today, and is kept with the farm", () => {
    const first = clueOf(DAY);
    expect(clueOf(DAY, (c) => c.id !== first.id).id).not.toBe(first.id);
    const f = openBottle(emptyFarm(), DAY, first.id)!;
    expect(parseFarm(JSON.stringify(f)).treasure).toEqual(f.treasure);
    expect(parseTreasure({ day: DAY, clue: "nope" })).toBeNull();
    expect(parseFarm(JSON.stringify({ ...emptyFarm(), treasure: undefined })).treasure).toBeNull();
  });
});
