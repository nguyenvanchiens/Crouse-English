import { describe, expect, it } from "vitest";
import { ART, KITS, SKILL_MAX, SKILL_UP, MONSTERS, PATCHES, POTION_MAX, POTIONS, STAGES, TIER_ATK, WAVES, WEAPONS, flies, skillById, weaponById, type SkillId } from "@/content/battle";
import { addPotion, addWeapon, bestTier, canLevel, canMerge, choose, levelUp, merge, parseKit, skillLevel, startKit, withPotions } from "./battle-gear";
import { ELITE, drink, eliteChance, groundAt, newBattle, power, startWave, step, waveKinds } from "./battle";

const dice = (seed = 1) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

describe("the forge", () => {
  it("starts with a wooden sword in hand and nothing else", () => {
    const k = startKit();
    expect(k.weapon).toBe("sword");
    expect(k.tier).toBe(1);
    expect(k.gear.sword).toEqual([1, 0, 0]);
    expect(k.gear.bow).toEqual([0, 0, 0]);
  });

  it("forges two of a weapon into one of the next tier, and takes it in hand when that weapon was in hand", () => {
    let k = startKit();
    expect(canMerge(k, "sword", 1)).toBe(false);
    expect(merge(k, "sword", 1)).toBe(k);
    k = addWeapon(k, "sword");
    expect(canMerge(k, "sword", 1)).toBe(true);
    k = merge(k, "sword", 1);
    expect(k.gear.sword).toEqual([0, 1, 0]);
    expect(k.tier).toBe(2);
    k = addWeapon(k, "sword", 2);
    k = merge(k, "sword", 2);
    expect(k.gear.sword).toEqual([0, 0, 1]);
    expect(k.tier).toBe(3);
    expect(canMerge(addWeapon(k, "sword", 3), "sword", 3)).toBe(false);
  });

  it("leaves the weapon in hand alone when another is forged", () => {
    let k = addWeapon(addWeapon(startKit(), "bow"), "bow");
    k = merge(k, "bow", 1);
    expect(k.weapon).toBe("sword");
    expect(k.gear.bow).toEqual([0, 1, 0]);
    expect(bestTier(k.gear, "bow")).toBe(2);
    expect(choose(k, "bow", 1)).toBe(k);
    expect(choose(k, "bow", 2)).toMatchObject({ weapon: "bow", tier: 2 });
  });

  it("carries at most five of each potion", () => {
    let k = startKit();
    for (let i = 0; i < 9; i++) k = addPotion(k, "hp");
    expect(k.potions.hp).toBe(POTION_MAX);
    expect(withPotions(k, { hp: -1, mp: 2 }).potions).toEqual({ hp: 0, mp: 2 });
  });

  it("turns the old list of weapons found into weapons of the first tier, and drops what makes no sense", () => {
    const old = parseKit({ best: 10, weapons: ["sword", "bow", "laser"], weapon: "bow" });
    expect(old.gear.bow).toEqual([1, 0, 0]);
    expect(old.weapon).toBe("bow");
    expect(parseKit(null)).toEqual(startKit());
    const odd = parseKit({ gear: { sword: [0, 0, 0], axe: [-3, 2.7, "x"] }, weapon: "axe", tier: 1, potions: { hp: 40, mp: "a" } });
    expect(odd.gear.axe).toEqual([0, 2, 0]);
    expect(odd).toMatchObject({ weapon: "axe", tier: 2, potions: { hp: POTION_MAX, mp: 0 } });
    expect(parseKit({ gear: {} }).gear.sword).toEqual([1, 0, 0]);
  });
});

