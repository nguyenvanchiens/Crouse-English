import { describe, expect, it } from "vitest";
import { MOUNTS } from "@/content/mounts";
import { NOTEBOOK } from "@/content/farm-talk";
import { MOUNT_SHEET } from "@/components/farm/mount-sheet";
import { emptyFarm, ownedWords, parseFarm } from "./farm";
import { buyMount, canBuyMount, parseStable, pickMount, ridingNow, toggleRide } from "./farm-mounts";

describe("the mounts", () => {
  it("each has its art, a price and a speed that rise together, and a seat on its back", () => {
    let last = { price: 0, speed: 1, unlock: 0 };
    for (const m of MOUNTS) {
      expect(MOUNT_SHEET[m.id as keyof typeof MOUNT_SHEET]).toBeTruthy();
      expect(m.price).toBeGreaterThan(last.price);
      expect(m.speed).toBeGreaterThan(last.speed);
      expect(m.unlock).toBeGreaterThanOrEqual(last.unlock);
      expect(m.seat.x).toBeGreaterThan(0.2);
      expect(m.seat.x).toBeLessThan(0.6);
      expect(m.seat.y).toBeGreaterThan(0.05);
      expect(m.seat.y).toBeLessThan(0.5);
      expect(m.about.vi.length).toBeGreaterThan(10);
      expect(NOTEBOOK.some((w) => w.id === `pet:${m.id}`)).toBe(true);
      last = m;
    }
    expect(MOUNTS[MOUNTS.length - 1].speed).toBeLessThanOrEqual(2.2);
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

  it("is kept with the farm, an old save with none", () => {
    const f = buyMount(emptyFarm(), "pony", 2)!;
    expect(parseFarm(JSON.stringify(f)).stable).toEqual(f.stable);
    expect(parseStable({ owned: ["pony", "dragon", "pony"], pick: "dragon", riding: true })).toEqual({ owned: ["pony"], pick: "pony", riding: true });
    expect(parseStable(undefined)).toEqual({ owned: [], pick: null, riding: false });
  });
});
