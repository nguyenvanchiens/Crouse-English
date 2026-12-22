/**
 * A fight out in the open, in the forest or on the beach: the monsters wandering round their spots, noticing the
 * farmer, chasing (never too far from home), striking on touch or throwing; the bosses slamming the ground round
 * them and calling their little ones; the farmer's blows, struck by themselves at whatever is in reach, a weapon's
 * skill on a key, potions; what falls (coins, potions, now and then a weapon) and the felled coming back. Pure but
 * for the random numbers it is handed, so it can be tested; the page draws it and pays for what is picked up.
 */
import { ARMORS, ART, KITS, MONSTERS, RING_POWER, TIER_ART, TIER_ATK, TIER_EVERY, WEAPONS, flies, skillById, skillPower, weaponById, type MonsterId, type PotionId, type SkillId, type Tier, type WeaponId } from "@/content/battle";
import { BOSS_CAMPS, CAMPS, HUNT, LEVEL } from "@/content/hunt";
import type { RegionId } from "@/content/regions";
import { skillLevel, type Kit } from "./battle-gear";
import { freeSpot, moveFeet, type Rect } from "./farm-world";

/* ---- the hunter's level */

/** experience to go from a hunter level to the next */
export const xpNeed = (lv: number) => Math.round(20 * lv ** 1.5);
/** a hunter's level from all the experience they have, with how far into it they are */
export function hunterLevel(xp: number): { lv: number; into: number; need: number } {
  let lv = 1;
  let left = Math.max(0, Math.floor(xp));
  while (lv < 99 && left >= xpNeed(lv)) left -= xpNeed(lv++);
  return { lv, into: left, need: xpNeed(lv) };
}

/* ---- the farmer as a fighter */

export interface Fighter {
  weapon: WeaponId;
  tier: Tier;
  maxHp: number;
  maxMp: number;
  mpRegen: number;
  /** a plain blow: its damage and wait, its reach, the others it hurts round the one struck */
  atk: number;
  every: number;
  reach: number;
  cleave: number;
  /** with nothing in reach: a shot so far, so strong (a share of the blow), so much slower, so fast, through all or not */
  shot: number;
  share: number;
  pace: number;
  speed: number;
  pierces: boolean;
  /** the share of a blow taken that gets through (the weapon's guard and the armour's) */
  guard: number;
  crit: number;
  coins: number;
  /** the weapon's first skill, and how hard it hits */
  skill: SkillId;
  skillDmg: number;
}

export function fighterOf(kit: Kit, hunter: number): Fighter {
  const w = weaponById(kit.weapon) ?? WEAPONS[0];
  const k = kit.tier - 1;
  const armor = kit.armor ? ARMORS.find((a) => a.id === kit.armor) : undefined;
  const level = 1 + HUNT.dmgLevel * (hunter - 1);
  const power = kit.ring === "power" ? 1 + RING_POWER.dmg : 1;
  const wise = kit.ring === "wisdom";
  const skill = KITS[w.id][0];
  return {
    weapon: w.id,
    tier: kit.tier,
    maxHp: HUNT.hp + HUNT.hpLevel * (hunter - 1) + (armor?.hp ?? 0),
    maxMp: HUNT.mp + (wise ? RING_POWER.mp : 0),
    mpRegen: HUNT.mpRegen * (wise ? RING_POWER.regen : 1),
    atk: w.atk * TIER_ATK[k] * level * power,
    every: w.every * TIER_EVERY[k],
    reach: w.reach,
    cleave: w.cleave,
    shot: w.shot,
    share: w.share,
    pace: w.pace,
    speed: w.speed,
    pierces: w.pierces,
    guard: w.guard * (armor?.guard ?? 1),
    crit: HUNT.crit + (kit.ring === "fortune" ? RING_POWER.crit : 0),
    coins: kit.ring === "fortune" ? 1 + RING_POWER.coins : 1,
    skill,
    skillDmg: TIER_ART[k] * skillPower(skillLevel(kit, skill)) * level * power,
  };
}

/* ---- the monsters */