describe("potions and tiers in the fight", () => {
  it("hits harder with a weapon of a higher tier", () => {
    const one = newBattle(dice(), { weapon: "axe", tier: 1 });
    const three = newBattle(dice(), { weapon: "axe", tier: 3 });
    expect(one.hero.stats.atk).toBe(Math.round(weaponById("axe").atk * TIER_ATK[0]));
    expect(three.hero.stats.atk).toBe(Math.round(weaponById("axe").atk * TIER_ATK[2]));
    expect(three.hero.stats.atkEvery).toBeLessThan(one.hero.stats.atkEvery);
  });

  it("drinks a potion only when it helps, and only one there is", () => {
    const b = newBattle(dice(), { potions: { hp: 1, mp: 0 } });
    drink(b, "hp");
    expect(b.potions.hp).toBe(1);
    b.hero.hp = 10;
    drink(b, "hp");
    expect(b.hero.hp).toBe(10 + Math.round(b.hero.maxHp * POTIONS.hp.gives));
    expect(b.potions.hp).toBe(0);
    expect(b.events.some((e) => e.type === "drink")).toBe(true);
    b.hero.hp = 10;
    drink(b, "hp");
    expect(b.hero.hp).toBe(10);
    b.hero.mp = 0;
    drink(b, "mp");
    expect(b.hero.mp).toBe(0);
  });
});

