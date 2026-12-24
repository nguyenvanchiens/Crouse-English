/**
 * A fight out in the open, in the forest or on the beach: the monsters wandering round their spots, noticing the
 * farmer, chasing (never too far from home), striking on touch or throwing; the bosses slamming the ground round
 * them and calling their little ones; the farmer's blows, struck by themselves at whatever is in reach, a weapon's
 * skill on a key, potions; what falls (coins, potions, now and then a weapon) and the felled coming back. Pure but
 * for the random numbers it is handed, so it can be tested; the page draws it and pays for what is picked up.
 */
import { ARMORS, ART, KITS, MONSTERS, RING_POWER, TIER_ART, TIER_ATK, TIER_EVERY, WEAPONS, flies, skillById, skillPower, weaponById, type MonsterId, type PotionId, type SkillId, type Tier, type WeaponId } from "@/content/battle";
import { STONE_DROP } from "@/content/forge";
import { PIECE_DROP } from "@/content/hero-gear";
import { AIM, ARMS, BOSS_CAMPS, BOSS_POWER, CAMPS, HUNT, LEVEL, SHELL, STYLE, WEAPON_SHOP } from "@/content/hunt";
import type { RegionId } from "@/content/regions";
import { skillLevel, type Kit } from "./battle-gear";
import { heroBonus, rollPiece, type Loot, type Stats } from "./hero-gear";
import { plusMul, plusOf } from "./forge-plus";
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
  /** its level from the anvil (+1 to +10), 0 when plain */
  plus: number;
  /** shoots (a bow, a staff) rather than strikes up close */
  ranged: boolean;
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
  /** the weapon's four skills (the last its finisher, on rage), and each one's strength */
  skills: SkillId[];
  skillDmg: number[];
  /** the hunter's level, which opens the skills one by one */
  hunter: number;
  /** the share of blows taken that miss altogether */
  dodge: number;
  /** experience from a monster, times this */
  xpMul: number;
  /** what the hunter's own gear and stat points add (shares in %) */
  bonus: Stats;
}

export function fighterOf(kit: Kit, hunter: number): Fighter {
  const w = weaponById(kit.weapon) ?? WEAPONS[0];
  const k = kit.tier - 1;
  const armor = kit.armor ? ARMORS.find((a) => a.id === kit.armor) : undefined;
  const level = 1 + HUNT.dmgLevel * (hunter - 1);
  const power = kit.ring === "power" ? 1 + RING_POWER.dmg : 1;
  const wise = kit.ring === "wisdom";
  const skills = [...KITS[w.id]];
  const style = STYLE[w.id];
  // struck up at the anvil: every blow and skill harder
  const plus = plusOf(kit, w.id, kit.tier);
  const forged = plusMul(plus);
  // the hunter's own gear, its sets and the stat points
  const b = heroBonus(kit, hunter);
  const pc = (id: keyof Stats) => (b[id] ?? 0) / 100;
  const hit = 1 + pc("atk");
  return {
    weapon: w.id,
    tier: kit.tier,
    plus,
    ranged: style.ranged,
    maxHp: HUNT.hp + HUNT.hpLevel * (hunter - 1) + (armor?.hp ?? 0) + (b.hp ?? 0),
    maxMp: HUNT.mp + (wise ? RING_POWER.mp : 0) + (b.mp ?? 0),
    mpRegen: HUNT.mpRegen * (wise ? RING_POWER.regen : 1) * (1 + pc("regen")),
    atk: w.atk * TIER_ATK[k] * level * power * forged * hit,
    every: (w.every * TIER_EVERY[k]) / (1 + pc("haste")),
    reach: w.reach,
    cleave: w.cleave,
    shot: style.ranged ? style.range : 0,
    share: style.dmg,
    pace: w.pace,
    speed: w.speed,
    pierces: w.pierces,
    guard: w.guard * (armor?.guard ?? 1) * (1 - pc("def")),
    crit: HUNT.crit + (kit.ring === "fortune" ? RING_POWER.crit : 0) + pc("crit"),
    coins: (kit.ring === "fortune" ? 1 + RING_POWER.coins : 1) * (1 + pc("coins")),
    skills,
    skillDmg: skills.map((id) => TIER_ART[k] * skillPower(skillLevel(kit, id)) * level * power * forged * hit * (1 + pc("skill"))),
    hunter,
    dodge: pc("dodge"),
    xpMul: 1 + pc("xp"),
    bonus: b,
  };
}

