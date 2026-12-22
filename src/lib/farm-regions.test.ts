import { describe, expect, it } from "vitest";
import { ITEMS } from "@/content/farm";
import { REGIONS } from "@/content/regions";
import { emptyFarm, parseFarm } from "./farm";
import { FARM_EXITS, exitAt, exitsOf, findTarget, findsLeft, findsOn, fromFindTarget, pickFind, regionMap, regionWalls, sizeOf } from "./farm-regions";
import { freeSpot, moveFeet, solids } from "./farm-world";

const DAY = "2026-06-10";
const wallsOf = (p: "farm" | "forest" | "beach") => (p === "farm" ? solids() : regionWalls(p));

describe("the lands beyond the farm", () => {
  it("each way out leads to a place whose own way back comes out where it went in", () => {
    for (const from of ["farm", "forest", "beach"] as const)
      for (const e of exitsOf(from)) {
        const back = exitsOf(e.to).find((b) => b.to === from);
        expect(back, `${from} → ${e.to}`).toBeTruthy();
        // arriving over there: on open ground, inside the map, and not in a way out (or it would go straight back)
        const there = sizeOf(e.to);
        expect(e.at.x).toBeGreaterThan(0);
        expect(e.at.x).toBeLessThan(there.w);
        expect(e.at.y).toBeLessThan(there.h);
        expect(freeSpot(e.at.x, e.at.y, wallsOf(e.to), there)).toEqual(e.at);
        expect(exitAt(e.to, e.at.x, e.at.y)).toBeNull();
        // and the way back brings the farmer near this way out
        expect(Math.hypot(back!.at.x - (e.rect.x + e.rect.w / 2), back!.at.y - (e.rect.y + e.rect.h / 2))).toBeLessThan(40);
      }
  });

  it("walking from the arrival spot into the way out reaches it (the edge strip is within the feet's reach)", () => {
    for (const from of ["farm", "forest", "beach"] as const)
      for (const e of exitsOf(from)) {
        const back = exitsOf(e.to).find((b) => b.to === from)!;
        let p = { ...back.at };
        const goal = { x: e.rect.x + e.rect.w / 2, y: e.rect.y + e.rect.h / 2 };
        for (let k = 0; k < 200 && !exitAt(from, p.x, p.y); k++) {
          const dx = goal.x - p.x;
          const dy = goal.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          p = moveFeet(p.x, p.y, (dx / d) * 2, (dy / d) * 2, wallsOf(from), sizeOf(from));
        }
        expect(exitAt(from, p.x, p.y)?.to, `${from} → ${e.to}`).toBe(e.to);
      }
  });

  it("has its finds on open ground, a new handful each day, the same all day", () => {
    for (const id of ["forest", "beach"] as const) {
      const m = regionMap(id);
      for (const s of m.finds) expect(freeSpot(s.x, s.y, regionWalls(id), sizeOf(id)), `${id} ${s.x},${s.y}`).toEqual(s);
      const today = findsOn(id, DAY);
      expect(today).toHaveLength(REGIONS[id].perDay);
      expect(findsOn(id, DAY)).toEqual(today);
      expect(findsOn(id, "2026-06-11")).not.toEqual(today);
      for (const x of today) expect(ITEMS[x.item].wild).toBe(id);
    }
  });

  it("finds a rare one now and then, over a month", () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 30; d++) for (const x of findsOn("forest", `2026-06-${String(d).padStart(2, "0")}`)) seen.add(x.item);
    expect(seen).toContain("truffle");
  });

  it("picks a find up once, into the barn, and it is gone for the day", () => {
    let f = emptyFarm();
    const [first] = findsOn("beach", DAY);
    const r = pickFind(f, "beach", first.spot, DAY)!;
    expect(r.item).toBe(first.item);
    f = r.farm;
    expect(f.barn[first.item]).toBe(1);
    expect(f.xp).toBe(1);
    expect(pickFind(f, "beach", first.spot, DAY)).toBeNull();
    expect(findsLeft(f, "beach", DAY)).toHaveLength(REGIONS.beach.perDay - 1);
    // the next day, everything lies about again
    expect(findsLeft(f, "beach", "2026-06-11")).toHaveLength(REGIONS.beach.perDay);
    expect(parseFarm(JSON.stringify(f)).wild).toEqual(f.wild);
    expect(fromFindTarget(findTarget("beach", 3))).toEqual({ id: "beach", spot: 3 });
    expect(fromFindTarget(findTarget("forest", 12))).toEqual({ id: "forest", spot: 12 });
  });

  it("leaves the farm's road and south trail open to their ways out", () => {
    for (const e of FARM_EXITS) expect(solids().some((w) => w.x < e.rect.x + e.rect.w && w.x + w.w > e.rect.x && w.y < e.rect.y + e.rect.h && w.y + w.h > e.rect.y)).toBe(false);
  });
});