describe("each weapon's own skills", () => {
  const ring = (b: ReturnType<typeof newBattle>, d: number) => {
    // one monster just beside the farmer, the rest of the wave held back
    b.queue = [{ kind: "slime", at: 99, x: 40, y: 60 }];
    b.mobs = [];
    b.mobs.push({ id: 999, kind: "mushroom", x: b.hero.x + d, y: b.hero.y, hp: 5000, maxHp: 5000, vx: 0, vy: 0, hitAt: -9, touchCd: 9, slowUntil: 0, frozenUntil: 999, mode: "walk", modeT: 9, aim: { x: 0, y: 0 }, seed: 0, shootCd: 9, splits: 0, face: 1 });
    return b.mobs[0];
  };
  const go = (b: ReturnType<typeof newBattle>, seconds: number, rng: () => number, cast: SkillId | null = null) => {
    for (let k = 0; k < seconds * 60; k++) step(b, { move: { x: 0, y: 0 }, cast: k === 0 ? cast : null }, 1 / 60, rng);
  };
  const ready = (weapon: (typeof WEAPONS)[number]["id"], tier: 1 | 2 | 3 = 1, skills: Partial<Record<SkillId, number>> = {}) => {
    const rng = dice(5);
    const b = newBattle(rng, { weapon, tier, skills });
    b.hero.stats.atkRange = 0;
    b.hero.stats.shotRange = 0;
    b.hero.charge = 100;
    b.hero.mp = b.hero.maxMp;
    b.hero.face = { x: 1, y: 0 };
    return { b, rng };
  };

  it("gives each weapon four skills of its own, the fourth a finishing move, and every one of them works", () => {
    const all = new Set<SkillId>();
    for (const w of WEAPONS) {
      const kit = KITS[w.id];
      expect(kit.length).toBe(4);
      expect(skillById(kit[3]).ult).toBe(true);
      kit.forEach((id) => all.add(id));
      for (const id of kit) {
        const { b, rng } = ready(w.id);
        const m = ring(b, 20);
        go(b, 1 / 60, rng, id);
        expect(b.hero.cds[id] > 0 || !!skillById(id).ult, `${w.id} ${id}`).toBe(true);
        go(b, 1.6, rng);
        expect(m.hp, `${w.id} ${id}`).toBeLessThan(5000);
        if (skillById(id).ult) expect(b.hero.charge).toBeLessThan(100);
      }
    }
    expect(all.size).toBe(20);
  });

  it("will not use another weapon's skill, nor a finishing move before it is charged", () => {
    const { b, rng } = ready("sword");
    const m = ring(b, 20);
    go(b, 0.5, rng, "fireball");
    expect(m.hp).toBe(5000);
    b.hero.charge = 40;
    go(b, 0.6, rng, "swordrain");
    expect(m.hp).toBe(5000);
  });

  it("hits harder with a weapon of a higher tier", () => {
    const hurt = (tier: 1 | 3) => {
      const { b, rng } = ready("axe", tier);
      const m = ring(b, 40);
      go(b, 0.5, rng, "quake");
      return 5000 - m.hp;
    };
    expect(hurt(3)).toBeGreaterThan(hurt(1) * 1.8);
  });

  it("makes a skill of a higher level hit harder, come back sooner, and grow a step at levels 3 and 5", () => {
    const hurt = (lv: number) => {
      const { b, rng } = ready("axe", 1, { quake: lv });
      const m = ring(b, 40);
      go(b, 1 / 60, rng, "quake");
      const spikes = b.zones.filter((z) => z.kind === "spike").length;
      const cd = b.hero.cds.quake;
      go(b, 0.5, rng);
      return { dmg: 5000 - m.hp, spikes, cd };
    };
    const one = hurt(1);
    const two = hurt(2);
    const three = hurt(3);
    const five = hurt(5);
    expect(two.dmg).toBeGreaterThan(one.dmg);
    expect(two.cd).toBeLessThan(one.cd);
    expect(two.spikes).toBe(one.spikes);
    expect(three.spikes).toBe(one.spikes + 1);
    expect(five.spikes).toBe(one.spikes + 2);
    expect(five.dmg).toBeGreaterThan(one.dmg * 1.6);
  });

  it("throws its skills out to the monsters, not round the farmer's feet", () => {
    // the whirlwind goes forward, cutting a monster further off again and again
    let { b, rng } = ready("sword");
    let m = ring(b, 90);
    go(b, 1 / 60, rng, "whirlwind");
    const x0 = b.shots.find((s) => s.kind === "tornado")!.x;
    go(b, 0.5, rng);
    expect(b.shots.find((s) => s.kind === "tornado")!.x).toBeGreaterThan(x0 + 30);
    go(b, 1.2, rng);
    expect(5000 - m.hp).toBeGreaterThan(ART.tornado.dmg * 2);
    // the earth spikes run out along a line and stun what they strike
    ({ b, rng } = ready("axe"));
    m = ring(b, 100);
    m.frozenUntil = 0;
    go(b, 0.6, rng, "quake");
    expect(m.hp).toBeLessThan(5000);
    expect(m.frozenUntil).toBeGreaterThan(b.t);
    // the blizzard falls where the monster is, slowing it
    ({ b, rng } = ready("staff"));
    m = ring(b, 120);
    go(b, 0.6, rng, "frost");
    expect(b.zones.some((z) => z.kind === "blizzard" && Math.abs(z.x - m.x) < 1)).toBe(true);
    expect(m.slowUntil).toBeGreaterThan(b.t);
  });

  it("sends each flying sword after a monster of its own", () => {
    const { b, rng } = ready("sword");
    const p = ring(b, 70);
    const q = { ...p, id: 998, y: p.y - 70, x: p.x - 40 };
    b.mobs.push(q);
    go(b, 1 / 60, rng, "flyswords");
    expect(b.shots.filter((s) => s.kind === "flysword").length).toBe(ART.fly.n);
    go(b, 1.4, rng);
    expect(p.hp).toBeLessThan(5000);
    expect(q.hp).toBeLessThan(5000);
  });

  it("brings the thrown axe back to the farmer", () => {
    const { b, rng } = ready("axe");
    ring(b, 200);
    go(b, 0.05, rng, "axethrow");
    expect(b.shots.some((s) => s.kind === "axe")).toBe(true);
    go(b, 2.2, rng);
    expect(b.shots.some((s) => s.kind === "axe")).toBe(false);
  });
});

