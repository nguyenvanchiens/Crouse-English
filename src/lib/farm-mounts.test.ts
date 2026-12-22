import { describe, expect, it } from "vitest";
import { MOUNTS } from "@/content/mounts";
import { NOTEBOOK } from "@/content/farm-talk";
import { MOUNT_SHEET } from "@/components/farm/mount-sheet";
import { MOUNT_VIEW_SHEET } from "@/components/farm/mount-view-sheet";
import { FLYER_SHEET } from "@/components/farm/flyer-sheet";
import { WORLD_H, WORLD_W, freeSpot, solids, LAKE } from "./farm-world";
import { emptyFarm, ownedWords, parseFarm } from "./farm";
import { buyMount, canBuyMount, flyingNow, parseStable, pickMount, ridingNow, toggleRide } from "./farm-mounts";

describe("the mounts", () => {
  it("each has its art, a price and a speed that rise together, and a seat on its back", () => {
    let last = { price: 0, speed: 1, unlock: 0 };
    for (const m of MOUNTS) {
      // a flying mount from the side, the front and behind, each with its wings' beat; the others walking and both ways
      if (m.fly) {
        const art = FLYER_SHEET[m.id as keyof typeof FLYER_SHEET];
        expect(art.side.length).toBeGreaterThanOrEqual(2);
        expect(art.front.length).toBeGreaterThanOrEqual(2);
        expect(art.back.length).toBeGreaterThanOrEqual(2);
      } else {
        expect(MOUNT_SHEET[m.id as keyof typeof MOUNT_SHEET]).toBeTruthy();
        expect(MOUNT_VIEW_SHEET[m.id as keyof typeof MOUNT_VIEW_SHEET]).toBeTruthy();
      }
      expect(m.price).toBeGreaterThan(last.price);
      expect(m.speed).toBeGreaterThan(last.speed);
      expect(m.unlock).toBeGreaterThanOrEqual(last.unlock);
      expect(m.seat.x).toBeGreaterThan(0.2);
      expect(m.seat.x).toBeLessThan(0.6);
      expect(m.seat.y).toBeGreaterThan(0.05);
      expect(m.seat.y).toBeLessThan(m.fly ? 0.7 : 0.5);
      expect(m.about.vi.length).toBeGreaterThan(10);
      expect(NOTEBOOK.some((w) => w.id === `pet:${m.id}`)).toBe(true);
      last = m;
    }
    expect(MOUNTS.filter((m) => !m.fly).every((m) => m.speed <= 2.2)).toBe(true);
    expect(MOUNTS[MOUNTS.length - 1].speed).toBeLessThanOrEqual(3);
    // the flying ones come last, the dearest
    const firstFly = MOUNTS.findIndex((m) => m.fly);
    expect(firstFly).toBeGreaterThan(0);
    expect(MOUNTS.slice(firstFly).every((m) => (m.fly ?? 0) > 0)).toBe(true);
  });

  it("are bought once each, by level, and the farmer gets on the one bought", () => {
    let f = emptyFarm();
    expect(canBuyMount(f, "pony", 1)).toBe(false);
    expect(ridingNow(f)).toBeNull();
    f = buyMount(f, "pony", 2)!;
    expect(f.stable).toEqual({ owned: ["pony"], pick: "pony", riding: true });
    expect(ridingNow(f)?.id).toBe("pony");
    expect(buyMount(f, "pony", 2)).toBeNull();
    expect(ownedWords(f)).toContain("pet:pony");
    f = toggleRide(f);
    expect(ridingNow(f)).toBeNull();
    f = buyMount(f, "horse", 4)!;
    expect(ridingNow(f)?.id).toBe("horse");
    f = pickMount(f, "pony")!;
    expect(ridingNow(f)?.id).toBe("pony");
    expect(pickMount(f, "unicorn")).toBeNull();
    // nothing to get on without a mount
    expect(toggleRide(emptyFarm())).toEqual(emptyFarm());
  });

  it("a flying mount flies, and landing over the lake puts the farmer down on its shore", () => {
    let f = buyMount(emptyFarm(), "eagle", 9)!;
    expect(flyingNow(f)).toBe(true);
    f = toggleRide(f);
    expect(flyingNow(f)).toBe(false);
    expect(flyingNow(buyMount(emptyFarm(), "pony", 2)!)).toBe(false);
    const walls = solids();
    const mid = { x: LAKE.x + 30, y: LAKE.y + LAKE.h / 2 };
    const down = freeSpot(mid.x, mid.y, walls, { w: WORLD_W, h: WORLD_H });
    expect(down).not.toEqual(mid);
    expect(freeSpot(down.x, down.y, walls)).toEqual(down);
    // where nothing is in the way, it stays put
    expect(freeSpot(60, 60, walls)).toEqual({ x: 60, y: 60 });
  });

  it("is kept with the farm, an old save with none", () => {
    const f = buyMount(emptyFarm(), "pony", 2)!;
    expect(parseFarm(JSON.stringify(f)).stable).toEqual(f.stable);
    expect(parseStable({ owned: ["pony", "griffin", "pony"], pick: "griffin", riding: true })).toEqual({ owned: ["pony"], pick: "pony", riding: true });
    expect(parseStable(undefined)).toEqual({ owned: [], pick: null, riding: false });
  });
});