export type MobMode = "idle" | "chase" | "home" | "dead" | "wind" | "dash" | "slam";
export interface Mob {
  key: string;
  kind: MonsterId;
  lv: number;
  boss: boolean;
  /** a boss's little one: gone for good once felled */
  add: boolean;
  x: number;
  y: number;
  home: { x: number; y: number };
  roam: number;
  hp: number;
  max: number;
  dmg: number;
  speed: number;
  r: number;
  mode: MobMode;
  /** time left in a mode that runs out (a charge's wind-up and dash, a slam's warning) */
  modeT: number;
  /** where it is wandering to, and how long it waits before the next */
  to: { x: number; y: number } | null;
  wait: number;
  /** waits: the next touch, the next throw, the next slam, the next call for its little ones */
  touch: number;
  throwT: number;
  slamT: number;
  callT: number;
  face: 1 | -1;
  moving: boolean;
  hitAt: number;
  deadAt: number;
  seed: number;
}

/** a monster's numbers at a level out here */
export function mobStats(kind: MonsterId, lv: number): { hp: number; dmg: number } {
  const m = MONSTERS[kind];
  const hp = m.boss ? m.hp * LEVEL.bossHp * (1 + LEVEL.bossHpLv * (lv - 1)) : m.hp * (1 + LEVEL.hp * (lv - 1));
  return { hp: Math.round(hp), dmg: Math.round(m.dmg * (LEVEL.dmg0 + LEVEL.dmg * (lv - 1)) * 10) / 10 };
}

function makeMob(key: string, kind: MonsterId, lv: number, x: number, y: number, roam: number, seed: number, add = false): Mob {
  const def = MONSTERS[kind];
  const { hp, dmg } = mobStats(kind, lv);
  return {
    key,
    kind,
    lv,
    boss: !!def.boss,
    add,
    x,
    y,
    home: { x, y },
    roam,
    hp,
    max: hp,
    dmg,
    speed: def.speed,
    r: def.r,
    mode: "idle",
    modeT: 0,
    to: null,
    wait: (seed % 7) * 0.3,
    touch: 0,
    throwT: 1 + (seed % 5) * 0.3,
    slamT: 4,
    callT: 7,
    face: seed % 2 ? 1 : -1,
    moving: false,
    hitAt: -9,
    deadAt: -9,
    seed,
  };
}

/** every pack of a land, each monster on open ground round its spot, and the bosses not yet felled today */
export function spawnMobs(id: RegionId, bossesDown: string[], walls: Rect[], size: { w: number; h: number }): Mob[] {
  const out: Mob[] = [];
  let seed = 1;
  for (const c of CAMPS[id])
    for (let k = 0; k < c.n; k++) {
      const a = (k / c.n) * Math.PI * 2 + c.x;
      const fly = flies(c.monster);
      const at = fly ? { x: c.x + Math.cos(a) * c.roam * 0.5, y: c.y + Math.sin(a) * c.roam * 0.4 } : freeSpot(c.x + Math.cos(a) * c.roam * 0.5, c.y + Math.sin(a) * c.roam * 0.4, walls, size);
      out.push(makeMob(`${c.id}:${k}`, c.monster, c.lv, at.x, at.y, c.roam, seed++));
    }
  for (const b of BOSS_CAMPS[id]) {
    if (bossesDown.includes(b.id)) continue;
    const at = freeSpot(b.x, b.y, walls, size);
    out.push(makeMob(`boss:${b.id}`, b.monster, b.lv, at.x, at.y, 40, seed++));
  }
  return out;
}

/** how a monster's level compares with the hunter's: a colour for its health bar */
export function threat(mobLv: number, hunter: number): "easy" | "fair" | "hard" | "deadly" {
  const d = mobLv - hunter;
  return d <= -3 ? "easy" : d <= 0 ? "fair" : d <= 2 ? "hard" : "deadly";
}

/** what felling it is worth: experience, and coins (dropped where it falls) */
export const mobXp = (m: Pick<Mob, "lv" | "boss" | "add">) => (m.boss ? 50 + m.lv * 12 : m.add ? 1 + m.lv : 4 + m.lv * 3);
export const mobCoins = (m: Pick<Mob, "lv" | "boss" | "add">, roll: number) => (m.boss ? 8 + m.lv : m.add ? (roll < 0.3 ? 1 : 0) : 1 + Math.floor(m.lv / 2) + (roll < 0.35 ? 1 : 0));

/* ---- the fight */

