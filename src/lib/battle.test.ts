import { describe, expect, it } from "vitest";
import { MONSTERS, RUNES, WAVES } from "@/content/battle";
import { CHEST_COINS, weaponById } from "@/content/battle";
import { BOUNDS, HERO_START, equip, newBattle, offerRunes, runeChoices, startWave, step, takeRune, waveKinds, type Battle } from "./battle";

/** a repeatable stand-in for Math.random */
const dice = (seed = 1) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};
const still = { move: { x: 0, y: 0 }, cast: null };
const run = (b: Battle, seconds: number, rng: () => number, input = still) => {
  for (let k = 0; k < seconds * 60 && b.phase === "fight"; k++) step(b, input, 1 / 60, rng);
};

describe("the Monster Wood", () => {
  it("lines up waves that grow, with new kinds, and a boss on the fifth and the last", () => {
    expect(waveKinds(1).every((k) => k === "slime")).toBe(true);
    expect(waveKinds(4).length).toBeGreaterThan(waveKinds(1).length);
    expect(waveKinds(4)).toContain("skeleton");
    expect(waveKinds(5)[0]).toBe("golem");
    expect(waveKinds(WAVES)[0]).toBe("kingslime");
    for (let n = 1; n <= WAVES; n++) expect(waveKinds(n).filter((k) => MONSTERS[k].boss).length).toBe(n === 5 || n === WAVES ? 1 : 0);
  });

  it("brings the first wave in, and the farmer's own swings clear it, dropping coins that get picked up", () => {
    const rng = dice(3);
    const b = newBattle(rng);
    expect(b.wave).toBe(1);
    expect(b.queue.length).toBe(waveKinds(1).length);
    run(b, 90, rng);
    // the farmer stood still and swung by itself: slimes come to it
    expect(b.kills).toBeGreaterThan(0);
    expect(["rune", "over"]).toContain(b.phase);
    if (b.phase === "rune") {
      expect(b.kills).toBe(waveKinds(1).length);
      // a slime drops a coin now and then, and those left lying are swept up at the end
      expect(b.coins).toBeGreaterThanOrEqual(0);
      expect(b.drops).toHaveLength(0);
      expect(b.seen).toEqual(["slime"]);
    }
  });

  it("shoots a magic arrow at a monster out of the sword's reach, and the arrow strikes it", () => {
    const rng = dice(7);
    const b = newBattle(rng);
    b.queue = [{ kind: "slime", at: b.t, x: HERO_START.x + 90, y: HERO_START.y }];
    step(b, still, 1 / 60, rng);
    const m = b.mobs[0];
    m.hp = m.maxHp = 1000;
    // held still where it stands, and one more to come so the wave stays open
    m.frozenUntil = 1e9;
    b.queue.push({ kind: "slime", at: 1e9, x: 40, y: 60 });
    let shot = false;
    for (let k = 0; k < 60; k++) {
      step(b, still, 1 / 60, rng);
      shot ||= b.events.some((e) => e.type === "shoot");
    }
    expect(shot).toBe(true);
    expect(m.hp).toBeLessThan(1000);
    // it does not shoot what is beyond its reach
    m.x = HERO_START.x + 200;
    m.hp = 1000;
    b.shots = [];
    for (let k = 0; k < 60; k++) step(b, still, 1 / 60, rng);
    expect(m.hp).toBe(1000);
  });

  it("drops a chest from a boss; walking onto it opens a weapon, and a weapon taken changes the plain attack", () => {
    const rng = dice(11);
    const b = newBattle(rng, { owned: ["sword", "axe"] });
    expect(b.hero.weapon).toBe("sword");
    b.queue = [{ kind: "golem", at: b.t, x: HERO_START.x + 60, y: HERO_START.y }];
    step(b, still, 1 / 60, rng);
    b.queue.push({ kind: "slime", at: 1e9, x: 40, y: 60 });
    b.mobs[0].hp = 1;
    b.mobs[0].frozenUntil = 1e9;
    for (let k = 0; k < 120 && b.mobs.length; k++) step(b, still, 1 / 60, rng);
    const chest = b.drops.find((d) => d.kind === "chest");
    expect(chest).toBeDefined();
    const coins = b.coins;
    // walk onto it once it has landed
    for (let k = 0; k < 60; k++) step(b, still, 1 / 60, rng);
    b.hero.x = chest!.x;
    b.hero.y = chest!.y;
    let opened: string | null = null;
    for (let k = 0; k < 10 && !opened; k++) {
      step(b, still, 1 / 60, rng);
      for (const e of b.events) if (e.type === "chest") opened = e.weapon;
    }
    expect(opened).not.toBeNull();
    expect(opened).not.toBe("sword");
    expect(b.owned).toContain(opened);
    expect(b.coins).toBeGreaterThanOrEqual(coins + CHEST_COINS);
    // a bow: strong shots from far off, a weak blow; the brave runes' haste kept
    takeRune(b, "brave", false);
    equip(b, "bow");
    expect(b.hero.stats.shotRange).toBe(weaponById("bow").shot);
    expect(b.hero.stats.atk).toBe(weaponById("bow").atk);
    expect(b.hero.stats.atkEvery).toBeCloseTo(weaponById("bow").every * 0.78);
  });

  it("casts a skill only with the mana and when it is ready, and the storm only when charged", () => {
    const rng = dice(5);
    // the dragon is the spear's, the storm the staff's
    const b = newBattle(rng, { weapon: "spear" });
    b.queue = [];
    b.mobs = [];
    // two slimes right next to the farmer
    startWave(b, rng);
    b.queue.forEach((q) => {
      q.at = b.t;
      q.x = HERO_START.x + 12;
      q.y = HERO_START.y;
    });
    step(b, still, 1 / 60, rng);
    // tough ones, and one more still to come, so the wave does not end under the test
    for (const m of b.mobs) m.hp = m.maxHp = 1000;
    b.queue.push({ kind: "slime", at: 1e9, x: 40, y: 60 });
    const before = b.mobs.reduce((n, m) => n + m.hp, 0);
    const mp = b.hero.mp;
    step(b, { move: { x: 0, y: 0 }, cast: "dragon" }, 1 / 60, rng);
    expect(b.hero.mp).toBeLessThan(mp);
    expect(b.hero.cds.dragon).toBeGreaterThan(0);
    expect(b.dragons).toHaveLength(1);
    // it flies on through the crowd, and is gone after its time
    for (let k = 0; k < 20; k++) step(b, still, 1 / 60, rng);
    expect(b.mobs.reduce((n, m) => n + Math.max(0, m.hp), 0)).toBeLessThan(before);
    // again at once: on cooldown, nothing spent
    const mp2 = b.hero.mp;
    step(b, { move: { x: 0, y: 0 }, cast: "dragon" }, 1 / 60, rng);
    expect(b.hero.mp).toBeGreaterThanOrEqual(mp2);
    // the storm waits on its charge
    equip(b, "staff");
    b.hero.charge = 40;
    step(b, { move: { x: 0, y: 0 }, cast: "storm" }, 1 / 60, rng);
    expect(b.hero.charge).toBe(40);
    b.hero.charge = 100;
    step(b, { move: { x: 0, y: 0 }, cast: "storm" }, 1 / 60, rng);
    expect(b.hero.charge).toBeLessThan(100);
    expect(b.events.some((e) => e.type === "zap") || b.mobs.length === 0).toBe(true);
  });

  it("moves the farmer, keeps it in the clearing, and dashes", () => {
    const rng = dice(7);
    const b = newBattle(rng);
    // nobody comes for a long while
    b.queue = [{ kind: "slime", at: 1e9, x: 40, y: 60 }];
    run(b, 0.5, rng, { move: { x: 1, y: 0 }, cast: null });
    expect(b.hero.x).toBeGreaterThan(HERO_START.x + 20);
    run(b, 20, rng, { move: { x: 1, y: 0 }, cast: null });
    expect(b.hero.x).toBeLessThanOrEqual(BOUNDS.x1);
    const x = b.hero.x;
    b.hero.x = 200;
    step(b, { move: { x: -1, y: 0 }, cast: "dash" }, 1 / 60, rng);
    run(b, 0.2, rng, { move: { x: -1, y: 0 }, cast: null });
    expect(b.hero.x).toBeLessThan(200 - 40);
    expect(x).toBeGreaterThan(0);
  });

  it("ends the run when the farmer falls", () => {
    const rng = dice(9);
    const b = newBattle(rng);
    b.hero.hp = 1;
    b.hero.stats.atk = 0;
    run(b, 60, rng);
    expect(b.phase).toBe("over");
  });

  it("offers three different runes, none past its limit, and each does what it says", () => {
    const rng = dice(11);
    const b = newBattle(rng);
    for (let k = 0; k < 20; k++) {
      const o = offerRunes(b, rng);
      expect(new Set(o).size).toBe(o.length);
      for (const id of o) expect(b.hero.runes[id] ?? 0).toBeLessThan(RUNES.find((r) => r.id === id)!.max);
      takeRune(b, o[0], false);
    }
    const c = newBattle(rng);
    const speed = c.hero.stats.speed;
    const baseHp = c.hero.maxHp;
    takeRune(c, "swift", false);
    expect(c.hero.stats.speed).toBeGreaterThan(speed);
    c.hero.hp = 10;
    takeRune(c, "sturdy", true);
    expect(c.hero.maxHp).toBe(baseHp + 30);
    expect(c.hero.hp).toBeGreaterThan(40);
  });

  it("asks a rune's meaning among four, its own among them", () => {
    const rng = dice(13);
    for (const r of RUNES) {
      const c = runeChoices(r.id, rng);
      expect(c).toHaveLength(4);
      expect(new Set(c).size).toBe(4);
      expect(c).toContain(r.vi);
    }
  });
});