describe("skill levels", () => {
  it("raises a skill one level at a time to the top, keeps it, and reads back only sane levels", () => {
    let k = startKit();
    expect(skillLevel(k, "slashwave")).toBe(1);
    for (let n = 1; n < SKILL_MAX; n++) k = levelUp(k, "slashwave");
    expect(skillLevel(k, "slashwave")).toBe(SKILL_MAX);
    expect(canLevel(k, "slashwave")).toBe(false);
    expect(levelUp(k, "slashwave")).toBe(k);
    expect(parseKit(JSON.parse(JSON.stringify(k))).skills.slashwave).toBe(SKILL_MAX);
    expect(parseKit({ skills: { slashwave: 99, quake: -3, nonsense: 4 } }).skills).toEqual({ slashwave: SKILL_MAX });
    // each level dearer than the last
    for (let lv = 3; lv <= SKILL_MAX; lv++) expect(SKILL_UP.cost[lv]).toBeGreaterThan(SKILL_UP.cost[lv - 1]);
  });
});

describe("the stages", () => {
  it("brings each stage's own monsters, and its two bosses on the fifth and the last wave", () => {
    for (const st of STAGES) {
      expect(waveKinds(1, st.id).every((k) => k === st.pool[0])).toBe(true);
      expect(waveKinds(5, st.id)[0]).toBe(st.bosses[0]);
      expect(waveKinds(WAVES, st.id)[0]).toBe(st.bosses[1]);
      for (let n = 1; n <= WAVES; n++) for (const k of waveKinds(n, st.id)) expect(st.pool.includes(k) || st.bosses.includes(k)).toBe(true);
    }
  });

  it("slides the farmer on ice and burns them on lava, but not in the wood", () => {
    const at = PATCHES[0];
    const ice = newBattle(dice(), { stage: "ice" });
    const wood = newBattle(dice(), { stage: "wood" });
    const lava = newBattle(dice(), { stage: "lava" });
    for (const b of [ice, wood, lava]) {
      // one monster still to come, so the wave goes on
      b.queue = [{ kind: 'slime', at: 99, x: 40, y: 60 }];
      b.mobs = [];
      b.hero.x = at.x;
      b.hero.y = at.y;
    }
    expect(groundAt(ice, ice.hero)).toBe("ice");
    expect(groundAt(wood, wood.hero)).toBe(null);
    const push = { move: { x: 1, y: 0 }, cast: null };
    step(ice, push, 1 / 60, dice());
    step(wood, push, 1 / 60, dice());
    expect(ice.hero.x - at.x).toBeLessThan((wood.hero.x - at.x) / 2);
    const hp = lava.hero.hp;
    step(lava, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, dice());
    expect(lava.hero.hp).toBeLessThan(hp);
  });

  it("has the frost giant throw boulders where the farmer stands, and the phoenix rain fire, flying over the rocks", () => {
    for (const kind of ["frostgiant", "phoenix"] as const) {
      const rng = dice(4);
      const b = newBattle(rng, { stage: kind === "phoenix" ? "lava" : "ice" });
      b.queue = [];
      b.mobs = [];
      b.hero.invuln = 99;
      b.queue.push({ kind, at: 0, x: 240, y: 80 });
      let marks = 0;
      for (let k = 0; k < 60 * 8; k++) {
        step(b, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, rng);
        marks = Math.max(marks, b.marks.length);
      }
      expect(marks, kind).toBeGreaterThan(0);
    }
    expect(flies("phoenix")).toBe(true);
    expect(flies("frostgiant")).toBe(false);
    expect(MONSTERS.phoenix.boss && MONSTERS.yeti.boss).toBe(true);
  });

  it("has seven stages, each a monster set of its own, harder than the one before", () => {
    expect(STAGES.map((s) => s.id)).toEqual(["wood", "ice", "lava", "desert", "tomb", "swamp", "castle"]);
    const seen = new Set<string>();
    let last = 0;
    for (const st of STAGES.slice(1)) {
      for (const k of [...st.pool, ...st.bosses]) {
        expect(seen.has(k), k).toBe(false);
        seen.add(k);
      }
      for (const k of st.bosses) {
        expect(MONSTERS[k].boss, k).toBe(true);
        expect(MONSTERS[k].spawn && !MONSTERS[MONSTERS[k].spawn!].boss, k).toBe(true);
      }
      for (const k of st.pool) expect(MONSTERS[k].boss, k).toBeFalsy();
      const hp = st.bosses.reduce((n, k) => n + MONSTERS[k].hp, 0);
      expect(hp, st.id).toBeGreaterThan(last);
      last = hp;
    }
  });

  it("holds the farmer in quicksand and the bog, poisons them in the bog, and drains their mana on cursed ground", () => {
    const at = PATCHES[0];
    const make = (stage: "wood" | "desert" | "swamp" | "tomb" | "castle") => {
      const b = newBattle(dice(), { stage });
      b.queue = [{ kind: "slime", at: 99, x: 40, y: 60 }];
      b.mobs = [];
      b.hero.x = at.x;
      b.hero.y = at.y;
      return b;
    };
    const wood = make("wood");
    const sand = make("desert");
    const bog = make("swamp");
    const push = { move: { x: 1, y: 0 }, cast: null };
    for (const b of [wood, sand, bog]) step(b, push, 1 / 10, dice());
    expect(groundAt(sand, { x: at.x, y: at.y })).toBe("sand");
    expect(sand.hero.x - at.x).toBeLessThan((wood.hero.x - at.x) * 0.6);
    expect(bog.hero.x - at.x).toBeLessThan((wood.hero.x - at.x) * 0.8);
    expect(bog.hero.hp).toBeLessThan(wood.hero.hp);
    for (const stage of ["tomb", "castle"] as const) {
      const b = make(stage);
      const mp = b.hero.mp;
      step(b, { move: { x: 0, y: 0 }, cast: null }, 1 / 2, dice());
      expect(b.hero.mp, stage).toBeLessThan(mp);
    }
    const dark = make("castle");
    step(dark, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, dice());
    expect(dark.hero.hp).toBeLessThan(wood.hero.hp + 1);
  });
});