export type ShotKind = "dart" | "arrow" | "orb" | "axe" | "wave" | "fire" | "bone" | "snow" | "poison" | "curse";
export interface Shot {
  kind: ShotKind;
  mine: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  r: number;
  dmg: number;
  pierce: boolean;
  /** bursting where it stops, hurting all this near */
  burst: number;
  /** the axe: turning back after so long */
  back: number;
  hit: string[];
}
export type DropKind = "coin" | "hp" | "mp" | "weapon";
export interface Drop {
  id: number;
  kind: DropKind;
  x: number;
  y: number;
  n: number;
  weapon?: WeaponId;
  tier?: Tier;
  born: number;
}
export interface Hunt {
  region: RegionId;
  t: number;
  mobs: Mob[];
  shots: Shot[];
  drops: Drop[];
  hp: number;
  mp: number;
  /** when the farmer was last hurt, and last struck at something */
  hurtAt: number;
  fightAt: number;
  /** waits: the next plain blow, the skill */
  atkT: number;
  skillT: number;
  /** the last blow, for drawing the weapon's swing */
  blow: { at: number; ang: number } | null;
  /** a skill's line or ring just now, for drawing */
  marks: { kind: "thrust" | "slam" | "burst" | "call"; x: number; y: number; ang: number; r: number; at: number }[];
  next: number;
}
export type HuntEvent =
  | { kind: "hit"; x: number; y: number; dmg: number; crit: boolean; mob: boolean }
  | { kind: "kill"; mob: Mob }
  | { kind: "pick"; drop: Drop }
  | { kind: "knock"; dx: number; dy: number }
  | { kind: "down" }
  | { kind: "shot"; weapon: boolean };

export function startHunt(region: RegionId, mobs: Mob[], f: Fighter): Hunt {
  return { region, t: 0, mobs, shots: [], drops: [], hp: f.maxHp, mp: f.maxMp, hurtAt: -99, fightAt: -99, atkT: 0, skillT: 0, blow: null, marks: [], next: 1 };
}

export interface Me {
  x: number;
  y: number;
  /** on the wing: out of reach, and out of the fight */
  flying: boolean;
  /** the way the farmer faces, for aiming with nothing near */
  dir: { x: number; y: number };
}

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** only what is near is moved (a land is big); far off, the monsters stand */
const AWAKE = 520;

/** the farmer hurt by so much (before the guard); a knock back from (fx, fy) */
function hurt(h: Hunt, f: Fighter, me: Me, dmg: number, from: { x: number; y: number } | null, ev: HuntEvent[]) {
  if (h.hp <= 0) return;
  const d = Math.max(1, Math.round(dmg * f.guard));
  h.hp = Math.max(0, h.hp - d);
  h.hurtAt = h.t;
  ev.push({ kind: "hit", x: me.x, y: me.y - 12, dmg: d, crit: false, mob: false });
  if (from) {
    const len = Math.hypot(me.x - from.x, me.y - from.y) || 1;
    ev.push({ kind: "knock", dx: ((me.x - from.x) / len) * HUNT.knock, dy: ((me.y - from.y) / len) * HUNT.knock });
  }
  if (h.hp <= 0) ev.push({ kind: "down" });
}

/** a monster struck: it turns on the farmer, and its pack with it; felled, it drops what it carries */
function strike(h: Hunt, f: Fighter, m: Mob, dmg: number, rng: () => number, ev: HuntEvent[]) {
  if (m.mode === "dead") return;
  const crit = rng() < f.crit;
  const d = Math.max(1, Math.round(dmg * (crit ? 2 : 1)));
  m.hp -= d;
  m.hitAt = h.t;
  h.fightAt = h.t;
  ev.push({ kind: "hit", x: m.x, y: m.y - 10, dmg: d, crit, mob: true });
  if (m.mode === "idle" || m.mode === "home") {
    m.mode = "chase";
    const pack = m.key.split(":")[0];
    for (const o of h.mobs) if (o.mode === "idle" && o.key.split(":")[0] === pack) o.mode = "chase";
  }
  if (m.hp <= 0) {
    m.hp = 0;
    m.mode = "dead";
    m.deadAt = h.t;
    ev.push({ kind: "kill", mob: m });
    const coins = Math.round(mobCoins(m, rng()) * f.coins);
    // coins in up to three piles, a little apart
    const piles = Math.min(3, coins);
    for (let k = 0; k < piles; k++) h.drops.push({ id: h.next++, kind: "coin", x: m.x + (k - (piles - 1) / 2) * 7, y: m.y + (k % 2) * 3, n: Math.floor(coins / piles) + (k < coins % piles ? 1 : 0), born: h.t });
    if (!m.add && rng() < HUNT.potion) h.drops.push({ id: h.next++, kind: rng() < 0.6 ? "hp" : "mp", x: m.x + 6, y: m.y - 4, n: 1, born: h.t });
    if (m.boss || (!m.add && rng() < HUNT.weapon)) {
      const w = WEAPONS[Math.floor(rng() * WEAPONS.length)];
      const tier: Tier = m.boss && m.lv >= 9 && rng() < 0.35 ? 2 : 1;
      h.drops.push({ id: h.next++, kind: "weapon", x: m.x, y: m.y + 8, n: 1, weapon: w.id, tier, born: h.t });
    }
  }
}