/**
 * The hunter's strength in one number, for seeing at a glance what a change of gear does: the harm dealt a second
 * (crits counted) and the harm that can be taken (the guard and dodging counted), weighed together.
 */
export function combatPower(f: Fighter): number {
  const dps = (f.atk / f.every) * (1 + Math.min(1, f.crit));
  const ehp = f.maxHp / Math.max(0.05, f.guard) / Math.max(0.05, 1 - f.dodge);
  const skill = f.skillDmg.reduce((s, d) => s + d, 0) / Math.max(1, f.skillDmg.length);
  return Math.round(dps * 12 + ehp * 0.6 + skill * 2 + f.maxMp * 0.3);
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
  /** held still (frozen, stunned) until, and slowed until */
  frozen: number;
  slow: number;
  /** a boss's own power: the wait for the next, and (the king crab) in its shell until */
  powerT: number;
  shellUntil: number;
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
    frozen: -9,
    slow: -9,
    powerT: 5,
    shellUntil: -9,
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

export type ShotKind = "dart" | "arrow" | "orb" | "axe" | "wave" | "fire" | "bone" | "snow" | "poison" | "curse" | "tornado" | "sword" | "fireaxe" | "dragon" | "ice" | "phoenix";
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
  /** turning toward the nearest monster, so fast (the flying swords) */
  seek?: number;
  /** striking the same monster again after so long (the whirlwind, the dragon) */
  again?: number;
  tick?: number;
  /** freezing what it strikes for so long (the ice arrow) */
  freeze?: number;
  /** bursting this wide when it runs out (the fire axes) */
  blast?: number;
  /** when it was let fly, for its look */
  born?: number;
}
/**
 * A skill's ground: a spot (or a line) struck after a wait, once or every so often: the rain of arrows, the
 * blizzard, the meteor, the earth spikes, a falling sword, a bolt, the titan's chop.
 */
export type ZoneKind = "rain" | "frost" | "meteor" | "spike" | "sword" | "bolt" | "chop";
export interface Zone {
  kind: ZoneKind;
  x: number;
  y: number;
  r: number;
  /** a line: its angle and length from (x, y) */
  ang?: number;
  len?: number;
  /** when it was made, and when it next strikes */
  from: number;
  at: number;
  every: number;
  /** strikes left */
  n: number;
  dmg: number;
  freeze?: number;
  slow?: number;
}
export type DropKind = "coin" | "hp" | "mp" | "weapon" | "stone" | "blessed" | "piece";
export interface Drop {
  id: number;
  kind: DropKind;
  x: number;
  y: number;
  n: number;
  weapon?: WeaponId;
  tier?: Tier;
  /** a piece of the hunter's own gear */
  piece?: Loot;
  born: number;
  /** where it fell from (it pops out of the monster to where it lies) */
  ox?: number;
  oy?: number;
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
  /** waits: the next plain blow, and each skill's */
  atkT: number;
  cds: Partial<Record<SkillId, number>>;
  /** the rage for the finisher, 0 to 100, filled by blows that land */
  rage: number;
  zones: Zone[];
  /** the last blow, for drawing the weapon's swing */
  blow: { at: number; ang: number } | null;
  /** a skill's line or ring just now, for drawing */
  marks: { kind: "thrust" | "slam" | "burst" | "call" | "boom" | "ice" | "spike" | "bolt" | "dash" | "chop" | "shell" | "splash"; x: number; y: number; ang: number; r: number; at: number }[];
  /** a boss's blows that land where they were aimed after a warning (the kraken's arms): from when, what they do */
  threats: { x: number; y: number; r: number; from: number; at: number; dmg: number }[];
  next: number;
}
export type HuntEvent =
  | { kind: "hit"; x: number; y: number; dmg: number; crit: boolean; mob: boolean }
  | { kind: "kill"; mob: Mob }
  | { kind: "pick"; drop: Drop }
  | { kind: "knock"; dx: number; dy: number }
  | { kind: "dodge"; x: number; y: number }
  | { kind: "down" }
  | { kind: "shot"; weapon: boolean }
  | { kind: "dash"; dx: number; dy: number }
  | { kind: "skill"; id: SkillId };

