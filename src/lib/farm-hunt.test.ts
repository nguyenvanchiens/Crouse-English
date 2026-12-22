import { describe, expect, it } from "vitest";
import { MONSTERS } from "@/content/battle";
import { BOSS_CAMPS, CAMPS } from "@/content/hunt";
import { addArmor, addWeapon, choose, startKit } from "./battle-gear";
import { attack, drink, fighterOf, shopLevel, shopPrice, skillReady, hunterLevel, mobStats, revive, spawnMobs, startHunt, stepHunt, threat, fireSkill, xpNeed, type HuntEvent, type Me } from "./farm-hunt";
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
    expect(fighterOf(choose(addWeapon(startKit(), "bow"), "bow", 1), 1).skills[0]).toBe("multishot");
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
    const p = { ...me(slime.x + 30, slime.y), dir: { x: -1, y: 0 } };
    const rng = rngOf();
    // nothing is struck by itself: the slime comes and bites, and is not hurt
    const idle = run(3, (dt) => stepHunt(h, f, p, dt, walls, size, rng));
    expect(idle.some((e) => e.kind === "hit" && e.mob)).toBe(false);
    expect(slime.hp).toBe(slime.max);
    // the farmer strikes, on the key held
    const events = run(8, (dt) => [...attack(h, f, p, rng), ...stepHunt(h, f, p, dt, walls, size, rng)]);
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

  it("strikes up close with a sword and shoots with a bow, aimed the way the farmer faces", () => {
    const walls = regionWalls("forest");
    const size = sizeOf("forest");
    const slime = spawnMobs("forest", [], walls, size).find((m) => m.kind === "slime")!;
    const sword = fighterOf(startKit(), 1);
    expect(sword.ranged).toBe(false);
    const h = startHunt("forest", [slime], sword);
    // too far for a blow: a swing at the air, and no shot
    const far = { ...me(slime.x - 80, slime.y), dir: { x: 1, y: 0 } };
    expect(attack(h, sword, far, rngOf())).toEqual([]);
    expect(h.shots).toHaveLength(0);
    expect(h.blow).not.toBeNull();
    // the bow shoots, at the slime ahead
    const bow = fighterOf({ ...startKit(), weapon: "bow", tier: 1 }, 1);
    expect(bow.ranged).toBe(true);
    const h2 = startHunt("forest", [slime], bow);
    expect(attack(h2, bow, far, rngOf()).some((e) => e.kind === "shot")).toBe(true);
    expect(h2.shots[0].vx).toBeGreaterThan(0);
    // and not again before the last is done
    expect(attack(h2, bow, far, rngOf())).toEqual([]);
    // the shop: dearer and for a higher level as the tier goes up
    expect(shopPrice(30, 1)).toBe(30);
    expect(shopPrice(30, 3)).toBeGreaterThan(shopPrice(30, 2));
    expect(shopLevel(3)).toBeGreaterThan(shopLevel(1));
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
    const first = fireSkill(h, f, p, 0, rngOf());
    expect(first.some((e) => e.kind === "shot")).toBe(true);
    expect(h.mp).toBeLessThan(f.maxMp);
    expect(fireSkill(h, f, p, 0, rngOf())).toHaveLength(0);
    expect(h.shots.some((s) => s.kind === "wave")).toBe(true);
    // the second skill opens at a higher level, the finisher wants a full rage
    expect(skillReady(h, f, 1)).toBe(false);
    const f6 = fighterOf(startKit(), 6);
    const h6 = startHunt("forest", mobs, f6);
    expect(fireSkill(h6, f6, p, 1, rngOf()).some((e) => e.kind === "skill")).toBe(true);
    expect(h6.shots.some((s) => s.kind === "tornado")).toBe(true);
    expect(skillReady(h6, f6, 3)).toBe(false);
    h6.rage = 100;
    expect(fireSkill(h6, f6, p, 3, rngOf()).some((e) => e.kind === "skill")).toBe(true);
    expect(h6.rage).toBe(0);
    // every weapon's every skill does something
    for (const w of ["sword", "axe", "spear", "bow", "staff"] as const) {
      const fw = fighterOf({ ...startKit(), weapon: w, tier: 1 }, 10);
      for (let slot = 0; slot < 4; slot++) {
        const hw = startHunt("forest", spawnMobs("forest", [], walls, size).filter((m) => m.key.startsWith("f-slime-1")), fw);
        hw.rage = 100;
        const ev = fireSkill(hw, fw, me(hw.mobs[0].x - 40, hw.mobs[0].y), slot, rngOf());
        const did = hw.shots.length + hw.zones.length + hw.marks.length + ev.filter((e) => e.kind === "hit").length;
        expect(did, `${w} ${slot}`).toBeGreaterThan(0);
        // and lands: a few seconds on, something is struck
        const after = run(3, (dt) => stepHunt(hw, fw, me(hw.mobs[0].x - 40, hw.mobs[0].y, true), dt, walls, size, rngOf()));
        expect([...ev, ...after].some((e) => e.kind === "hit" && e.mob), `${w} ${slot} lands`).toBe(true);
      }
    }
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