function shoot(h: Hunt, from: { x: number; y: number }, to: { x: number; y: number }, s: Omit<Shot, "x" | "y" | "vx" | "vy" | "hit">, speed: number) {
  const len = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  h.shots.push({ ...s, x: from.x, y: from.y, vx: ((to.x - from.x) / len) * speed, vy: ((to.y - from.y) / len) * speed, hit: [] });
}

/** the nearest standing monster within so far of a point, if any */
function nearestMob(h: Hunt, p: { x: number; y: number }, within: number): Mob | null {
  let best: Mob | null = null;
  let bd = within;
  for (const m of h.mobs) {
    if (m.mode === "dead") continue;
    const d = dist(m, p) - m.r;
    if (d < bd) [best, bd] = [m, d];
  }
  return best;
}

const WEAPON_SHOT: Record<WeaponId, ShotKind> = { sword: "dart", axe: "axe", spear: "dart", bow: "arrow", staff: "orb" };
const MOB_SHOT: Record<string, ShotKind> = { bone: "bone", snow: "snow", fire: "fire", poison: "poison", curse: "curse" };

/**
 * A moment of the fight: the farmer's blow struck when due, the monsters moved (those near), the shots flown, the
 * drops drawn in and picked up, health and mana coming back, and the felled coming back to their spots.
 */
