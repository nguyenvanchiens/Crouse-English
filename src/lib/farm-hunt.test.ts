import { describe, expect, it } from "vitest";
import { MONSTERS } from "@/content/battle";
import { BOSS_CAMPS, CAMPS } from "@/content/hunt";
import { addArmor, addWeapon, choose, startKit } from "./battle-gear";
import { drink, fighterOf, hunterLevel, mobStats, revive, spawnMobs, startHunt, stepHunt, threat, useSkill, xpNeed, type HuntEvent, type Me } from "./farm-hunt";
import { regionWalls, sizeOf } from "./farm-regions";
import { freeSpot } from "./farm-world";

/** the same random numbers each run */
function rngOf(seed = 7) {
  let a = seed;
  return () => {
    a = (a * 16807) % 2147483647;
    return a / 2147483647;
  };
}
const me = (x: number, y: number, flying = false): Me => ({ x, y, flying, dir: { x: 1, y: 0 } });
const run = (secs: number, step: (dt: number) => HuntEvent[]) => {
  const all: HuntEvent[] = [];
  for (let t = 0; t < secs; t += 1 / 30) all.push(...step(1 / 30));
  return all;
};

describe("hunting in the lands", () => {
  it("counts a hunter's levels from experience, each a little further than the last", () => {
    expect(hunterLevel(0)).toEqual({ lv: 1, into: 0, need: xpNeed(1) });
    expect(hunterLevel(xpNeed(1)).lv).toBe(2);
    expect(hunterLevel(xpNeed(1) + xpNeed(2) + 3)).toEqual({ lv: 3, into: 3, need: xpNeed(3) });
    expect(xpNeed(10)).toBeGreaterThan(xpNeed(5));
  });

  it("makes the farmer stronger with gear and levels", () => {
    const base = fighterOf(startKit(), 1);
    expect(base.maxHp).toBe(100);
    const armored = fighterOf(addArmor(startKit(), "chain"), 1);
    expect(armored.maxHp).toBe(160);
    expect(armored.guard).toBeLessThan(base.guard);
    const forged = fighterOf(choose(addWeapon(startKit(), "sword", 2), "sword", 2), 1);
    expect(forged.atk).toBeGreaterThan(base.atk);
    expect(fighterOf(startKit(), 5).atk).toBeGreaterThan(base.atk);
    expect(fighterOf(choose(addWeapon(startKit(), "bow"), "bow", 1), 1).skill).toBe("multishot");
  });

  it("puts every pack on open ground in its land, and leaves out a boss felled today", () => {
    for (const id of ["forest", "beach"] as const) {
      const walls = regionWalls(id);
      const mobs = spawnMobs(id, [], walls, sizeOf(id));
      expect(mobs.length).toBe(CAMPS[id].reduce((s, c) => s + c.n, 0) + BOSS_CAMPS[id].length);
      for (const m of mobs) if (!["weave", "fade", "flyer"].includes(MONSTERS[m.kind].act)) expect(freeSpot(m.x, m.y, walls, sizeOf(id)), `${m.key}`).toEqual({ x: m.x, y: m.y });
      const down = spawnMobs(id, [BOSS_CAMPS[id][0].id], walls, sizeOf(id));
      expect(down.length).toBe(mobs.length - 1);
    }
    // deeper in, and on the beach, the monsters are fiercer
    expect(mobStats("slime", 5).hp).toBeGreaterThan(mobStats("slime", 1).hp);
    expect(threat(8, 2)).toBe("deadly");
    expect(threat(1, 5)).toBe("easy");
  });

  it("lets a slime notice the farmer, fight, fall and drop coins that are picked up", () => {
    const walls = regionWalls("forest");
    const size = sizeOf("forest");
    const slime = spawnMobs("forest", [], walls, size).find((m) => m.kind === "slime")!;
    const f = fighterOf(startKit(), 1);
    const h = startHunt("forest", [slime], f);
    const p = me(slime.x + 30, slime.y);
    const rng = rngOf();
    const events = run(8, (dt) => stepHunt(h, f, p, dt, walls, size, rng));
    expect(events.some((e) => e.kind === "kill")).toBe(true);
    expect(events.some((e) => e.kind === "hit" && e.mob)).toBe(true);
    expect(slime.mode).toBe("dead");
    // the coins are drawn in and picked up
    const picks = events.filter((e) => e.kind === "pick");
    expect(picks.length).toBeGreaterThan(0);
    expect(picks.every((e) => e.kind === "pick" && e.drop.n > 0)).toBe(true);
    expect(h.drops.filter((d) => d.kind === "coin")).toHaveLength(0);
  });

  it("hurts the farmer on touch, knocks them out at no health, and brings them round", () => {
    const walls = regionWalls("beach");
    const size = sizeOf("beach");
    const croc = spawnMobs("beach", [], walls, size).find((m) => m.kind === "croc")!;
    const f = fighterOf(startKit(), 1);
    const h = startHunt("beach", [croc], f);
    croc.hp = croc.max = 1e6;
    const p = me(croc.x + 10, croc.y);
    const events = run(30, (dt) => stepHunt(h, f, p, dt, walls, size, rngOf()));
    expect(events.some((e) => e.kind === "knock")).toBe(true);
    expect(events.filter((e) => e.kind === "down")).toHaveLength(1);
    expect(h.hp).toBe(0);
    revive(h, f);
    expect(h.hp).toBe(f.maxHp);
    expect(croc.x).toBe(croc.home.x);
  });

  it("gives up the chase far from home, and leaves the farmer on the wing alone", () => {
    const walls = regionWalls("forest");
    const size = sizeOf("forest");
    const wolf = spawnMobs("forest", [], walls, size).find((m) => m.kind === "wolf")!;
    const f = fighterOf(startKit(), 1);
    const h = startHunt("forest", [wolf], f);
    const flying = me(wolf.x + 20, wolf.y, true);
    run(2, (dt) => stepHunt(h, f, flying, dt, walls, size, rngOf()));
    expect(wolf.mode).toBe("idle");
    expect(h.hp).toBe(f.maxHp);
    wolf.mode = "chase";
    wolf.x = wolf.home.x + 400;
    stepHunt(h, f, me(wolf.x + 300, wolf.y), 1 / 30, walls, size, rngOf());
    expect(wolf.mode).toBe("home");
  });

  it("uses the weapon's skill once its mana is there, and drinks potions only when they help", () => {
    const walls = regionWalls("forest");
    const size = sizeOf("forest");
    const mobs = spawnMobs("forest", [], walls, size).filter((m) => m.key.startsWith("f-slime-1"));
    const f = fighterOf(startKit(), 1);
    const h = startHunt("forest", mobs, f);
    const p = me(mobs[0].x - 40, mobs[0].y);
    const first = useSkill(h, f, p, rngOf());
    expect(first.some((e) => e.kind === "shot")).toBe(true);
    expect(h.mp).toBeLessThan(f.maxMp);
    expect(useSkill(h, f, p, rngOf())).toHaveLength(0);
    expect(h.shots.some((s) => s.kind === "wave")).toBe(true);
    expect(drink(h, f, "hp", 0.45)).toBe(false);
    h.hp = 10;
    expect(drink(h, f, "hp", 0.45)).toBe(true);
    expect(h.hp).toBe(10 + f.maxHp * 0.45);
  });

  it("brings a felled monster back to its spot once the farmer is away, but not a boss", () => {
    const walls = regionWalls("forest");
    const size = sizeOf("forest");
    const all = spawnMobs("forest", [], walls, size);
    const slime = all.find((m) => m.kind === "slime")!;
    const boss = all.find((m) => m.boss)!;
    const f = fighterOf(startKit(), 1);
    const h = startHunt("forest", [slime, boss], f);
    for (const m of [slime, boss]) Object.assign(m, { mode: "dead", hp: 0, deadAt: 0 });
    run(45, (dt) => stepHunt(h, f, me(100, 100), dt, walls, size, rngOf()));
    expect(slime.mode).toBe("idle");
    expect(slime.hp).toBe(slime.max);
    expect(boss.mode).toBe("dead");
  });
});