export function startHunt(region: RegionId, mobs: Mob[], f: Fighter): Hunt {
  return { region, t: 0, mobs, shots: [], drops: [], hp: f.maxHp, mp: f.maxMp, hurtAt: -99, fightAt: -99, atkT: 0, cds: {}, rage: 0, zones: [], blow: null, marks: [], threats: [], next: 1 };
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
function hurt(h: Hunt, f: Fighter, me: Me, dmg: number, from: { x: number; y: number } | null, ev: HuntEvent[], rng: () => number) {
  if (h.hp <= 0) return;
  // nimble: the blow misses altogether
  if (f.dodge > 0 && rng() < f.dodge) {
    ev.push({ kind: "dodge", x: me.x, y: me.y - 12 });
    return;
  }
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
function strike(h: Hunt, f: Fighter, m: Mob, dmg: number, rng: () => number, ev: HuntEvent[], rage = 0) {
  if (m.mode === "dead") return;
  h.rage = Math.min(100, h.rage + rage);
  const crit = rng() < f.crit;
  // the king crab in its shell: a blow does a quarter of its harm
  const shelled = h.t < m.shellUntil;
  const d = Math.max(1, Math.round(dmg * (crit ? 2 : 1) * (shelled ? SHELL.harm : 1)));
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
    for (let k = 0; k < piles; k++) h.drops.push({ id: h.next++, kind: "coin", x: m.x + (k - (piles - 1) / 2) * 11 + (rng() - 0.5) * 6, y: m.y + 4 + (rng() - 0.5) * 8, n: Math.floor(coins / piles) + (k < coins % piles ? 1 : 0), born: h.t, ox: m.x, oy: m.y - 6 });
    if (!m.add && rng() < HUNT.potion) h.drops.push({ id: h.next++, kind: rng() < 0.6 ? "hp" : "mp", x: m.x + 12, y: m.y - 2, n: 1, born: h.t, ox: m.x, oy: m.y - 6 });
    if (m.boss || (!m.add && rng() < HUNT.weapon)) {
      const w = WEAPONS[Math.floor(rng() * WEAPONS.length)];
      const tier: Tier = m.boss && m.lv >= 9 && rng() < 0.35 ? 2 : 1;
      h.drops.push({ id: h.next++, kind: "weapon", x: m.x, y: m.y + 10, n: 1, weapon: w.id, tier, born: h.t, ox: m.x, oy: m.y - 6 });
    }
    // enhance stones for the anvil: now and then (the higher the monster, the likelier), a boss's heap in one pile,
    // and sometimes its blessed stone
    if (m.boss) {
      h.drops.push({ id: h.next++, kind: "stone", x: m.x - 14, y: m.y + 6, n: STONE_DROP.boss + Math.floor(m.lv * STONE_DROP.bossLv), born: h.t, ox: m.x, oy: m.y - 6 });
      if (rng() < STONE_DROP.blessed) h.drops.push({ id: h.next++, kind: "blessed", x: m.x + 14, y: m.y + 6, n: 1, born: h.t, ox: m.x, oy: m.y - 6 });
    } else if (!m.add && rng() < STONE_DROP.chance + STONE_DROP.chanceLv * m.lv) {
      h.drops.push({ id: h.next++, kind: "stone", x: m.x - 10, y: m.y + 2, n: 1, born: h.t, ox: m.x, oy: m.y - 6 });
    }
    // a piece of gear for the hunter: now and then, the higher the monster the likelier; a boss's always, and rarer
    if (m.boss || (!m.add && rng() < PIECE_DROP.chance + PIECE_DROP.chanceLv * m.lv)) {
      h.drops.push({ id: h.next++, kind: "piece", x: m.x + (m.boss ? 0 : 8), y: m.y + (m.boss ? -12 : 10), n: 1, piece: rollPiece(m.lv, m.boss ? "boss" : "mob", rng), born: h.t, ox: m.x, oy: m.y - 6 });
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
  coolDown(h, dt);
  h.atkT = Math.max(0, h.atkT - dt);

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
    // frozen or stunned: still, and no bite
    if (h.t < m.frozen) continue;
    const def = MONSTERS[m.kind];
    const flier = flies(m.kind);
    const go = (tx: number, ty: number, speed: number) => {
      const dx = tx - m.x;
      const dy = ty - m.y;
      const len = Math.hypot(dx, dy);
      if (len < 1) return;
      const step = Math.min(len, speed * (h.t < m.slow ? 0.45 : 1) * dt);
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
        if (dMe < 46 && !me.flying) hurt(h, f, me, m.dmg * 1.3, m, ev, rng);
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
      // its own power
      const power = BOSS_POWER[m.kind];
      if (power && (m.powerT -= dt) <= 0) {
        if (power === "shell" && m.hp < m.max * 0.85) {
          m.powerT = SHELL.every;
          m.shellUntil = h.t + SHELL.lasts;
          h.marks.push({ kind: "shell", x: m.x, y: m.y, ang: 0, r: m.r + 10, at: h.t });
        } else if (power === "arms" && dMe < ARMS.reach) {
          m.powerT = ARMS.every;
          // one arm where the farmer stands, the others round them
          for (let k = 0; k < ARMS.n; k++) {
            const a = rng() * Math.PI * 2;
            const off = k === 0 ? 0 : 26 + rng() * 18;
            const at = h.t + ARMS.warn + k * 0.25;
            h.threats.push({ x: me.x + Math.cos(a) * off, y: me.y + Math.sin(a) * off * 0.7, r: ARMS.r, from: h.t, at, dmg: m.dmg * ARMS.dmg });
          }
        }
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
      hurt(h, f, me, m.dmg, m, ev, rng);
    }
  }
  // the little ones felled are dropped from the list after a while
  h.mobs = h.mobs.filter((m) => !(m.add && m.mode === "dead" && h.t - m.deadAt > 2));

  // ---- a boss's blows that land after their warning
  for (const th of h.threats) {
    if (h.t < th.at) continue;
    h.marks.push({ kind: "splash", x: th.x, y: th.y, ang: 0, r: th.r, at: h.t });
    if (!me.flying && !down && Math.hypot(me.x - th.x, (me.y - th.y) / 0.7) < th.r + 4) hurt(h, f, me, th.dmg, null, ev, rng);
  }
  h.threats = h.threats.filter((th) => h.t < th.at);

  // ---- the skills' ground: each strikes when its wait is up
  for (const z of h.zones) {
    if (h.t < z.at || z.n <= 0) continue;
    z.n--;
    z.at += z.every;
    const last = z.n === 0;
    if (z.kind === "meteor" || z.kind === "sword" || z.kind === "bolt") h.marks.push({ kind: z.kind === "meteor" ? "boom" : z.kind === "bolt" ? "bolt" : "spike", x: z.x, y: z.y, ang: 0, r: z.r, at: h.t });
    else if (z.kind === "spike") h.marks.push({ kind: "spike", x: z.x, y: z.y, ang: 0, r: z.r, at: h.t });
    else if (z.kind === "chop") h.marks.push({ kind: "chop", x: z.x, y: z.y, ang: z.ang ?? 0, r: z.len ?? 0, at: h.t });
    for (const m of h.mobs) {
      if (m.mode === "dead") continue;
      let inside: boolean;
      if (z.len) {
        const px = m.x - z.x;
        const py = m.y - z.y;
        const along = px * Math.cos(z.ang ?? 0) + py * Math.sin(z.ang ?? 0);
        const across = Math.abs(-px * Math.sin(z.ang ?? 0) + py * Math.cos(z.ang ?? 0));
        inside = along > -6 && along < z.len + m.r && across < z.r + m.r;
      } else inside = Math.hypot(m.x - z.x, (m.y - z.y) * 1.3) < z.r + m.r;
      if (!inside) continue;
      strike(h, f, m, z.dmg, rng, ev);
      if (z.slow) m.slow = Math.max(m.slow, h.t + z.slow);
      if (z.freeze && (last || z.kind !== "frost")) m.frozen = Math.max(m.frozen, h.t + z.freeze);
    }
  }
  h.zones = h.zones.filter((z) => z.n > 0);

  // ---- the shots
  for (const s of h.shots) {
    s.life -= dt;
    if (s.mine && s.seek) {
      // the flying swords: turned toward the nearest monster
      const near = nearestMob(h, s, 160);
      if (near) {
        const sp = Math.hypot(s.vx, s.vy);
        const want = Math.atan2(near.y - 6 - s.y, near.x - s.x);
        const now = Math.atan2(s.vy, s.vx);
        let d = want - now;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        const a = now + Math.max(-s.seek * dt, Math.min(s.seek * dt, d));
        s.vx = Math.cos(a) * sp;
        s.vy = Math.sin(a) * sp;
      }
    }
    if (s.again && (s.tick = (s.tick ?? 0) + dt) >= s.again) {
      s.tick = 0;
      s.hit = [];
    }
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
        strike(h, f, m, s.dmg, rng, ev, s.kind === "arrow" || s.kind === "orb" ? HUNT_RAGE.blow : 1);
        if (s.freeze) m.frozen = Math.max(m.frozen, h.t + s.freeze);
        if (!s.pierce) {
          s.life = 0;
          break;
        }
      }
      if (s.burst && s.life <= 0) {
        h.marks.push({ kind: "burst", x: s.x, y: s.y, ang: 0, r: s.burst, at: h.t });
        for (const m of h.mobs) if (m.mode !== "dead" && Math.hypot(m.x - s.x, m.y - 6 - s.y) < s.burst + m.r) strike(h, f, m, s.dmg, rng, ev);
      }
      if (s.blast && s.life <= 0) {
        h.marks.push({ kind: "burst", x: s.x, y: s.y, ang: 0, r: s.blast, at: h.t });
        for (const m of h.mobs) if (m.mode !== "dead" && Math.hypot(m.x - s.x, m.y - 6 - s.y) < s.blast + m.r) strike(h, f, m, s.dmg * 0.8, rng, ev);
        s.blast = 0;
      }
    } else if (!me.flying && !down && Math.hypot(me.x - s.x, me.y - 8 - s.y) < 6 + s.r) {
      s.life = 0;
      hurt(h, f, me, s.dmg, null, ev, rng);
    }
  }
  h.shots = h.shots.filter((s) => s.life > 0);

  // ---- what lies about: drawn in when near, picked up on touch
  for (const d of h.drops) {
    if (h.t - d.born < 0.6 || down) continue;
    const dd = dist(d, me);
    if (dd < HUNT.magnet) {
      // drawn in faster the nearer it comes, as if pulled
      const pull = Math.min(dd, (100 + 170 * (1 - dd / HUNT.magnet)) * dt);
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

/** the monster the farmer means: the nearest within so far and round the way they face, else (for a blow) the nearest in reach */
function aimAt(h: Hunt, me: Me, within: number, cone: number, anyWithin: number): Mob | null {
  const face = Math.atan2(me.dir.y, me.dir.x);
  let best: Mob | null = null;
  let bd = Infinity;
  for (const m of h.mobs) {
    if (m.mode === "dead") continue;
    const d = dist(m, me) - m.r;
    if (d > within) continue;
    let off = Math.abs(Math.atan2(m.y - me.y, m.x - me.x) - face);
    if (off > Math.PI) off = Math.PI * 2 - off;
    // round the way they face counts first; one off to the side only when close
    const score = off <= cone ? d : d <= anyWithin ? d + 1000 : Infinity;
    if (score < bd) [best, bd] = [m, score];
  }
  return best;
}

/** whether a blow can be struck now */
export const attackReady = (h: Hunt) => h.atkT <= 0 && h.hp > 0;

/**
 * The farmer's plain blow, on the key or the button: up close, a blow before them at their reach that also catches
 * those round the one struck (the axe more); from afar, a shot. Aimed at the monster round the way they face, else
 * straight on. Nothing on the wing, nothing when down or before the last blow is done.
 */
export function attack(h: Hunt, f: Fighter, me: Me, rng: () => number = Math.random): HuntEvent[] {
  const ev: HuntEvent[] = [];
  if (!attackReady(h) || me.flying) return ev;
  const from = { x: me.x, y: me.y - 8 };
  if (f.ranged) {
    const target = aimAt(h, me, f.shot, AIM.ranged, f.shot * 0.5);
    const aim = target ? { x: target.x, y: target.y - 6 } : { x: from.x + me.dir.x * 100, y: from.y + me.dir.y * 100 };
    h.atkT = f.every * f.pace;
    h.blow = { at: h.t, ang: Math.atan2(aim.y - from.y, aim.x - from.x) };
    shoot(h, from, aim, { kind: WEAPON_SHOT[f.weapon], mine: true, life: f.shot / f.speed + 0.1, r: 5, dmg: f.atk * f.share, pierce: f.pierces, burst: 0, back: 0 }, f.speed);
    ev.push({ kind: "shot", weapon: true });
    return ev;
  }
  h.atkT = f.every;
  const target = aimAt(h, me, f.reach, AIM.melee, f.reach);
  const ang = target ? Math.atan2(target.y - 6 - from.y, target.x - from.x) : Math.atan2(me.dir.y, me.dir.x);
  h.blow = { at: h.t, ang };
  if (!target) return ev;
  strike(h, f, target, f.atk, rng, ev, HUNT_RAGE.blow);
  if (f.cleave > 0)
    for (const o of h.mobs) if (o !== target && o.mode !== "dead" && dist(o, target) < f.cleave + o.r && dist(o, me) - o.r < f.reach + f.cleave) strike(h, f, o, f.atk * 0.6, rng, ev, 1);
  return ev;
}

/** a weapon tier in the shop: its price and the hunter level it asks */
export const shopPrice = (base: number, tier: Tier) => base * WEAPON_SHOP.times[tier - 1];
export const shopLevel = (tier: Tier) => WEAPON_SHOP.level[tier - 1];

/** the hunter level each of the four skills opens at (the last, the finisher, also wants a full rage) */
export const SKILL_LEVEL = [1, 2, 4, 6] as const;
/** the rage a blow that lands brings */
const HUNT_RAGE = { blow: 5 } as const;

/** whether a skill slot is open to this hunter */
export const skillOpen = (f: Fighter, slot: number) => f.hunter >= SKILL_LEVEL[slot];
/** whether the skill in a slot can be used now: open, off its wait, with the mana (or, the finisher, the rage) */
export function skillReady(h: Hunt, f: Fighter, slot: number) {
  const id = f.skills[slot];
  if (!id || h.hp <= 0 || !skillOpen(f, slot)) return false;
  if (slot === 3) return h.rage >= 100;
  return (h.cds[id] ?? 0) <= 0 && h.mp >= skillById(id).mp;
}
/** how much of a skill's wait is left, 0 to 1 */
export function skillWait(h: Hunt, f: Fighter, slot: number) {
  const id = f.skills[slot];
  if (slot === 3) return 1 - h.rage / 100;
  const cd = skillById(id).cd || 1;
  return Math.max(0, Math.min(1, (h.cds[id] ?? 0) / cd));
}
/** the waits run down (called each frame by stepHunt) */
function coolDown(h: Hunt, dt: number) {
  for (const k of Object.keys(h.cds) as SkillId[]) h.cds[k] = Math.max(0, (h.cds[k] ?? 0) - dt);
}

/** the standing monsters nearest a point, nearest first, at most n, within so far */
function nearestN(h: Hunt, p: { x: number; y: number }, within: number, n: number): Mob[] {
  return h.mobs
    .filter((m) => m.mode !== "dead" && dist(m, p) < within)
    .sort((a, b) => dist(a, p) - dist(b, p))
    .slice(0, n);
}

/**
 * A skill used: aimed at the monster the farmer means (round the way they face) or straight on. The sword's wave,
 * whirlwind and flying swords; the axe thrown, the earth spikes and the fire axes; the spear's thrust, charge and
 * dragon; the bow's fan of arrows, rain of arrows and ice arrow; the staff's fireball, blizzard and meteor; and each
 * weapon's finisher on a full rage.
 */
export function fireSkill(h: Hunt, f: Fighter, me: Me, slot = 0, rng: () => number = Math.random): HuntEvent[] {
  const ev: HuntEvent[] = [];
  if (!skillReady(h, f, slot) || me.flying) return ev;
  const id = f.skills[slot];
  const sk = skillById(id);
  const power = f.skillDmg[slot];
  if (slot === 3) h.rage = 0;
  else {
    h.mp -= sk.mp;
    h.cds[id] = sk.cd;
  }
  h.fightAt = h.t;
  const from = { x: me.x, y: me.y - 8 };
  const target = aimAt(h, me, 230, 0.9, 120);
  const aim = target ? { x: target.x, y: target.y - 6 } : { x: from.x + me.dir.x * 100, y: from.y + me.dir.y * 100 };
  const ang = Math.atan2(aim.y - from.y, aim.x - from.x);
  /** a spot on the ground the skill falls on: the monster meant, else straight on */
  const spot = target ? { x: target.x, y: target.y } : { x: me.x + me.dir.x * 90, y: me.y + me.dir.y * 90 };
  h.blow = { at: h.t, ang };
  const base = { mine: true, burst: 0, back: 0, born: h.t } as const;
  const fan = (n: number, spread: number, s: Omit<Shot, "x" | "y" | "vx" | "vy" | "hit">, speed: number) => {
    for (let k = 0; k < n; k++) {
      const a = ang + (k - (n - 1) / 2) * spread;
      shoot(h, from, { x: from.x + Math.cos(a) * 10, y: from.y + Math.sin(a) * 10 }, s, speed);
    }
  };
  const zone = (z: Omit<Zone, "from">) => h.zones.push({ ...z, from: h.t });
  const lineHit = (len: number, r: number, dmg: number) => {
    for (const m of h.mobs) {
      if (m.mode === "dead") continue;
      const px = m.x - from.x;
      const py = m.y - 6 - from.y;
      const along = px * Math.cos(ang) + py * Math.sin(ang);
      const across = Math.abs(-px * Math.sin(ang) + py * Math.cos(ang));
      if (along > -4 && along < len + m.r && across < r + m.r) strike(h, f, m, dmg, rng, ev);
    }
  };
  switch (id) {
    // ---- the sword
    case "slashwave":
      shoot(h, from, aim, { ...base, kind: "wave", life: ART.wave.life, r: ART.wave.r, dmg: ART.wave.dmg * power, pierce: true }, ART.wave.speed);
      break;
    case "whirlwind":
      shoot(h, from, aim, { ...base, kind: "tornado", life: ART.tornado.life, r: ART.tornado.r, dmg: ART.tornado.dmg * power, pierce: true, again: ART.tornado.every * 2 }, ART.tornado.speed);
      break;
    case "flyswords":
      fan(ART.fly.n + f.tier - 1, 0.5, { ...base, kind: "sword", life: ART.fly.life, r: ART.fly.r, dmg: ART.fly.dmg * power * 0.6, pierce: false, seek: ART.fly.turn }, ART.fly.speed);
      break;
    case "swordrain":
      nearestN(h, me, 230, ART.swords.max).forEach((m, k) => zone({ kind: "sword", x: m.x, y: m.y, r: ART.swords.r, at: h.t + ART.swords.wait + k * ART.swords.gap, every: 1, n: 1, dmg: ART.swords.dmg * power }));
      break;
    // ---- the axe
    case "axethrow":
      shoot(h, from, aim, { ...base, kind: "axe", life: ART.axe.out * 2, r: ART.axe.r, dmg: ART.axe.dmg * power, pierce: true, back: ART.axe.out }, ART.axe.speed);
      break;
    case "quake":
      for (let k = 0; k < ART.spikes.n; k++) {
        const d = ART.spikes.from + k * ART.spikes.step;
        zone({ kind: "spike", x: me.x + Math.cos(ang) * d, y: me.y + Math.sin(ang) * d, r: ART.spikes.r, at: h.t + ART.spikes.wait + k * ART.spikes.gap, every: 1, n: 1, dmg: ART.spikes.dmg * power, freeze: ART.spikes.stun });
      }
      break;
    case "fireaxes":
      fan(ART.fireaxe.n, ART.fireaxe.fan, { ...base, kind: "fireaxe", life: ART.fireaxe.life, r: ART.fireaxe.r, dmg: ART.fireaxe.dmg * power, pierce: true, blast: ART.fireaxe.blast }, ART.fireaxe.speed);
      break;
    case "titanchop":
      zone({ kind: "chop", x: me.x, y: me.y, r: ART.chop.r, ang, len: ART.chop.len, at: h.t + ART.chop.wait, every: 1, n: 1, dmg: ART.chop.dmg * power, freeze: ART.chop.stun });
      break;
    // ---- the spear
    case "thrust":
      h.marks.push({ kind: "thrust", x: from.x, y: from.y, ang, r: ART.thrust.len, at: h.t });
      lineHit(ART.thrust.len, ART.thrust.r, ART.thrust.dmg * power);
      break;
    case "charge": {
      const len = 110;
      h.marks.push({ kind: "dash", x: me.x, y: me.y, ang, r: len, at: h.t });
      lineHit(len, ART.charge.reach + 4, ART.charge.dmg * power);
      ev.push({ kind: "dash", dx: Math.cos(ang) * len, dy: Math.sin(ang) * len });
      break;
    }
    case "dragon":
      shoot(h, from, aim, { ...base, kind: "dragon", life: 1.5, r: 12, dmg: 34 * power, pierce: true, again: 0.4 }, 170);
      break;
    case "dragonfury":
      for (let k = 0; k < ART.fury.dragons; k++) {
        const a = ang + (k / ART.fury.dragons) * Math.PI * 2;
        shoot(h, from, { x: from.x + Math.cos(a) * 10, y: from.y + Math.sin(a) * 10 }, { ...base, kind: "dragon", life: 1.6, r: 12, dmg: 40 * power, pierce: true, again: 0.4 }, 170);
      }
      break;
    // ---- the bow
    case "multishot":
      fan(ART.multi.n, ART.multi.fan / 2, { ...base, kind: "arrow", life: ART.multi.life, r: 4, dmg: ART.multi.dmg * power, pierce: false }, ART.multi.speed);
      break;
    case "arrowrain":
      zone({ kind: "rain", x: spot.x, y: spot.y, r: ART.rain.r, at: h.t + ART.rain.wait, every: ART.rain.every, n: 7, dmg: ART.rain.dmg * power });
      break;
    case "icearrow":
      shoot(h, from, aim, { ...base, kind: "ice", life: ART.ice.life, r: 5, dmg: ART.ice.dmg * power, pierce: true, freeze: ART.ice.freeze }, ART.ice.speed);
      break;
    case "phoenix":
      shoot(h, from, aim, { ...base, kind: "phoenix", life: ART.phoenix.life, r: ART.phoenix.r, dmg: ART.phoenix.dmg * power, pierce: true }, ART.phoenix.speed);
      break;
    // ---- the staff
    case "fireball":
      shoot(h, from, aim, { ...base, kind: "fire", life: 1, r: 6, dmg: ART.fireball.dmg * power, pierce: false, burst: 28 }, 200);
      break;
    case "frost":
      zone({ kind: "frost", x: spot.x, y: spot.y, r: ART.blizzard.r, at: h.t + ART.blizzard.wait, every: ART.blizzard.every, n: ART.blizzard.falls, dmg: ART.blizzard.dmg * power, slow: 1, freeze: ART.blizzard.freeze });
      break;
    case "meteor":
      zone({ kind: "meteor", x: spot.x, y: spot.y, r: ART.meteor.r, at: h.t + ART.meteor.wait, every: 1, n: 1, dmg: ART.meteor.dmg * power });
      break;
    case "storm":
      nearestN(h, me, 240, ART.storm.max).forEach((m, k) => zone({ kind: "bolt", x: m.x, y: m.y, r: 14, at: h.t + 0.2 + k * 0.1, every: 1, n: 1, dmg: ART.storm.dmg * power }));
      break;
    default:
      break;
  }
  ev.push({ kind: "shot", weapon: false }, { kind: "skill", id });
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
  h.zones = [];
  h.threats = [];
  h.hurtAt = -99;
  for (const m of h.mobs) {
    if (m.mode === "dead") continue;
    Object.assign(m, { x: m.home.x, y: m.home.y, hp: m.max, mode: "idle", to: null, modeT: 0 });
  }
  h.mobs = h.mobs.filter((m) => !m.add);
}