export function stepHunt(h: Hunt, f: Fighter, me: Me, dt: number, walls: Rect[], size: { w: number; h: number }, rng: () => number = Math.random): HuntEvent[] {
  const ev: HuntEvent[] = [];
  h.t += dt;
  h.marks = h.marks.filter((k) => h.t - k.at < 0.6);
  const down = h.hp <= 0;
  // health and mana back: mana always, health once out of the fight a while
  h.mp = Math.min(f.maxMp, h.mp + f.mpRegen * dt);
  if (!down && h.t - h.hurtAt > HUNT.regenWait && h.t - h.fightAt > HUNT.regenWait) h.hp = Math.min(f.maxHp, h.hp + f.maxHp * HUNT.regen * dt);
  h.skillT = Math.max(0, h.skillT - dt);
  h.atkT = Math.max(0, h.atkT - dt);

  // ---- the farmer's plain blow, struck by itself at what is in reach (none on the wing, none when down)
  if (!down && !me.flying && h.atkT <= 0) {
    const near = nearestMob(h, me, Math.max(f.reach, f.shot));
    if (near) {
      const ang = Math.atan2(near.y - 6 - (me.y - 8), near.x - me.x);
      if (dist(near, me) - near.r <= f.reach) {
        h.atkT = f.every;
        h.blow = { at: h.t, ang };
        strike(h, f, near, f.atk, rng, ev);
        if (f.cleave > 0) for (const o of h.mobs) if (o !== near && o.mode !== "dead" && dist(o, near) < f.cleave + o.r) strike(h, f, o, f.atk * 0.6, rng, ev);
      } else {
        h.atkT = f.every * f.pace;
        h.blow = { at: h.t, ang };
        shoot(h, { x: me.x, y: me.y - 8 }, { x: near.x, y: near.y - 6 }, { kind: WEAPON_SHOT[f.weapon], mine: true, life: f.shot / f.speed + 0.1, r: 5, dmg: f.atk * f.share, pierce: f.pierces, burst: 0, back: 0 }, f.speed);
        ev.push({ kind: "shot", weapon: true });
      }
    }
  }

  // ---- the monsters
  const add = (m: Mob, kind: MonsterId) => {
    const a = rng() * Math.PI * 2;
    const at = freeSpot(m.x + Math.cos(a) * 24, m.y + Math.sin(a) * 16, walls, size);
    const o = makeMob(`${m.key}+${h.next++}`, kind, Math.max(1, m.lv - 3), at.x, at.y, 40, h.next, true);
    o.mode = "chase";
    h.mobs.push(o);
  };
  for (const m of h.mobs) {
    if (m.mode === "dead") {
      // the felled come back to their spots, out of sight of the farmer; a boss or a little one does not
      if (!m.boss && !m.add && h.t - m.deadAt > HUNT.respawn && dist(me, m.home) > 180) {
        Object.assign(m, { x: m.home.x, y: m.home.y, hp: m.max, mode: "idle", to: null, wait: 1, modeT: 0 });
      }
      continue;
    }
    m.moving = false;
    const dMe = dist(m, me);
    if (dMe > AWAKE && m.mode !== "home") continue;
    m.touch = Math.max(0, m.touch - dt);
    const def = MONSTERS[m.kind];
    const flier = flies(m.kind);
    const go = (tx: number, ty: number, speed: number) => {
      const dx = tx - m.x;
      const dy = ty - m.y;
      const len = Math.hypot(dx, dy);
      if (len < 1) return;
      const step = Math.min(len, speed * dt);
      const next = moveFeet(m.x, m.y, (dx / len) * step, (dy / len) * step, flier ? [] : walls, size);
      if (Math.abs(next.x - m.x) > 0.01 || Math.abs(next.y - m.y) > 0.01) m.moving = true;
      if (Math.abs(dx) > 0.5) m.face = dx > 0 ? 1 : -1;
      m.x = next.x;
      m.y = next.y;
    };
    // noticing the farmer (none on the wing, nor when down)
    const aggro = m.boss ? HUNT.bossAggro : HUNT.aggro;
    if (m.mode === "idle" && !me.flying && !down && dMe < aggro) m.mode = "chase";
    // too far from home, or the farmer gone up or down: back home, healing
    if ((m.mode === "chase" || m.mode === "wind" || m.mode === "dash") && (dist(m, m.home) > HUNT.leash + (m.boss ? 60 : 0) || me.flying || down)) {
      if (m.add) {
        m.mode = "dead";
        m.deadAt = h.t;
        continue;
      }
      m.mode = "home";
    }
    if (m.mode === "home") {
      go(m.home.x, m.home.y, m.speed * 1.4);
      m.hp = Math.min(m.max, m.hp + m.max * 0.3 * dt);
      if (dist(m, m.home) < 6) m.mode = "idle";
      continue;
    }
    if (m.mode === "idle") {
      // wandering round its spot, waiting a little between walks
      if (m.to) {
        go(m.to.x, m.to.y, m.speed * 0.45);
        if (dist(m, m.to) < 2 || !m.moving) {
          m.to = null;
          m.wait = 1 + rng() * 2.5;
        }
      } else if ((m.wait -= dt) <= 0) {
        const a = rng() * Math.PI * 2;
        const r = rng() * m.roam;
        m.to = { x: m.home.x + Math.cos(a) * r, y: m.home.y + Math.sin(a) * r * 0.7 };
      }
      continue;
    }
    // ---- in the fight
    if (m.mode === "slam") {
      // the boss's slam: a warning, then the ground round it shakes
      if ((m.modeT -= dt) <= 0) {
        m.mode = "chase";
        m.slamT = 5 + rng() * 2;
        h.marks.push({ kind: "slam", x: m.x, y: m.y, ang: 0, r: 46, at: h.t });
        if (dMe < 46 && !me.flying) hurt(h, f, me, m.dmg * 1.3, m, ev);
      }
      continue;
    }
    if (m.mode === "wind") {
      if ((m.modeT -= dt) <= 0) {
        m.mode = "dash";
        m.modeT = 0.4;
        m.to = { x: m.x + (me.x - m.x) * 1.6, y: m.y + (me.y - m.y) * 1.6 };
      }
      continue;
    }
    if (m.mode === "dash") {
      if (m.to) go(m.to.x, m.to.y, m.speed * 3);
      if ((m.modeT -= dt) <= 0 || !m.moving) {
        m.mode = "chase";
        m.to = null;
        m.wait = 1.5;
      }
    } else if (def.act === "throw" && !m.boss) {
      // keeps its distance and throws
      if (dMe > 90) go(me.x, me.y, m.speed);
      else if (dMe < 56) go(m.x + (m.x - me.x), m.y + (m.y - me.y), m.speed * 0.8);
      else m.face = me.x > m.x ? 1 : -1;
      if ((m.throwT -= dt) <= 0 && dMe < 130) {
        m.throwT = 1.8 + rng() * 0.8;
        shoot(h, { x: m.x, y: m.y - 8 }, { x: me.x, y: me.y - 8 }, { kind: MOB_SHOT[def.shot ?? "bone"], mine: false, life: 1.4, r: 4, dmg: m.dmg * 0.8, pierce: false, burst: 0, back: 0 }, 110);
      }
    } else {
      // walks or flies at the farmer, a hop's pulse for the slimes
      const pulse = def.act === "hop" || def.act === "king" ? (Math.sin((h.t + m.seed) * 7) > -0.2 ? 1.4 : 0.2) : 1;
      if (dMe > m.r + 4) go(me.x, me.y, m.speed * pulse);
      else m.face = me.x > m.x ? 1 : -1;
      // a wolf crouches, then springs
      if (def.act === "charge" && dMe < 80 && dMe > 24 && (m.wait -= dt) <= 0) {
        m.mode = "wind";
        m.modeT = 0.45;
      }
    }
    // a boss: the slam, and its little ones called
    if (m.boss) {
      if ((m.slamT -= dt) <= 0 && dMe < 70) {
        m.mode = "slam";
        m.modeT = 0.8;
      }
      if (def.spawn && (m.callT -= dt) <= 0) {
        m.callT = 9 + rng() * 3;
        const adds = h.mobs.filter((o) => o.add && o.mode !== "dead" && o.key.startsWith(m.key)).length;
        if (adds < 4) {
          add(m, def.spawn);
          add(m, def.spawn);
          h.marks.push({ kind: "call", x: m.x, y: m.y, ang: 0, r: 30, at: h.t });
        }
      }
    }
    // a touch
    if (!me.flying && !down && dMe < m.r + 7 && m.touch <= 0) {
      m.touch = HUNT.touchEvery;
      hurt(h, f, me, m.dmg, m, ev);
    }
  }
  // the little ones felled are dropped from the list after a while
  h.mobs = h.mobs.filter((m) => !(m.add && m.mode === "dead" && h.t - m.deadAt > 2));

  // ---- the shots
  for (const s of h.shots) {
    s.life -= dt;
    if (s.back > 0 && (s.back -= dt) <= 0) {
      s.vx = -s.vx;
      s.vy = -s.vy;
      s.hit = [];
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.mine) {
      for (const m of h.mobs) {
        if (m.mode === "dead" || s.hit.includes(m.key) || Math.hypot(m.x - s.x, m.y - 6 - s.y) > m.r + s.r) continue;
        s.hit.push(m.key);
        if (s.burst) {
          s.life = 0;
          break;
        }
        strike(h, f, m, s.dmg, rng, ev);
        if (!s.pierce) {
          s.life = 0;
          break;
        }
      }
      if (s.burst && s.life <= 0) {
        h.marks.push({ kind: "burst", x: s.x, y: s.y, ang: 0, r: s.burst, at: h.t });
        for (const m of h.mobs) if (m.mode !== "dead" && Math.hypot(m.x - s.x, m.y - 6 - s.y) < s.burst + m.r) strike(h, f, m, s.dmg, rng, ev);
      }
    } else if (!me.flying && !down && Math.hypot(me.x - s.x, me.y - 8 - s.y) < 6 + s.r) {
      s.life = 0;
      hurt(h, f, me, s.dmg, null, ev);
    }
  }
  h.shots = h.shots.filter((s) => s.life > 0);

  // ---- what lies about: drawn in when near, picked up on touch
  for (const d of h.drops) {
    if (h.t - d.born < 0.35 || down) continue;
    const dd = dist(d, me);
    if (dd < HUNT.magnet) {
      const pull = Math.min(dd, 140 * dt);
      d.x += ((me.x - d.x) / (dd || 1)) * pull;
      d.y += ((me.y - d.y) / (dd || 1)) * pull;
    }
    if (dist(d, me) < HUNT.pick) {
      d.n = -d.n || -1;
      ev.push({ kind: "pick", drop: { ...d, n: Math.abs(d.n) } });
    }
  }
  h.drops = h.drops.filter((d) => d.n > 0 && h.t - d.born < 120);
  return ev;
}

