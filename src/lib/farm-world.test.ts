import { describe, expect, it } from "vitest";
import { PEN_PAIR, PEN_PRICES, PLOT_PRICES, PLOT_ROW, START_PENS, START_PLOTS } from "@/content/farm";
import { emptyFarm } from "./farm";
import { BARN, START, WORLD_H, WORLD_W, moveFeet, nearest, objectAt, penRect, plotRect, solids, worldObjects } from "./farm-world";

const inside = (r: { x: number; y: number; w: number; h: number }) => r.x >= 0 && r.y >= 0 && r.x + r.w <= WORLD_W && r.y + r.h <= WORLD_H;

describe("farm map", () => {
  it("fits every plot and pen the farm can buy on the map, without overlaps", () => {
    const plots = Array.from({ length: START_PLOTS + PLOT_PRICES.length * PLOT_ROW }, (_, i) => plotRect(i));
    const pens = Array.from({ length: START_PENS + PEN_PRICES.length * PEN_PAIR }, (_, i) => penRect(i));
    for (const r of [...plots, ...pens]) expect(inside(r)).toBe(true);
    const all = [...plots, ...pens, ...solids()];
    for (let a = 0; a < all.length; a++)
      for (let b = a + 1; b < all.length; b++) {
        const A = all[a];
        const B = all[b];
        expect(A.x < B.x + B.w && A.x + A.w > B.x && A.y < B.y + B.h && A.y + A.h > B.y).toBe(false);
      }
  });

  it("lists the buildings and one object per plot and pen", () => {
    const objs = worldObjects(emptyFarm());
    expect(objs.filter((o) => o.kind === "plot")).toHaveLength(START_PLOTS);
    expect(objs.filter((o) => o.kind === "pen")).toHaveLength(START_PENS);
    expect(objs.map((o) => o.kind)).toEqual(expect.arrayContaining(["home", "board", "barn", "shop"]));
  });

  it("starts the farmer on open ground, and every spot can be stood on", () => {
    const walls = solids();
    const free = (x: number, y: number) => moveFeet(x, y, 0, 0, walls);
    expect(free(START.x, START.y)).toEqual(START);
    for (const o of worldObjects(emptyFarm())) expect(moveFeet(o.spot.x, o.spot.y, 0, 0, walls)).toEqual(o.spot);
  });
});

describe("moving", () => {
  it("stops at a building and slides along it", () => {
    const below = { x: BARN.x + BARN.w / 2, y: BARN.y + BARN.h + 6 };
    const up = moveFeet(below.x, below.y, 0, -20);
    expect(up.y).toBe(below.y);
    const slide = moveFeet(below.x, below.y, 5, -20);
    expect(slide).toEqual({ x: below.x + 5, y: below.y });
  });
  it("stays on the map", () => {
    expect(moveFeet(5, 100, -50, 0).x).toBeGreaterThan(0);
    expect(moveFeet(200, WORLD_H - 2, 0, 50).y).toBeLessThan(WORLD_H);
  });
});

describe("reach", () => {
  it("finds the object in reach and the one under a tap", () => {
    const objs = worldObjects(emptyFarm());
    const p = plotRect(2);
    expect(nearest(objs, p.x + 16, p.y + 16)).toMatchObject({ kind: "plot", i: 2 });
    expect(nearest(objs, 200, 240)).toBeNull();
    // the gap between two plots still reaches one of them
    const q = plotRect(0);
    expect(nearest(objs, q.x + q.w + 4, q.y + q.h / 2)).toMatchObject({ kind: "plot" });
    // a building is reached from the path below its door
    expect(nearest(objs, BARN.x + BARN.w / 2, BARN.y + BARN.h + 14)).toMatchObject({ kind: "barn" });
    expect(objectAt(objs, p.x + 1, p.y + 1)).toMatchObject({ kind: "plot", i: 2 });
    expect(objectAt(objs, BARN.x + 10, BARN.y + 10)).toMatchObject({ kind: "barn" });
  });
});