describe("the harder fights", () => {
  it("brings more monsters each wave, and none as elites on the first", () => {
    for (const n of [2, 3, 4, 7, 8, 9]) expect(waveKinds(n).length).toBeGreaterThan(waveKinds(n - 1).length);
    expect(waveKinds(1).length).toBeGreaterThanOrEqual(10);
    expect(eliteChance(1, "castle")).toBe(0);
    expect(eliteChance(8, "castle")).toBeGreaterThan(eliteChance(8, "wood"));
    expect(eliteChance(9, "wood")).toBeGreaterThan(eliteChance(3, "wood"));
  });

  it("makes monsters hit harder each wave, an elite harder still, with more health and more coins", () => {
    const slime = MONSTERS.slime.dmg;
    expect(power({ wave: 1, stage: "tomb" }, { kind: "slime" })).toBe(slime);
    expect(power({ wave: 10, stage: "tomb" }, { kind: "slime" })).toBeGreaterThan(slime);
    expect(power({ wave: 1, stage: "tomb" }, { kind: "slime", elite: true })).toBeGreaterThan(slime);
    // the first stages tougher than their numbers, so the climb is even
    expect(power({ wave: 1, stage: "wood" }, { kind: "slime" })).toBeGreaterThan(slime);
    const rng = dice(9);
    const b = newBattle(rng, { stage: "castle" });
    b.wave = 8;
    startWave(b, rng);
    expect(b.queue.some((q) => q.elite)).toBe(true);
    expect(b.queue.some((q) => !q.elite)).toBe(true);
    expect(b.queue.filter((q) => MONSTERS[q.kind].boss).every((q) => !q.elite)).toBe(true);
    b.queue.forEach((q) => (q.at = 0));
    step(b, { move: { x: 0, y: 0 }, cast: null }, 1 / 60, rng);
    const elite = b.mobs.find((m) => m.elite)!;
    const plain = b.mobs.find((m) => !m.elite && m.kind === elite.kind);
    if (plain) expect(elite.maxHp).toBeCloseTo(plain.maxHp * ELITE.hp, -1);
    expect(ELITE.coins).toBeGreaterThan(1);
  });
});