/** whether the skill can be used: off its wait, with the mana for it */
export const skillReady = (h: Hunt, f: Fighter) => h.skillT <= 0 && h.mp >= skillById(f.skill).mp && h.hp > 0;

/**
 * The weapon's skill, aimed at the nearest monster (or the way the farmer faces): the sword's wave, the axe thrown
 * out and back, the spear's long thrust, the bow's five arrows, the staff's fireball.
 */
export function useSkill(h: Hunt, f: Fighter, me: Me, rng: () => number = Math.random): HuntEvent[] {
  const ev: HuntEvent[] = [];
  if (!skillReady(h, f) || me.flying) return ev;
  const sk = skillById(f.skill);
  h.mp -= sk.mp;
  h.skillT = sk.cd;
  h.fightAt = h.t;
  const target = nearestMob(h, me, 220);
  const from = { x: me.x, y: me.y - 8 };
  const aim = target ? { x: target.x, y: target.y - 6 } : { x: me.x + me.dir.x * 100, y: me.y - 8 + me.dir.y * 100 };
  const ang = Math.atan2(aim.y - from.y, aim.x - from.x);
  h.blow = { at: h.t, ang };
  const base = { mine: true, burst: 0, back: 0 } as const;
  if (f.skill === "slashwave") shoot(h, from, aim, { ...base, kind: "wave", life: ART.wave.life, r: ART.wave.r, dmg: ART.wave.dmg * f.skillDmg, pierce: true }, ART.wave.speed);
  else if (f.skill === "axethrow") shoot(h, from, aim, { ...base, kind: "axe", life: ART.axe.out * 2, r: ART.axe.r, dmg: ART.axe.dmg * f.skillDmg, pierce: true, back: ART.axe.out }, ART.axe.speed);
  else if (f.skill === "multishot")
    for (let k = 0; k < ART.multi.n; k++) {
      const a = ang + (k - (ART.multi.n - 1) / 2) * (ART.multi.fan / 2);
      shoot(h, from, { x: from.x + Math.cos(a) * 10, y: from.y + Math.sin(a) * 10 }, { ...base, kind: "arrow", life: ART.multi.life, r: 4, dmg: ART.multi.dmg * f.skillDmg, pierce: false }, ART.multi.speed);
    }
  else if (f.skill === "fireball") shoot(h, from, aim, { ...base, kind: "fire", life: 1, r: 6, dmg: ART.fireball.dmg * f.skillDmg, pierce: false, burst: 28 }, 200);
  else {
    // the thrust: everything along a line before the farmer
    const len = ART.thrust.len;
    h.marks.push({ kind: "thrust", x: from.x, y: from.y, ang, r: len, at: h.t });
    for (const m of h.mobs) {
      if (m.mode === "dead") continue;
      const px = m.x - from.x;
      const py = m.y - 6 - from.y;
      const along = px * Math.cos(ang) + py * Math.sin(ang);
      const across = Math.abs(-px * Math.sin(ang) + py * Math.cos(ang));
      if (along > -4 && along < len + m.r && across < ART.thrust.r + m.r) strike(h, f, m, ART.thrust.dmg * f.skillDmg, rng, ev);
    }
  }
  ev.push({ kind: "shot", weapon: false });
  return ev;
}

/** a potion drunk: health (a share of full) or mana back */
export function drink(h: Hunt, f: Fighter, id: PotionId, gives: number): boolean {
  if (h.hp <= 0) return false;
  if (id === "hp") {
    if (h.hp >= f.maxHp) return false;
    h.hp = Math.min(f.maxHp, h.hp + f.maxHp * gives);
  } else {
    if (h.mp >= f.maxMp) return false;
    h.mp = Math.min(f.maxMp, h.mp + gives);
  }
  return true;
}

/** back on one's feet (after being knocked out): full health and mana, and every monster back home */
export function revive(h: Hunt, f: Fighter) {
  h.hp = f.maxHp;
  h.mp = f.maxMp;
  h.shots = [];
  h.hurtAt = -99;
  for (const m of h.mobs) {
    if (m.mode === "dead") continue;
    Object.assign(m, { x: m.home.x, y: m.home.y, hp: m.max, mode: "idle", to: null, modeT: 0 });
  }
  h.mobs = h.mobs.filter((m) => !m.add);
}
