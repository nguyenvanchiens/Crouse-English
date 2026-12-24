/**
 * The Monster Wood's fighting, as a simulation: the farmer, the monsters and what they do, shots, drops and the
 * waves. One `step` moves it all on by a slice of time; the page draws it and feeds it the player's input. It is
 * mutated in place (a game loop runs this sixty times a second), and every step leaves a list of what happened
 * for the page's sounds and effects. No drawing or clock here, so it can be tested.
 */
import type { Stats as HeroStats } from "./hero-gear";
import { ART, DRAGON, KITS, SKILLS, GROUND, MONSTERS, PATCHES, flies, stageById, STAGES, SKILL_UP, skillPower, skillSteps, type Ground, type StageId, POTIONS, TIER_ART, RUNES, TIER_ATK, TIER_EVERY, WAVES, skillById, type MonsterId, type PotionId, type RuneId, type SkillId, type Tier, CHEST_COINS, WEAPONS, weaponById, type WeaponId, ENDLESS, PET_FIGHT, PET_HEART, RING_POWER, armorById, type ArmorId, type RingId, TOWER, TRAITS, traitById, type TraitId, DAILY, RAGE, RAGE_LINES } from "@/content/battle";
import { plusMul } from "./forge-plus";
import type { Rng } from "./test-draw";
import { masteryMul, type Book } from "./bestiary";

export const ARENA = { w: 960, h: 640 };
/** where anyone can stand: inside the ring of trees */
export const BOUNDS = { x0: 84, y0: 96, x1: 888, y1: 564 };
/** rocks round the clearing (where the arena picture has them): the farmer and the walking monsters go round them */
export const ROCKS = [
  { x: 298, y: 74, r: 22 },
  { x: 771, y: 90, r: 25 },
  { x: 309, y: 232, r: 10 },
  { x: 76, y: 276, r: 19 },
  { x: 868, y: 255, r: 16 },
  { x: 592, y: 314, r: 10 },
  { x: 891, y: 392, r: 20 },
  { x: 67, y: 422, r: 25 },
  { x: 548, y: 530, r: 10 },
  { x: 282, y: 562, r: 20 },
  { x: 664, y: 582, r: 22 },
  { x: 856, y: 541, r: 13 },
];
export const HERO_START = { x: 512, y: 282 };

export interface Vec { x: number; y: number }

export interface Stats {
  speed: number;
  atk: number;
  /** seconds between swings */
  atkEvery: number;
  atkRange: number;
  /** others hurt round the one struck, this close to it */
  cleave: number;
  /** how far the plain attack reaches as a shot, when nothing is close enough to strike */
  shotRange: number;
  /** a shot's damage as a share of a blow's, its wait as a share of a blow's, its speed, and whether it goes through */
  shotShare: number;
  shotPace: number;
  shotSpeed: number;
  pierce: boolean;
  /** the share of each wait between blows and shots (brave runes cut it) */
  haste: number;
  /** the share of damage taken that the weapon lets through (a blade guards, a bow does not) */
  guard: number;
  dmgMul: number;
  cdMul: number;
  mpRegen: number;
  pickup: number;
  crit: number;
  lifesteal: number;
  /** the share of damage taken */
  armor: number;
  coinMul: number;
  fireMul: number;
  frostDur: number;
  frostDmg: number;
}

export interface Hero extends Vec {
  /** what it fights with, its tier, and its level from the anvil */
  weapon: WeaponId;
  tier: Tier;
  plus: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  face: Vec;
  /** how it is moving: straight from the stick, except on ice, where it slides round to the new way */
  vel: Vec;
  moving: boolean;
  /** seconds walked, for the walking frames */
  walk: number;
  dashT: number;
  dashDir: Vec;
  /** seconds left of not being hurt */
  invuln: number;
  atkCd: number;
  cds: Record<SkillId, number>;
  /** the storm's charge, 0 to 100 */
  charge: number;
  /** the dragon skill's level: how many dragons it sends */
  dragonLv: number;
  /** each skill's level, bought at the camp */
  skillLv: Partial<Record<SkillId, number>>;
  /** the spear's charge still to run */
  charge2: { t: number; dir: Vec; struck: number[] } | null;
  stats: Stats;
  runes: Partial<Record<RuneId, number>>;
}

/** the pet that came along: it runs at the monsters near the farmer and bites, and fetches coins */
export interface Pal extends Vec {
  kind: string;
  /** a bite, as a share of the farmer's blow (its hearts counted in) */
  dmg: number;
  every: number;
  speed: number;
  fetch: number;
  slows: boolean;
  flies: boolean;
  cd: number;
  left: boolean;
  moving: boolean;
  walk: number;
}

export type MobMode = "walk" | "wind" | "charge" | "slam" | "leap";

export interface Mob extends Vec {
  id: number;
  kind: MonsterId;
  hp: number;
  maxHp: number;
  /** knocked back */
  vx: number;
  vy: number;
  /** when it was last hit, for the flash */
  hitAt: number;
  touchCd: number;
  slowUntil: number;
  frozenUntil: number;
  mode: MobMode;
  modeT: number;
  aim: Vec;
  /** a per-monster offset, so a crowd does not move as one */
  seed: number;
  shootCd: number;
  /** the king slime's splits done */
  splits: number;
  face: number;
  /** a stronger one of its kind, glowing red: more health, harder blows, more coins */
  elite?: boolean;
  /** a tower boss's traits at work: its blows and its pace, against its kind's */
  boost?: { dmg: number; spd: number };
  /** a boss below half its health, in a rage: faster and harder-hitting */
  rage?: boolean;
}

/** a dragon in flight: where it set out and which way, how long it has flown, its side of the weave */
export interface Dragon extends Vec {
  id: number;
  from: Vec;
  dir: Vec;
  age: number;
  side: number;
  /** the monsters it has struck already */
  struck: number[];
  /** where it has been, latest first, for its body */
  trail: Vec[];
  dmg: number;
  /** the level of the skill that sent it, for how it is drawn */
  lv?: number;
}

export interface Shot extends Vec {
  id: number;
  vx: number;
  vy: number;
  r: number;
  dmg: number;
  from: "hero" | "mob";
  kind: "fireball" | "arrow" | "bone" | "snow" | "fire" | "poison" | "curse" | "wave" | "axe" | "ice" | "phoenix" | "tornado" | "flysword" | "fireaxe";
  /** a thrown axe on its way back */
  back?: boolean;
  /** the whirlwind's next cut; a flying sword's wait before it seeks */
  tick?: number;
  /** the monster a flying sword seeks */
  aim?: number;
  /** whose arrow: the weapon it flew from */
  style?: WeaponId;
  /** a skill's shot: the skill's level, for how it is drawn (empowered at 3, awakened at 5) */
  lv?: number;
  /** the monsters an arrow that goes through has struck already */
  struck?: number[];
  life: number;
  /** a fireball's blast */
  blast: number;
}

export interface Drop extends Vec {
  id: number;
  kind: "coin" | "heart" | "mana" | "chest";
  /** height of its bounce, and its speed upwards */
  z: number;
  vz: number;
  vx: number;
  vy: number;
  age: number;
}

/** where a weapon skill lands: the arrows' rain or the meteor, going off at `at` (again every `every`, `left` times) */
export interface Zone extends Vec {
  id: number;
  kind: "rain" | "meteor" | "sword" | "chop" | "spike" | "blizzard";
  /** the titan chop's line: its way and length (r its half width) */
  dir?: Vec;
  len?: number;
  r: number;
  from: number;
  at: number;
  every: number;
  left: number;
  dmg: number;
  /** the skill's level, for how it is drawn */
  lv?: number;
}

/** a warning on the ground: when it runs out, whoever stands in it is hit */
export interface Mark extends Vec {
  r: number;
  from: number;
  until: number;
  dmg: number;
  by: number;
}

export type BattleEvent =
  | { type: "hit"; x: number; y: number; dmg: number; crit: boolean }
  | { type: "die"; x: number; y: number; kind: MonsterId }
  /** a boss flies into a rage, shouting one of RAGE_LINES */
  | { type: "rage"; x: number; y: number; kind: MonsterId; line: number }
  | { type: "cast"; skill: SkillId; x: number; y: number; lv: number }
  | { type: "hurt"; dmg: number }
  | { type: "pick"; kind: Drop["kind"] }
  | { type: "boom"; x: number; y: number; r: number }
  | { type: "slash"; x: number; y: number; ang: number }
  | { type: "shoot"; x: number; y: number; ang: number }
  | { type: "slam"; x: number; y: number; r: number }
  | { type: "zap"; x: number; y: number }
  | { type: "new"; kind: MonsterId }
  | { type: "chest"; weapon: WeaponId; coins: number; x: number; y: number }
  | { type: "clear"; wave: number }
  | { type: "upgrade"; skill: SkillId; level: number }
  | { type: "drink"; potion: PotionId; x: number; y: number }
  | { type: "strike"; kind: "rain" | "meteor" | "sword" | "chop" | "thrust" | "spike" | "blizzard" | "flysword"; x: number; y: number; r: number; ang?: number; len?: number }
  | { type: "bite"; x: number; y: number }
  | { type: "over" }
  /** a floor of the tower won: the coins of its first win (0 when won before), and whether a chest came with them */
  | { type: "floor"; floor: number; bonus: number; chest: boolean };

export interface Battle {
  /** where the fight is */
  stage: StageId;
  /** the weapons' levels from the anvil, by "<weapon>-<tier>" */
  plus: Partial<Record<string, number>>;
  t: number;
  wave: number;
  phase: "fight" | "rune" | "over" | "won";
  hero: Hero;
  mobs: Mob[];
  shots: Shot[];
  dragons: Dragon[];
  drops: Drop[];
  marks: Mark[];
  zones: Zone[];
  /** who is still to come this wave, when and where */
  queue: { kind: MonsterId; at: number; x: number; y: number; elite?: boolean }[];
  coins: number;
  kills: number;
  /** this run's beaten monsters by kind, for the Monster Book */
  killsBy: Book;
  /** the Monster Book's stars by kind: each a little more damage against that kind */
  mastery: Partial<Record<MonsterId, number>>;
  seen: MonsterId[];
  nextId: number;
  events: BattleEvent[];
  /** the weapons the player has found (in any run), so a chest favours new ones */
  owned: WeaponId[];
  /** a chest has come out of a common monster this wave (one a wave at most) */
  chestWave: boolean;
  /** the potions carried, drunk one at a time */
  potions: Record<PotionId, number>;
  /** the pet that came along, if any */
  pal: Pal | null;
  /** endless mode: the waves never stop */
  endless: boolean;
  /** the Boss Tower: each wave is a floor (the wave number is the floor's), climbing until the farmer falls */
  tower: boolean;
  /** the Daily Boss: one floor of the tower, won when its boss falls; and whether its chest is still to come today */
  daily: boolean;
  dailyChest: boolean;
  /** the highest floor won before this climb, so only a floor won the first time pays its coins */
  towerBest: number;
  /** the traits of this floor's bosses */
  traits: TraitId[];
}

export interface Input {
  /** where the player is steering, each part from -1 to 1 */
  move: Vec;
  cast: SkillId | null;
  /** a potion to drink */
  drink?: PotionId | null;
}

const BASE: Stats = {
  speed: 70,
  atk: 12,
  atkEvery: 0.5,
  atkRange: 26,
  cleave: 12,
  shotRange: 130,
  shotShare: 0.7,
  shotPace: 1.3,
  shotSpeed: 240,
  pierce: false,
  haste: 1,
  guard: 1,
  dmgMul: 1,
  cdMul: 1,
  mpRegen: 8,
  pickup: 22,
  crit: 0,
  lifesteal: 0,
  armor: 1,
  coinMul: 1,
  fireMul: 1,
  frostDur: 2.5,
  frostDmg: 15,
};

/** what a battle starts with: the weapon in hand and its tier, those found before, and the potions carried */
export interface Start {
  stage?: StageId;
  weapon?: WeaponId;
  tier?: Tier;
  /** the weapons' levels from the anvil */
  plus?: Partial<Record<string, number>>;
  owned?: WeaponId[];
  skills?: Partial<Record<SkillId, number>>;
  potions?: Record<PotionId, number>;
  armor?: ArmorId | null;
  ring?: RingId | null;
  /** what the hunter's own gear and stat points add (shares in %), from the character sheet */
  bonus?: HeroStats;
  /** the pet walking with the farmer, and its hearts */
  pet?: { kind: string; hearts: number } | null;
  endless?: boolean;
  /** the Boss Tower, from this floor; and the highest floor won before */
  tower?: number;
  towerBest?: number;
  /** the Monster Book's stars by kind */
  mastery?: Partial<Record<MonsterId, number>>;
  /** the Daily Boss (with tower: its floor), and whether today's chest is still to come */
  daily?: boolean;
  dailyChest?: boolean;
}

export function newBattle(rng: Rng, start: Start = {}): Battle {
  const b: Battle = {
    stage: start.stage ?? "wood",
    t: 0,
    wave: 0,
    phase: "fight",
    hero: {
      ...HERO_START,
      hp: 150,
      maxHp: 150,
      mp: 60,
      maxMp: 60,
      face: { x: 0, y: 1 },
      vel: { x: 0, y: 0 },
      moving: false,
      walk: 0,
      dashT: 0,
      dashDir: { x: 0, y: 1 },
      invuln: 0,
      atkCd: 0,
      cds: Object.fromEntries(SKILLS.map((k) => [k.id, 0])) as Record<SkillId, number>,
      charge: 0,
      dragonLv: 1,
      skillLv: { ...start.skills },
      charge2: null,
      stats: { ...BASE },
      runes: {},
      weapon: "sword",
      tier: 1,
      plus: 0,
    },
    mobs: [],
    shots: [],
    dragons: [],
    drops: [],
    marks: [],
    zones: [],
    queue: [],
    coins: 0,
    kills: 0,
    killsBy: {},
    mastery: { ...start.mastery },
    seen: [],
    owned: [...new Set<WeaponId>(["sword", ...(start.owned ?? [])])],
    chestWave: false,
    nextId: 1,
    events: [],
    potions: { hp: start.potions?.hp ?? 0, mp: start.potions?.mp ?? 0 },
    pal: null,
    endless: !start.tower && !!start.endless,
    tower: !!start.tower,
    daily: !!start.tower && !!start.daily,
    dailyChest: !!start.tower && !!start.daily && !!start.dailyChest,
    towerBest: start.daily ? Infinity : Math.max(0, start.towerBest ?? 0),
    traits: [],
    plus: { ...(start.plus ?? {}) },
  };
  // a climb from a floor above the first: the waves before it count as won
  if (start.tower) b.wave = Math.max(0, Math.floor(start.tower) - 1);
  equip(b, start.weapon ?? "sword", start.tier ?? 1);
  wearGear(b, start.armor ?? null, start.ring ?? null);
  wearHero(b, start.bonus ?? {});
  const pf = start.pet ? PET_FIGHT[start.pet.kind] : undefined;
  if (start.pet && pf) {
    b.pal = {
      kind: start.pet.kind,
      x: HERO_START.x - 16,
      y: HERO_START.y + 6,
      dmg: pf.dmg * (1 + PET_HEART * Math.max(0, start.pet.hearts)),
      every: pf.every,
      speed: pf.speed,
      fetch: pf.fetch,
      slows: !!pf.slows,
      flies: start.pet.kind === "parrot",
      cd: 0.6,
      left: false,
      moving: false,
      walk: 0,
    };
  }
  startWave(b, rng);
  return b;
}

/** armour and a ring put on for the run: more health and less damage, and the ring's strength */
function wearGear(b: Battle, armor: ArmorId | null, ring: RingId | null) {
  const h = b.hero;
  const s = h.stats;
  if (armor) {
    const a = armorById(armor);
    h.maxHp += a.hp;
    h.hp += a.hp;
    s.armor *= a.guard;
  }
  if (ring === "power") s.dmgMul += RING_POWER.dmg;
  else if (ring === "wisdom") {
    h.maxMp += RING_POWER.mp;
    h.mp += RING_POWER.mp;
    s.mpRegen *= RING_POWER.regen;
  } else if (ring === "fortune") {
    s.crit += RING_POWER.crit;
    s.coinMul += RING_POWER.coins;
  }
}

/** the hunter's own gear and stat points: health, mana, harder blows and skills, faster blows, guard, crits, coins */
function wearHero(b: Battle, bonus: HeroStats) {
  const h = b.hero;
  const s = h.stats;
  const pc = (id: keyof HeroStats) => (bonus[id] ?? 0) / 100;
  if (bonus.hp) {
    h.maxHp += bonus.hp;
    h.hp += bonus.hp;
  }
  if (bonus.mp) {
    h.maxMp += bonus.mp;
    h.mp += bonus.mp;
  }
  s.dmgMul += pc("atk") + pc("skill") / 2;
  s.mpRegen *= 1 + pc("regen");
  s.haste /= 1 + pc("haste");
  s.atkEvery /= 1 + pc("haste");
  // dodging counts as less harm taken, on average
  s.armor *= (1 - pc("def")) * (1 - pc("dodge"));
  s.crit += pc("crit");
  s.coinMul += pc("coins");
}

/** who comes in an endless wave: every kind of the stage, more each wave, and a boss every few waves (two later on) */
export function endlessKinds(n: number, stage: StageId): MonsterId[] {
  const st = stageById(stage);
  const count = Math.min(ENDLESS.maxCount, Math.round(8 + n * 2));
  const pool = st.pool;
  const mobs = Array.from({ length: count }, (_, k) => pool[(k + n) % pool.length]);
  if (n % ENDLESS.bossEvery !== 0) return mobs;
  const turn = (n / ENDLESS.bossEvery) % 2;
  const bosses = n >= ENDLESS.twoBossesFrom ? [st.bosses[0], st.bosses[1]] : [st.bosses[turn === 1 ? 0 : 1]];
  return [...bosses, ...mobs.slice(0, Math.round(count * 0.6))];
}

/* ---- the Boss Tower */

/** the line a boss shouts in its rage: its own, by the wave */
export const rageLine = (kind: MonsterId, wave: number) => (Object.keys(MONSTERS).indexOf(kind) + wave) % RAGE_LINES.length;

/** a day's number from its key (YYYY-MM-DD), spread out so that days in a row differ */
function dayHash(day: string): number {
  let x = 2166136261;
  for (let i = 0; i < day.length; i++) x = Math.imul(x ^ day.charCodeAt(i), 16777619);
  return x >>> 0;
}

/** the Daily Boss of a day (YYYY-MM-DD): never the same two days running */
export function dailyBoss(day: string): MonsterId {
  const k = dayHash(day) % TOWER_BOSSES.length;
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  const before = dayHash(d.toISOString().slice(0, 10)) % TOWER_BOSSES.length;
  return TOWER_BOSSES[k === before ? (k + 1) % TOWER_BOSSES.length : k];
}

/** the tower floor the Daily Boss is fought as: its own boss's floor, a little below the best floor won (alone, never a tenth floor's pair) */
export function dailyFloor(day: string, best: number): number {
  const base = Math.max(DAILY.min, Math.round(Math.max(0, best) * DAILY.ease));
  const k = TOWER_BOSSES.indexOf(dailyBoss(day));
  let f = base + ((((k + 1 - base) % TOWER_BOSSES.length) + TOWER_BOSSES.length) % TOWER_BOSSES.length);
  while (f % 10 === 0) f += TOWER_BOSSES.length;
  return f;
}

/** the Daily Boss's coins: more on a higher floor and for each day running it was beaten (up to a week) */
export const dailyCoins = (floor: number, streak: number) => DAILY.coins + floor + DAILY.streak * Math.min(Math.max(0, streak), DAILY.streakMax);

/** the days running the Daily Boss has been beaten, counting today: one more than before if the last was yesterday */
export function dailyStreak(last: string, streak: number, today: string): number {
  if (last === today) return streak;
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return last === d.toISOString().slice(0, 10) ? streak + 1 : 1;
}

/** the tower's bosses in their order: each stage's two, stage after stage, and round again */
export const TOWER_BOSSES: MonsterId[] = STAGES.flatMap((s) => s.bosses);
const bossAt = (k: number) => TOWER_BOSSES[(((k - 1) % TOWER_BOSSES.length) + TOWER_BOSSES.length) % TOWER_BOSSES.length];
/** a floor's bosses: one, or two on every tenth floor (its own and the next) */
export const towerBosses = (floor: number): MonsterId[] => (floor % 10 === 0 ? [bossAt(floor), bossAt(floor + 1)] : [bossAt(floor)]);
/** the stage a floor is fought on: its boss's */
export const towerStage = (floor: number): StageId => STAGES.find((s) => s.bosses.includes(bossAt(floor)))!.id;
/** a floor's traits: none at first, one from floor 6, two from floor 21, turning from floor to floor */
export function towerTraits(floor: number): TraitId[] {
  if (floor < TOWER.traitFrom) return [];
  const n = TRAITS.length;
  const a = TRAITS[(floor * 3) % n].id;
  if (floor < TOWER.twoTraitsFrom) return [a];
  return [a, TRAITS[(floor * 3 + 1 + (floor % 3 === 0 ? 1 : 0)) % n].id];
}
/** who is on a floor: its bosses first, then their stage's monsters at their side */
export function towerKinds(floor: number): MonsterId[] {
  const pool = stageById(towerStage(floor)).pool;
  const crowd = towerTraits(floor).reduce((k, t) => k * traitById(t).adds, 1);
  const count = Math.min(TOWER.addMax, TOWER.adds + Math.floor((floor - 1) / TOWER.addEvery)) * crowd;
  return [...towerBosses(floor), ...Array.from({ length: count }, (_, k) => pool[(k + floor) % pool.length])];
}
/** a tower boss's health on a floor (each of a pair has less), before its traits */
export function towerHp(floor: number, pair = false): number {
  const f = floor - 1;
  return Math.round(TOWER.hp * (1 + TOWER.grow * f + TOWER.curve * f * f) * (pair ? TOWER.pair : 1));
}
/** the coins a floor pays the first time it is won */
export const towerBonus = (floor: number) => TOWER.bonus + TOWER.bonusGrow * floor;
/** whether a floor brings a chest the first time it is won */
export const towerChest = (floor: number) => floor % TOWER.checkpoint === 0;
/** the floors a climb may start from, with the highest floor won so far: the first, and the one after each fifth passed */
export const towerStarts = (best: number): number[] => Array.from({ length: Math.floor(Math.max(0, best) / TOWER.checkpoint) + 1 }, (_, k) => k * TOWER.checkpoint + 1);
const article = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");
/** a tower boss's name with its traits, as English puts them: "swift, furious frost giant" */
export const towerName = (kind: MonsterId, traits: TraitId[]) => [traits.map((t) => traitById(t).en).join(", "), MONSTERS[kind].en].filter(Boolean).join(" ");
/** its Vietnamese: the name, then the traits */
export const towerNameVi = (kind: MonsterId, traits: TraitId[]) => [MONSTERS[kind].vi, traits.map((t) => traitById(t).vi).join(", ")].filter(Boolean).join(" ");
/** what is said as a floor begins: "Floor 7: a swift frost giant!", with its Vietnamese */
export function towerCall(floor: number): { en: string; vi: string } {
  const traits = towerTraits(floor);
  const names = towerBosses(floor).map((k) => towerName(k, traits));
  return {
    en: `Floor ${floor}: ${names.map((n) => `${article(n)} ${n}`).join(" and ")}!`,
    vi: `Tầng ${floor}: ${towerBosses(floor).map((k) => towerNameVi(k, traits)).join(" và ")}`,
  };
}
/** how a monster is grown in the tower: health, blows and pace against its kind's, by the floor (a boss by its traits too) */
function towerGrowth(b: Pick<Battle, "wave" | "traits">, kind: MonsterId) {
  const f = b.wave - 1;
  if (!MONSTERS[kind].boss) return { hp: 1 + TOWER.addGrow * f, dmg: 1 + TOWER.dmgGrow * f, spd: Math.min(TOWER.spdMax, 1 + TOWER.spdGrow * f) };
  const t = b.traits.map(traitById);
  return {
    hp: t.reduce((k, x) => k * x.hp, 1),
    dmg: (TOWER.dmg0 + TOWER.dmgGrow * f) * t.reduce((k, x) => k * x.dmg, 1),
    spd: Math.min(TOWER.spdMax, 1 + TOWER.spdGrow * f) * t.reduce((k, x) => k * x.spd, 1),
  };
}

/** the waves at which each of a stage's monsters first comes */
const COMES = [1, 2, 3, 4, 6, 7];

/** who comes in a wave: more of them, and new kinds, as the waves go on; a boss on the fifth and the last */
export function waveKinds(n: number, stage: StageId = "wood"): MonsterId[] {
  const st = stageById(stage);
  const pool = st.pool.filter((_, k) => n >= COMES[k]);
  if (n === 5) return [st.bosses[0], ...Array.from({ length: 9 }, (_, k) => pool[k % pool.length])];
  if (n === WAVES) return [st.bosses[1], ...Array.from({ length: 12 }, (_, k) => pool[(k * 3) % pool.length])];
  const count = Math.round(8 + n * 2.4);
  // the newest kind comes most, so it gets learned
  return Array.from({ length: count }, (_, k) => (k % 3 === 0 ? pool[pool.length - 1] : pool[k % pool.length]));
}

/** a place on the edge of the clearing, for a monster to come in from */
function edgePoint(rng: Rng): Vec {
  const side = Math.floor(rng() * 4);
  const u = rng();
  const { x0, y0, x1, y1 } = BOUNDS;
  if (side === 0) return { x: x0 + 6 + u * (x1 - x0 - 12), y: y0 + 4 };
  if (side === 1) return { x: x0 + 6 + u * (x1 - x0 - 12), y: y1 - 4 };
  if (side === 2) return { x: x0 + 4, y: y0 + 6 + u * (y1 - y0 - 12) };
  return { x: x1 - 4, y: y0 + 6 + u * (y1 - y0 - 12) };
}

/** the next wave: its monsters lined up to come in, a little apart */
export function startWave(b: Battle, rng: Rng) {
  b.wave += 1;
  b.phase = "fight";
  b.chestWave = false;
  if (b.tower) {
    b.stage = towerStage(b.wave);
    b.traits = towerTraits(b.wave);
  }
  const kinds = b.tower ? towerKinds(b.wave) : b.endless ? endlessKinds(b.wave, b.stage) : waveKinds(b.wave, b.stage);
  const gap = Math.max(0.3, 1.05 - b.wave * 0.08);
  const elites = b.tower ? 0 : eliteChance(b.wave, b.stage);
  b.queue = kinds.map((kind, k) => {
    const boss = MONSTERS[kind].boss;
    const at = boss ? { x: ARENA.w / 2 + (k === 1 ? 120 : 0), y: BOUNDS.y0 + 30 } : edgePoint(rng);
    return { kind, at: b.t + 1 + (boss ? 0.5 : k * gap), ...at, elite: !boss && rng() < elites };
  });
}

/** how many of a wave come as elites: none at first, then more each wave and on each later stage */
export function eliteChance(wave: number, stage: StageId): number {
  if (wave < 2) return 0;
  return Math.min(0.32, 0.03 * wave + 0.025 * STAGES.findIndex((s) => s.id === stage));
}
/** an elite's health, blows and coins against its kind's */
export const ELITE = { hp: 2.2, dmg: 1.4, coins: 3 };

/** how hard a monster hits: harder each wave, and an elite harder still */
export function power(b: Pick<Battle, "wave" | "stage"> & Partial<Pick<Battle, "tower" | "traits">>, m: Pick<Mob, "kind" | "elite" | "rage">): number {
  const rage = m.rage ? RAGE.dmg : 1;
  if (b.tower) return Math.round(MONSTERS[m.kind].dmg * (MONSTERS[m.kind].boss ? 1 : stageById(b.stage).tough) * towerGrowth({ wave: b.wave, traits: b.traits ?? [] }, m.kind).dmg * rage);
  return Math.round(MONSTERS[m.kind].dmg * stageById(b.stage).tough * (1 + 0.06 * (b.wave - 1)) * (m.elite ? ELITE.dmg : 1) * rage);
}

function makeMob(b: Battle, kind: MonsterId, x: number, y: number, rng: Rng, elite = false): Mob {
  const m = MONSTERS[kind];
  const grown = b.tower ? towerGrowth(b, kind) : null;
  const hp = grown
    ? Math.round((m.boss ? towerHp(b.wave, b.wave % 10 === 0) : m.hp * stageById(b.stage).tough) * grown.hp)
    : Math.round(m.hp * stageById(b.stage).tough * (1 + 0.12 * (b.wave - 1)) * (elite ? ELITE.hp : 1));
  return { ...(grown ? { boost: { dmg: grown.dmg, spd: grown.spd } } : {}), elite, id: b.nextId++, kind, x, y, hp, maxHp: hp, vx: 0, vy: 0, hitAt: -9, touchCd: 0.6, slowUntil: 0, frozenUntil: 0, mode: "walk", modeT: 1 + rng() * 2, aim: { x, y }, seed: rng() * 10, shootCd: 1 + rng() * 1.5, splits: 0, face: 1 };
}

const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
const norm = (v: Vec): Vec => {
  const l = Math.hypot(v.x, v.y);
  return l > 0 ? { x: v.x / l, y: v.y / l } : { x: 0, y: 0 };
};

/** keeps a body inside the clearing and out of the rocks */
function keepOut(p: Vec, r: number, rocks: boolean) {
  p.x = Math.min(BOUNDS.x1 - r, Math.max(BOUNDS.x0 + r, p.x));
  p.y = Math.min(BOUNDS.y1, Math.max(BOUNDS.y0 + r, p.y));
  if (!rocks) return;
  for (const k of ROCKS) {
    const d = Math.hypot(p.x - k.x, p.y - k.y);
    const need = k.r + r;
    if (d < need && d > 0.001) {
      p.x = k.x + ((p.x - k.x) / d) * need;
      p.y = k.y + ((p.y - k.y) / d) * need;
    }
  }
}

export function nearestMob(b: Battle, p: Vec, within = Infinity): Mob | null {
  let best: Mob | null = null;
  let bd = within;
  for (const m of b.mobs) {
    if (faded(b, m)) continue;
    const d = dist(m, p);
    if (d < bd) {
      bd = d;
      best = m;
    }
  }
  return best;
}

/** a ghost is out of reach while it fades (one second in every three) */
export function faded(b: Battle, m: Mob): boolean {
  return MONSTERS[m.kind].act === "fade" && (b.t + m.seed) % 3 > 2;
}

function hurtHero(b: Battle, dmg: number) {
  const h = b.hero;
  if (h.invuln > 0 || b.phase !== "fight") return;
  const n = Math.max(1, Math.round(dmg * h.stats.armor * h.stats.guard));
  h.hp = Math.max(0, h.hp - n);
  h.invuln = 0.45;
  b.events.push({ type: "hurt", dmg: n });
}

function hitMob(b: Battle, m: Mob, dmg: number, rng: Rng, push?: Vec) {
  if (faded(b, m) || m.hp <= 0) return;
  const h = b.hero;
  const crit = rng() < h.stats.crit;
  const n = Math.max(1, Math.round(dmg * h.stats.dmgMul * masteryMul(b.mastery[m.kind]) * (crit ? 2 : 1)));
  m.hp -= n;
  m.hitAt = b.t;
  if (push && !MONSTERS[m.kind].boss) {
    m.vx += push.x;
    m.vy += push.y;
  }
  if (h.stats.lifesteal) h.hp = Math.min(h.maxHp, h.hp + n * h.stats.lifesteal);
  b.events.push({ type: "hit", x: m.x, y: m.y - 8, dmg: n, crit });
}

/** the chance a common monster drops a chest (after the first wave, one a wave) */
export const CHEST_CHANCE = 0.035;

/**
 * a chest opened: its coins, and a weapon of the first tier, most likely one not found before (one already found is
 * still worth having: two of a kind forge into a better one)
 */
function openChest(b: Battle, rng: Rng, at: Vec) {
  const pool = WEAPONS.map((w) => w.id);
  const fresh = pool.filter((id) => !b.owned.includes(id));
  const from = fresh.length && rng() < 0.75 ? fresh : pool;
  const weapon = from[Math.floor(rng() * from.length)];
  if (!b.owned.includes(weapon)) b.owned.push(weapon);
  b.coins += CHEST_COINS;
  b.events.push({ type: "chest", weapon, coins: CHEST_COINS, x: at.x, y: at.y });
}

function spawnDrops(b: Battle, m: Mob, rng: Rng) {
  const def = MONSTERS[m.kind];
  const want = def.coins * b.hero.stats.coinMul * (m.elite ? ELITE.coins : 1);
  const n = Math.floor(want) + (rng() < want % 1 ? 1 : 0);
  const add = (kind: Drop["kind"]) => {
    const a = rng() * Math.PI * 2;
    const v = 20 + rng() * 30;
    b.drops.push({ id: b.nextId++, kind, x: m.x, y: m.y, z: 0, vz: 50 + rng() * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, age: 0 });
  };
  for (let k = 0; k < n; k++) add("coin");
  if (rng() < 0.06) add("heart");
  if (rng() < 0.08) add("mana");
}

/** where a dragon is after flying for a time: out along its way, swaying to its side and back */
export function dragonAt(d: Pick<Dragon, "from" | "dir" | "side">, age: number): Vec {
  const along = DRAGON.speed * age;
  // the sway starts at nothing, so the dragon leaves the farmer's hands; two dragons sway opposite ways
  const sway = Math.sin(age * DRAGON.swayRate) * DRAGON.sway * Math.min(1, age * 4) * d.side;
  return { x: d.from.x + d.dir.x * along - d.dir.y * sway, y: d.from.y + d.dir.y * along + d.dir.x * sway };
}

/** the way to a skill's target: the nearest monster within reach, else the way the farmer faces */
function aimDir(b: Battle, within: number): Vec {
  const h = b.hero;
  const m = nearestMob(b, h, within);
  return m ? norm({ x: m.x - h.x, y: m.y - h.y }) : h.face;
}

/** a skill of the weapon in hand (or the dash), its strength by the weapon's tier */
function cast(b: Battle, id: SkillId, move: Vec, rng: Rng) {
  const h = b.hero;
  const s = skillById(id);
  if (id !== "dash" && !KITS[h.weapon].includes(id)) return;
  if (h.cds[id] > 0 || h.mp < s.mp) return;
  if (s.ult && h.charge < 100) return;
  if (id === "charge" && h.charge2) return;
  const lv = h.skillLv[id] ?? 1;
  const mul = TIER_ART[h.tier - 1] * plusMul(h.plus) * skillPower(lv) * (s.element === "fire" ? h.stats.fireMul : 1);
  // the weapon's tier and the skill's level each grow it a step
  const grow = h.tier - 1 + skillSteps(lv);
  const shot = (kind: Shot["kind"], dir: Vec, speed: number, life: number, r: number, dmg: number, pierce = true): Shot => ({
    id: b.nextId++,
    x: h.x + dir.x * 6,
    y: h.y - 8 + dir.y * 6,
    vx: dir.x * speed,
    vy: dir.y * speed,
    r,
    dmg,
    from: "hero",
    kind,
    life,
    blast: 0,
    style: h.weapon,
    struck: pierce ? [] : undefined,
  });
  // what the skill sends out is marked with its level, so a raised skill is drawn grander
  const sent = { shots: b.shots.length, zones: b.zones.length, dragons: b.dragons.length };
  switch (id) {
    case "dash": {
      const dir = move.x || move.y ? norm(move) : h.face;
      h.dashT = 0.16;
      h.dashDir = dir;
      h.invuln = Math.max(h.invuln, 0.3);
      break;
    }
    // ---- the sword
    case "slashwave": {
      const dir = aimDir(b, 200);
      h.face = dir;
      b.shots.push(shot("wave", dir, ART.wave.speed, ART.wave.life, ART.wave.r + grow * 2, ART.wave.dmg * mul));
      break;
    }
    case "whirlwind": {
      // a whirlwind of blades thrown forward, cutting all it passes again and again
      const dir = aimDir(b, 200);
      h.face = dir;
      const T = ART.tornado;
      b.shots.push({ ...shot("tornado", dir, T.speed, T.life + 0.2 * grow, T.r + T.grow * grow, T.dmg * mul), y: h.y + dir.y * 6, tick: 0 });
      break;
    }
    case "flyswords": {
      // swords of light rising round the farmer, then each off after its own monster
      const F = ART.fly;
      const n = F.n + grow;
      const prey = b.mobs.filter((m) => !faded(b, m)).sort((p, q) => dist(p, h) - dist(q, h));
      for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + (k - (n - 1) / 2) * 0.55;
        const out = { x: Math.cos(a), y: Math.sin(a) };
        b.shots.push({ ...shot("flysword", out, 70, F.life, F.r, F.dmg * mul, false), x: h.x + out.x * 12, y: h.y - 10 + out.y * 8, tick: F.wait + k * 0.03, aim: prey.length ? prey[k % prey.length].id : undefined });
      }
      break;
    }
    case "swordrain": {
      const targets = b.mobs.filter((m) => !faded(b, m)).sort((p, q) => dist(p, h) - dist(q, h)).slice(0, ART.swords.max);
      const at: Vec[] = targets.length ? targets.map((m) => ({ x: m.x, y: m.y })) : Array.from({ length: 5 }, () => ({ x: h.x + (rng() - 0.5) * 120, y: h.y + (rng() - 0.5) * 80 }));
      at.forEach((p, k) => b.zones.push({ id: b.nextId++, kind: "sword", ...p, r: ART.swords.r, from: b.t, at: b.t + ART.swords.wait + k * ART.swords.gap, every: 0, left: 1, dmg: ART.swords.dmg * mul }));
      break;
    }
    // ---- the axe
    case "axethrow": {
      const dir = aimDir(b, 180);
      h.face = dir;
      b.shots.push(shot("axe", dir, ART.axe.speed, ART.axe.out * 2, ART.axe.r + grow, ART.axe.dmg * mul));
      break;
    }
    case "quake": {
      // spikes of rock bursting up one after another along a line towards the monsters
      const P = ART.spikes;
      const dir = aimDir(b, P.aim);
      h.face = dir;
      for (let k = 0; k < P.n + grow; k++) {
        const d = P.from + k * P.step;
        b.zones.push({ id: b.nextId++, kind: "spike", x: h.x + dir.x * d, y: h.y + dir.y * d, r: P.r + grow * 2, from: b.t, at: b.t + P.wait + k * P.gap, every: 0, left: 1, dmg: P.dmg * mul });
      }
      break;
    }
    case "fireaxes": {
      // burning axes thrown in a fan, through everyone, bursting where they end
      const A = ART.fireaxe;
      const dir = aimDir(b, 200);
      h.face = dir;
      const a0 = Math.atan2(dir.y, dir.x);
      for (let k = 0; k < A.n; k++) {
        const a = a0 + A.fan * (k - (A.n - 1) / 2);
        b.shots.push({ ...shot("fireaxe", { x: Math.cos(a), y: Math.sin(a) }, A.speed, A.life, A.r, A.dmg * mul), blast: A.blast + grow * 4 });
      }
      break;
    }
    case "titanchop": {
      const dir = aimDir(b, ART.chop.aim);
      h.face = dir;
      b.zones.push({ id: b.nextId++, kind: "chop", x: h.x, y: h.y, dir, len: ART.chop.len + grow * 20, r: ART.chop.r + grow * 4, from: b.t, at: b.t + ART.chop.wait, every: 0, left: 1, dmg: ART.chop.dmg * mul });
      break;
    }
    // ---- the spear
    case "thrust": {
      const dir = aimDir(b, ART.thrust.len + 24);
      h.face = dir;
      const len = ART.thrust.len + grow * 10;
      for (const m of b.mobs) {
        const dx = m.x - h.x;
        const dy = m.y - h.y;
        const along = dx * dir.x + dy * dir.y;
        const across = Math.abs(-dx * dir.y + dy * dir.x);
        const mr = MONSTERS[m.kind].r;
        if (along < -mr || along > len + mr || across > ART.thrust.r + mr) continue;
        hitMob(b, m, ART.thrust.dmg * mul, rng, { x: dir.x * ART.thrust.push, y: dir.y * ART.thrust.push });
      }
      b.events.push({ type: "strike", kind: "thrust", x: h.x, y: h.y - 6, r: len, ang: Math.atan2(dir.y, dir.x) });
      break;
    }
    case "charge": {
      const dir = aimDir(b, ART.charge.aim);
      h.charge2 = { t: ART.charge.time + 0.04 * grow, dir, struck: [] };
      h.face = dir;
      h.invuln = Math.max(h.invuln, ART.charge.time + 0.15);
      break;
    }
    case "dragon":
    case "dragonfury": {
      // towards the nearest monster (a second dragon weaving the other way); in fury, eight all round
      const dirs: [Vec, number][] =
        id === "dragon"
          ? (h.dragonLv >= 2 ? [1, -1] : [1]).map((side) => [aimDir(b, DRAGON.aim), side])
          : Array.from({ length: ART.fury.dragons }, (_, k) => [{ x: Math.cos((k * Math.PI * 2) / ART.fury.dragons), y: Math.sin((k * Math.PI * 2) / ART.fury.dragons) }, k % 2 ? 1 : -1]);
      for (const [dir, side] of dirs) {
        const from = { x: h.x, y: h.y - 6 };
        b.dragons.push({ id: b.nextId++, ...from, from, dir, age: 0, side, struck: [], trail: [], dmg: DRAGON.dmg * mul });
      }
      break;
    }
    // ---- the bow
    case "multishot": {
      const dir = aimDir(b, 220);
      h.face = dir;
      const a0 = Math.atan2(dir.y, dir.x);
      for (let k = 0; k < ART.multi.n + (grow ? 2 : 0); k++) {
        const n = ART.multi.n + (grow ? 2 : 0);
        const a = a0 + ART.multi.fan * ((k / (n - 1)) * 2 - 1);
        b.shots.push(shot("arrow", { x: Math.cos(a), y: Math.sin(a) }, ART.multi.speed, ART.multi.life, 2, ART.multi.dmg * mul, false));
      }
      break;
    }
    case "arrowrain": {
      const at = aimAt(b, ART.rain.aim, 70);
      b.zones.push({ id: b.nextId++, kind: "rain", ...at, r: ART.rain.r + ART.rain.grow * grow, from: b.t, at: b.t + ART.rain.wait, every: ART.rain.every, left: ART.rain.volleys[Math.min(grow, ART.rain.volleys.length - 1)], dmg: ART.rain.dmg * mul });
      break;
    }
    case "icearrow": {
      const dir = aimDir(b, 240);
      h.face = dir;
      b.shots.push(shot("ice", dir, ART.ice.speed, ART.ice.life, ART.ice.r, (ART.ice.dmg + h.stats.frostDmg - 15) * mul));
      break;
    }
    case "phoenix": {
      const dir = aimDir(b, 260);
      h.face = dir;
      b.shots.push(shot("phoenix", dir, ART.phoenix.speed, ART.phoenix.life, ART.phoenix.r, ART.phoenix.dmg * mul));
      break;
    }
    // ---- the staff
    case "fireball": {
      const target = nearestMob(b, h, 170);
      const dir = target ? norm({ x: target.x - h.x, y: target.y - 4 - (h.y - 8) }) : h.face;
      b.shots.push({ id: b.nextId++, x: h.x + dir.x * 6, y: h.y - 8 + dir.y * 6, vx: dir.x * 175, vy: dir.y * 175, r: 3 + h.stats.fireMul, dmg: ART.fireball.dmg * mul, from: "hero", kind: "fireball", life: 1.3, blast: 22 * Math.sqrt(h.stats.fireMul) });
      break;
    }
    case "frost": {
      // a blizzard over the monsters: ice falling again and again, slowing, freezing at the last
      const Z = ART.blizzard;
      const at = aimAt(b, Z.aim, 80);
      b.zones.push({ id: b.nextId++, kind: "blizzard", ...at, r: Z.r + Z.grow * grow, from: b.t, at: b.t + Z.wait, every: Z.every, left: Z.falls, dmg: (Z.dmg + h.stats.frostDmg * 0.4) * mul });
      break;
    }
    case "meteor": {
      const at = aimAt(b, ART.meteor.aim, 80);
      b.zones.push({ id: b.nextId++, kind: "meteor", ...at, r: ART.meteor.r + ART.meteor.grow * grow, from: b.t, at: b.t + ART.meteor.wait, every: 0, left: 1, dmg: ART.meteor.dmg * mul });
      break;
    }
    case "storm": {
      const targets = [...b.mobs].filter((m) => !faded(b, m)).sort((p, q) => dist(p, h) - dist(q, h)).slice(0, ART.storm.max);
      for (const m of targets) {
        hitMob(b, m, ART.storm.dmg * mul, rng);
        b.events.push({ type: "zap", x: m.x, y: m.y });
      }
      break;
    }
  }
  for (const x of [...b.shots.slice(sent.shots), ...b.zones.slice(sent.zones), ...b.dragons.slice(sent.dragons)]) x.lv = lv;
  h.mp -= s.mp;
  if (s.ult) h.charge = 0;
  h.cds[id] = s.cd * (id === "dash" ? 1 : h.stats.cdMul * (1 - SKILL_UP.cd * ((h.skillLv[id] ?? 1) - 1)));
  b.events.push({ type: "cast", skill: id, x: h.x, y: h.y, lv });
}

/** what the ground is like where someone stands: on a patch of the later stages, that stage's ground (ice, lava, quicksand…), else nothing */
export function groundAt(b: Battle, p: Vec): Exclude<Ground, "grass"> | null {
  const g = stageById(b.stage).ground;
  if (g === "grass") return null;
  return PATCHES.some((q) => ((p.x - q.x) / q.rx) ** 2 + ((p.y - q.y) / q.ry) ** 2 < 1) ? g : null;
}

/** where a skill aims: the nearest monster within reach, or a way ahead of the farmer */
function aimAt(b: Battle, within: number, ahead: number): Vec {
  const h = b.hero;
  const m = nearestMob(b, h, within);
  return m ? { x: m.x, y: m.y } : { x: h.x + h.face.x * ahead, y: h.y + h.face.y * ahead };
}

/** one monster's turn: how each kind moves and attacks */
function think(b: Battle, m: Mob, dt: number, rng: Rng) {
  const h = b.hero;
  const def = MONSTERS[m.kind];
  const to = { x: h.x - m.x, y: h.y - m.y };
  const d = Math.hypot(to.x, to.y);
  const dir = norm(to);
  const slow = m.slowUntil > b.t ? 0.45 : 1;
  // quicker each wave, so running round them gets harder
  const sp = def.speed * slow * (m.boost ? m.boost.spd : (1 + 0.03 * (b.wave - 1)) * (m.elite ? 1.1 : 1)) * (m.rage ? RAGE.spd : 1);
  let mx = 0;
  let my = 0;
  m.modeT -= dt;
  if (m.frozenUntil > b.t) return;
  switch (def.act) {
    case "hop":
    case "king": {
      // hops: a burst of movement, then a rest
      const hop = (b.t * (def.act === "hop" ? 1.1 : 0.8) + m.seed) % 1 < 0.5;
      if (hop) {
        mx = dir.x * sp * 1.9;
        my = dir.y * sp * 1.9;
      }
      if (def.act === "king") {
        // splits at two thirds and one third, and now and then leaps onto where the farmer stood
        const at = m.hp / m.maxHp;
        if ((m.splits === 0 && at < 0.66) || (m.splits === 1 && at < 0.33)) {
          m.splits += 1;
          for (let k = 0; k < 4; k++) b.mobs.push(makeMob(b, def.spawn ?? "slime", m.x + (k - 1.5) * 10, m.y + 6, rng));
        }
        if (m.mode === "walk" && m.modeT <= 0) {
          m.mode = "leap";
          m.modeT = 1.1;
          m.aim = { x: h.x, y: h.y };
          b.marks.push({ x: h.x, y: h.y, r: 34, from: b.t, until: b.t + 1.1, dmg: power(b, m), by: m.id });
        } else if (m.mode === "leap") {
          const k = Math.min(1, dt / Math.max(0.05, m.modeT));
          m.x += (m.aim.x - m.x) * k;
          m.y += (m.aim.y - m.y) * k;
          mx = 0;
          my = 0;
          if (m.modeT <= 0) {
            m.mode = "walk";
            m.modeT = 4 + rng() * 2;
          }
        }
      }
      break;
    }
    case "weave": {
      // flutters in, weaving side to side
      const side = Math.sin(b.t * 5 + m.seed) * 0.9;
      mx = (dir.x - dir.y * side) * sp;
      my = (dir.y + dir.x * side) * sp;
      break;
    }
    case "walk":
    case "fade":
      mx = dir.x * sp;
      my = dir.y * sp;
      break;
    case "throw": {
      // keeps its distance and throws bones
      const k = d > 95 ? 1 : d < 60 ? -0.8 : 0;
      mx = dir.x * sp * k + -dir.y * sp * 0.3 * Math.sin(m.seed + b.t);
      my = dir.y * sp * k + dir.x * sp * 0.3 * Math.sin(m.seed + b.t);
      m.shootCd -= dt;
      if (m.shootCd <= 0 && d < 140) {
        m.shootCd = 3.2 + rng() * 1.2;
        b.shots.push({ id: b.nextId++, x: m.x, y: m.y - 8, vx: dir.x * 92, vy: dir.y * 92, r: 3, dmg: power(b, m), from: "mob", kind: def.shot ?? "bone", life: 2.2, blast: 0 });
      }
      break;
    }
    case "charge": {
      // stalks, crouches (a warning), then charges in a straight line
      if (m.mode === "walk") {
        mx = dir.x * sp;
        my = dir.y * sp;
        if (d < 85 && m.modeT <= 0) {
          m.mode = "wind";
          m.modeT = 0.6;
          m.aim = dir;
        }
      } else if (m.mode === "wind") {
        if (m.modeT <= 0) {
          m.mode = "charge";
          m.modeT = 0.45;
        }
      } else if (m.mode === "charge") {
        mx = m.aim.x * 175 * slow;
        my = m.aim.y * 175 * slow;
        if (m.modeT <= 0) {
          m.mode = "walk";
          m.modeT = 1.6;
        }
      }
      break;
    }
    case "slam": {
      // plods after the farmer; every few seconds raises its fists and slams the ground round it
      if (m.mode === "walk") {
        mx = dir.x * sp;
        my = dir.y * sp;
        if (m.modeT <= 0) {
          m.mode = "slam";
          m.modeT = 1.0;
          b.marks.push({ x: m.x, y: m.y, r: 46, from: b.t, until: b.t + 1.0, dmg: power(b, m), by: m.id });
        }
      } else if (m.modeT <= 0) {
        m.mode = "walk";
        m.modeT = 3.2 + rng();
        for (let k = 0; k < 2; k++) b.mobs.push(makeMob(b, def.spawn ?? "slime", m.x + (k ? 14 : -14), m.y + 8, rng));
      }
      break;
    }
    case "giant": {
      // plods after the farmer; every few seconds lifts a boulder and throws it where the farmer stands (three when hurt)
      if (m.mode === "walk") {
        mx = dir.x * sp;
        my = dir.y * sp;
        if (m.modeT <= 0) {
          m.mode = "wind";
          m.modeT = 0.8;
        }
      } else if (m.mode === "wind") {
        if (m.modeT <= 0) {
          const many = m.hp < m.maxHp / 2 ? 3 : 1;
          for (let k = 0; k < many; k++) {
            const off = k ? { x: (rng() - 0.5) * 100, y: (rng() - 0.5) * 70 } : { x: 0, y: 0 };
            b.marks.push({ x: h.x + off.x, y: h.y + off.y, r: 26, from: b.t, until: b.t + 1.1, dmg: power(b, m), by: m.id });
          }
          m.mode = "slam";
          m.modeT = 0.5;
        }
      } else if (m.modeT <= 0) {
        m.mode = "walk";
        m.modeT = 3 + rng();
        if (def.spawn && rng() < 0.5) b.mobs.push(makeMob(b, def.spawn, m.x + 16, m.y + 8, rng));
      }
      break;
    }
    case "flyer": {
      // circles over the farmer; now and then rains fire round where the farmer is, and every other time calls its bats
      if (m.mode === "walk") {
        const ang = Math.atan2((m.y - h.y) / 0.7, m.x - h.x) + 0.9;
        const to2 = norm({ x: h.x + Math.cos(ang) * 82 - m.x, y: h.y + Math.sin(ang) * 58 - m.y });
        mx = to2.x * sp;
        my = to2.y * sp;
        if (m.modeT <= 0) {
          m.mode = "wind";
          m.modeT = 0.7;
        }
      } else if (m.mode === "wind") {
        if (m.modeT <= 0) {
          const n = m.hp < m.maxHp / 2 ? 6 : 4;
          for (let k = 0; k < n; k++) {
            const off = k ? { x: (rng() - 0.5) * 110, y: (rng() - 0.5) * 70 } : { x: 0, y: 0 };
            b.marks.push({ x: h.x + off.x, y: h.y + off.y, r: 20, from: b.t, until: b.t + 1 + k * 0.12, dmg: power(b, m), by: m.id });
          }
          m.splits += 1;
          if (def.spawn && m.splits % 2 === 0) for (let k = 0; k < 2; k++) b.mobs.push(makeMob(b, def.spawn, m.x + (k ? 12 : -12), m.y, rng));
          m.mode = "slam";
          m.modeT = 0.6;
        }
      } else if (m.modeT <= 0) {
        m.mode = "walk";
        m.modeT = 2.6 + rng();
      }
      break;
    }
  }
  if (Math.abs(mx) > 0.5) m.face = mx > 0 ? 1 : -1;
  m.x += (mx + m.vx) * dt;
  m.y += (my + m.vy) * dt;
  const fade = Math.pow(0.86, dt * 60);
  m.vx *= fade;
  m.vy *= fade;
}

/** Moves the fight on by dt seconds. */
export function step(b: Battle, input: Input, dt: number, rng: Rng) {
  b.events = [];
  if (b.phase !== "fight") return;
  b.t += dt;
  const h = b.hero;

  // ---- monsters come in
  for (let k = b.queue.length - 1; k >= 0; k--) {
    const q = b.queue[k];
    if (q.at > b.t) continue;
    b.queue.splice(k, 1);
    b.mobs.push(makeMob(b, q.kind, q.x, q.y, rng, q.elite));
    if (!b.seen.includes(q.kind)) {
      b.seen.push(q.kind);
      b.events.push({ type: "new", kind: q.kind });
    }
  }

  // ---- the farmer
  for (const k of Object.keys(h.cds) as SkillId[]) h.cds[k] = Math.max(0, h.cds[k] - dt);
  h.atkCd -= dt;
  h.invuln = Math.max(0, h.invuln - dt);
  h.mp = Math.min(h.maxMp, h.mp + h.stats.mpRegen * dt);
  const move = { x: Math.max(-1, Math.min(1, input.move.x)), y: Math.max(-1, Math.min(1, input.move.y)) };
  const ml = Math.hypot(move.x, move.y);
  if (input.cast) cast(b, input.cast, move, rng);
  if (input.drink) drink(b, input.drink);
  if (h.charge2) {
    // the spear's charge: straight on, through everyone in the way (each struck once, thrown aside)
    const c = h.charge2;
    c.t -= dt;
    h.x += c.dir.x * ART.charge.speed * dt;
    h.y += c.dir.y * ART.charge.speed * dt;
    h.moving = true;
    for (const m of b.mobs) {
      if (c.struck.includes(m.id) || dist(m, h) > ART.charge.reach + MONSTERS[m.kind].r) continue;
      c.struck.push(m.id);
      const side = (m.x - h.x) * -c.dir.y + (m.y - h.y) * c.dir.x >= 0 ? 1 : -1;
      hitMob(b, m, ART.charge.dmg * TIER_ART[h.tier - 1] * plusMul(h.plus), rng, { x: -c.dir.y * side * 130 + c.dir.x * 40, y: c.dir.x * side * 130 + c.dir.y * 40 });
    }
    if (c.t <= 0) h.charge2 = null;
  } else if (h.dashT > 0) {
    h.dashT -= dt;
    h.x += h.dashDir.x * 320 * dt;
    h.y += h.dashDir.y * 320 * dt;
    h.moving = true;
  } else {
    // the stick's way at once, or on ice a slide round to it
    const k = Math.min(1, ml);
    const dir = ml > 0.05 ? norm(move) : { x: 0, y: 0 };
    const ground = groundAt(b, h);
    // quicksand and the bog hold the farmer back
    const sp = h.stats.speed * (ground === "sand" ? GROUND.sand : ground === "poison" ? GROUND.bog : 1);
    const want = { x: dir.x * sp * k, y: dir.y * sp * k };
    const ease = ground === "ice" ? 1 - Math.exp(-dt / GROUND.slide) : 1;
    h.vel = { x: h.vel.x + (want.x - h.vel.x) * ease, y: h.vel.y + (want.y - h.vel.y) * ease };
    h.x += h.vel.x * dt;
    h.y += h.vel.y * dt;
    if (ml > 0.05) h.face = dir;
    h.moving = Math.hypot(h.vel.x, h.vel.y) > 4;
    if (h.moving) h.walk += dt;
  }
  keepOut(h, 5, true);
  // lava burns whoever stands in it, the bog poisons, dark fire burns; cursed ground drains mana
  const under = groundAt(b, h);
  if (!h.charge2 && h.dashT <= 0) {
    if (under === "lava") hurtHero(b, GROUND.burn);
    else if (under === "poison") hurtHero(b, GROUND.poison);
    else if (under === "void") hurtHero(b, GROUND.dark);
  }
  if (under === "curse" || under === "void") h.mp = Math.max(0, h.mp - (GROUND.drain + h.stats.mpRegen) * dt);
  // the dragons fly, weaving, through what is in their way
  for (const d of b.dragons) {
    d.age += dt;
    const p = dragonAt(d, d.age);
    d.trail.unshift({ x: d.x, y: d.y });
    if (d.trail.length > DRAGON.trail) d.trail.pop();
    d.x = p.x;
    d.y = p.y;
    for (const m of b.mobs) {
      if (d.struck.includes(m.id) || faded(b, m) || dist(m, d) > DRAGON.reach + MONSTERS[m.kind].r) continue;
      d.struck.push(m.id);
      hitMob(b, m, d.dmg, rng, { x: d.dir.x * DRAGON.push, y: d.dir.y * DRAGON.push });
    }
  }
  b.dragons = b.dragons.filter((d) => d.age < DRAGON.life);
  // the arrows' rain and the meteor come down
  for (let k = b.zones.length - 1; k >= 0; k--) {
    const z = b.zones[k];
    if (z.at > b.t) continue;
    for (const m of b.mobs) {
      const mr = MONSTERS[m.kind].r;
      if (z.kind === "chop") {
        // the giant axe's line
        const d = z.dir!;
        const along = (m.x - z.x) * d.x + (m.y - z.y) * d.y;
        const across = Math.abs(-(m.x - z.x) * d.y + (m.y - z.y) * d.x);
        if (along < -mr || along > z.len! + mr || across > z.r + mr) continue;
        hitMob(b, m, z.dmg, rng, { x: -d.y * (across > 0 ? 1 : -1) * 90, y: d.x * 90 });
        if (MONSTERS[m.kind].boss) m.slowUntil = b.t + ART.chop.stun * 2;
        else m.frozenUntil = b.t + ART.chop.stun;
        continue;
      }
      if (dist(m, z) > z.r + mr) continue;
      hitMob(b, m, z.dmg, rng, z.kind === "meteor" || z.kind === "sword" || z.kind === "spike" ? norm({ x: m.x - z.x, y: m.y - z.y }) : undefined);
      if (z.kind === "meteor") m.slowUntil = b.t + 2;
      if (z.kind === "spike") {
        if (MONSTERS[m.kind].boss) m.slowUntil = b.t + ART.spikes.stun * 1.5;
        else m.frozenUntil = Math.max(m.frozenUntil, b.t + ART.spikes.stun);
      }
      if (z.kind === "blizzard") {
        m.slowUntil = b.t + h.stats.frostDur;
        if (z.left === 1 && !MONSTERS[m.kind].boss) m.frozenUntil = b.t + ART.blizzard.freeze;
      }
    }
    b.events.push({ type: "strike", kind: z.kind, x: z.x, y: z.y, r: z.r, ...(z.dir ? { ang: Math.atan2(z.dir.y, z.dir.x), len: z.len } : {}) });
    z.left -= 1;
    z.at += z.every;
    if (z.left <= 0) b.zones.splice(k, 1);
  }
  // swings at whatever is in reach, by itself
  if (h.atkCd <= 0 && !h.charge2) {
    const target = nearestMob(b, h, h.stats.atkRange + 6);
    const pace = 1;
    if (target) {
      h.atkCd = h.stats.atkEvery * pace;
      const dir = norm({ x: target.x - h.x, y: target.y - h.y });
      if (!h.moving) h.face = dir;
      hitMob(b, target, h.stats.atk, rng, { x: dir.x * 60, y: dir.y * 60 });
      // a little cleave round the one struck
      for (const m of b.mobs) if (m !== target && dist(m, target) < h.stats.cleave) hitMob(b, m, h.stats.atk * 0.5, rng);
      b.events.push({ type: "slash", x: h.x + dir.x * 10, y: h.y - 6 + dir.y * 8, ang: Math.atan2(dir.y, dir.x) });
    } else {
      // nothing in reach of the blade: a shot at the nearest one further off (an arrow, a bolt, a magic dart)
      const st = h.stats;
      const far = nearestMob(b, h, st.shotRange);
      if (far) {
        h.atkCd = st.atkEvery * st.shotPace * pace;
        const dir = norm({ x: far.x - h.x, y: far.y - 6 - (h.y - 8) });
        if (!h.moving) h.face = dir;
        b.shots.push({ id: b.nextId++, x: h.x + dir.x * 6, y: h.y - 8 + dir.y * 6, vx: dir.x * st.shotSpeed, vy: dir.y * st.shotSpeed, r: 2, dmg: st.atk * st.shotShare, from: "hero", kind: "arrow", life: st.shotRange / st.shotSpeed + 0.15, blast: 0, style: h.weapon, struck: st.pierce ? [] : undefined });
        b.events.push({ type: "shoot", x: h.x, y: h.y - 8, ang: Math.atan2(dir.y, dir.x) });
      }
    }
  }

  // ---- monsters
  for (const m of b.mobs) {
    think(b, m, dt, rng);
    const def = MONSTERS[m.kind];
    keepOut(m, Math.min(def.r, 10), !flies(m.kind));
    m.touchCd -= dt;
    if (!faded(b, m) && m.touchCd <= 0 && dist(m, h) < def.r + 5) {
      m.touchCd = 0.8;
      hurtHero(b, power(b, m));
    }
  }
  // a crowd spreads out rather than piling up
  for (let i = 0; i < b.mobs.length; i++)
    for (let j = i + 1; j < b.mobs.length; j++) {
      const p = b.mobs[i];
      const q = b.mobs[j];
      const need = (MONSTERS[p.kind].r + MONSTERS[q.kind].r) * 0.8;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < need && d > 0.001) {
        const push = (need - d) / 2;
        const pb = MONSTERS[p.kind].boss ? 0 : 1;
        const qb = MONSTERS[q.kind].boss ? 0 : 1;
        p.x -= (dx / d) * push * pb;
        p.y -= (dy / d) * push * pb;
        q.x += (dx / d) * push * qb;
        q.y += (dy / d) * push * qb;
      }
    }

  // ---- shots
  for (let k = b.shots.length - 1; k >= 0; k--) {
    const s = b.shots[k];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.life -= dt;
    let gone = s.life <= 0 || s.x < BOUNDS.x0 - 10 || s.x > BOUNDS.x1 + 10 || s.y < BOUNDS.y0 - 20 || s.y > BOUNDS.y1 + 10;
    if (s.from === "hero" && s.kind === "axe") {
      // a thrown axe: out, then back to the farmer's hand, cutting each monster once each way
      if (!s.back && s.life < ART.axe.out) {
        s.back = true;
        s.struck = [];
      }
      if (s.back) {
        const home = norm({ x: h.x - s.x, y: h.y - 8 - s.y });
        s.vx = home.x * ART.axe.speed * 1.15;
        s.vy = home.y * ART.axe.speed * 1.15;
        gone = Math.hypot(h.x - s.x, h.y - 8 - s.y) < 8 || s.life < -1;
      } else gone = false;
      for (const m of b.mobs) {
        if (s.struck!.includes(m.id) || faded(b, m) || Math.hypot(m.x - s.x, m.y - 6 - s.y) >= MONSTERS[m.kind].r + s.r) continue;
        s.struck!.push(m.id);
        hitMob(b, m, s.dmg, rng, norm({ x: s.vx, y: s.vy }));
      }
    } else if (s.from === "hero" && s.kind === "tornado") {
      // the whirlwind: drawing the monsters near it in, cutting all in it every so often
      s.tick! -= dt;
      const T = ART.tornado;
      for (const m of b.mobs) {
        if (faded(b, m) || MONSTERS[m.kind].boss) continue;
        const d = Math.hypot(s.x - m.x, s.y - m.y);
        if (d < s.r * 2 && d > 2) {
          m.x += ((s.x - m.x) / d) * T.pull * dt;
          m.y += ((s.y - m.y) / d) * T.pull * dt;
        }
      }
      if (s.tick! <= 0) {
        s.tick = T.every;
        for (const m of b.mobs) if (!faded(b, m) && Math.hypot(m.x - s.x, m.y - s.y) < MONSTERS[m.kind].r + s.r) hitMob(b, m, s.dmg, rng);
      }
    } else if (s.from === "hero" && s.kind === "flysword") {
      // a flying sword: rising a moment, then turning after its monster (or the nearest, if that one is gone)
      s.tick! -= dt;
      const F = ART.fly;
      if (s.tick! <= 0) {
        let prey = b.mobs.find((m) => m.id === s.aim && !faded(b, m) && m.hp > 0);
        if (!prey) {
          prey = nearestMob(b, s, 260) ?? undefined;
          s.aim = prey?.id;
        }
        const want = prey ? norm({ x: prey.x - s.x, y: prey.y - 6 - s.y }) : norm({ x: s.vx, y: s.vy });
        const cur = norm({ x: s.vx, y: s.vy });
        const k = Math.min(1, F.turn * dt);
        const dir = norm({ x: cur.x + (want.x - cur.x) * k, y: cur.y + (want.y - cur.y) * k });
        s.vx = dir.x * F.speed;
        s.vy = dir.y * F.speed;
      }
      const hit = b.mobs.find((m) => !faded(b, m) && Math.hypot(m.x - s.x, m.y - 6 - s.y) < MONSTERS[m.kind].r + s.r);
      if (hit && s.tick! <= 0) {
        hitMob(b, hit, s.dmg, rng, norm({ x: s.vx, y: s.vy }));
        b.events.push({ type: "strike", kind: "flysword", x: s.x, y: s.y, r: 10 });
        gone = true;
      }
    } else if (s.from === "hero" && s.kind === "fireaxe") {
      // a burning axe: through everyone in its way, bursting where it ends
      for (const m of b.mobs) {
        if (s.struck!.includes(m.id) || faded(b, m) || Math.hypot(m.x - s.x, m.y - 6 - s.y) >= MONSTERS[m.kind].r + s.r) continue;
        s.struck!.push(m.id);
        hitMob(b, m, s.dmg, rng, norm({ x: s.vx, y: s.vy }));
      }
      if (gone) {
        for (const m of b.mobs) if (Math.hypot(m.x - s.x, m.y - 6 - s.y) < s.blast + MONSTERS[m.kind].r) hitMob(b, m, s.dmg, rng, norm({ x: m.x - s.x, y: m.y - s.y }));
        b.events.push({ type: "boom", x: s.x, y: s.y, r: s.blast });
      }
    } else if (s.from === "hero" && (s.kind === "wave" || s.kind === "ice" || s.kind === "phoenix")) {
      // through everyone in the way: the ice arrow freezes, the phoenix burns
      for (const m of b.mobs) {
        if (s.struck!.includes(m.id) || faded(b, m) || Math.hypot(m.x - s.x, m.y - 6 - s.y) >= MONSTERS[m.kind].r + s.r) continue;
        s.struck!.push(m.id);
        hitMob(b, m, s.dmg, rng, { x: Math.sign(s.vx) * 40, y: Math.sign(s.vy) * 40 });
        if (s.kind === "ice") {
          if (MONSTERS[m.kind].boss) m.slowUntil = b.t + h.stats.frostDur;
          else m.frozenUntil = b.t + ART.ice.freeze;
        }
        if (s.kind === "phoenix") m.slowUntil = b.t + 2;
      }
    } else if (s.from === "hero") {
      const hit = b.mobs.find((m) => !faded(b, m) && Math.hypot(m.x - s.x, m.y - 6 - s.y) < MONSTERS[m.kind].r + s.r);
      if (s.kind === "arrow" && s.struck) {
        // a bolt that goes through: each monster in its way once
        for (const m of b.mobs) {
          if (s.struck.includes(m.id) || faded(b, m) || Math.hypot(m.x - s.x, m.y - 6 - s.y) >= MONSTERS[m.kind].r + s.r) continue;
          s.struck.push(m.id);
          hitMob(b, m, s.dmg, rng);
        }
      } else if (s.kind === "arrow") {
        // an arrow strikes the first it meets, and is spent
        if (hit) hitMob(b, hit, s.dmg, rng, { x: Math.sign(s.vx) * 25, y: Math.sign(s.vy) * 25 });
        gone ||= !!hit;
      } else if (hit || gone) {
        for (const m of b.mobs) if (Math.hypot(m.x - s.x, m.y - 6 - s.y) < s.blast + MONSTERS[m.kind].r) hitMob(b, m, s.dmg, rng, norm({ x: m.x - s.x, y: m.y - s.y }));
        b.events.push({ type: "boom", x: s.x, y: s.y, r: s.blast });
        gone = true;
      }
    } else if (Math.hypot(h.x - s.x, h.y - 8 - s.y) < 6 + s.r) {
      hurtHero(b, s.dmg);
      gone = true;
    }
    if (gone) b.shots.splice(k, 1);
  }

  // ---- the warnings on the ground go off
  for (let k = b.marks.length - 1; k >= 0; k--) {
    const mk = b.marks[k];
    if (mk.until > b.t) continue;
    b.marks.splice(k, 1);
    if (!b.mobs.some((m) => m.id === mk.by)) continue;
    b.events.push({ type: "slam", x: mk.x, y: mk.y, r: mk.r });
    if (dist(h, mk) < mk.r) hurtHero(b, mk.dmg);
  }

  // ---- the pet
  if (b.pal) movePal(b, b.pal, dt);

  // ---- a boss hurt past half its health flies into a rage
  for (const m of b.mobs) {
    if (m.rage || m.hp <= 0 || !MONSTERS[m.kind].boss || m.hp >= m.maxHp * RAGE.at) continue;
    m.rage = true;
    b.events.push({ type: "rage", x: m.x, y: m.y, kind: m.kind, line: rageLine(m.kind, b.wave) });
  }

  // ---- the fallen drop their coins
  for (let k = b.mobs.length - 1; k >= 0; k--) {
    const m = b.mobs[k];
    if (m.hp > 0) continue;
    b.mobs.splice(k, 1);
    b.kills += 1;
    b.killsBy[m.kind] = (b.killsBy[m.kind] ?? 0) + 1;
    h.charge = Math.min(100, h.charge + (MONSTERS[m.kind].boss ? 50 : 12));
    spawnDrops(b, m, rng);
    // a chest: always from a boss, now and then (one a wave) from the rest after the first wave
    if (MONSTERS[m.kind].boss || (b.wave >= 2 && !b.chestWave && rng() < CHEST_CHANCE)) {
      if (!MONSTERS[m.kind].boss) b.chestWave = true;
      b.drops.push({ id: b.nextId++, kind: "chest", x: m.x, y: m.y, z: 0, vz: 70, vx: 0, vy: 0, age: 0 });
    }
    b.events.push({ type: "die", x: m.x, y: m.y, kind: m.kind });
  }

  // ---- drops bounce, then fly to the farmer once near
  for (let k = b.drops.length - 1; k >= 0; k--) {
    const p = b.drops[k];
    p.age += dt;
    if (p.z > 0 || p.vz > 0) {
      p.vz -= 260 * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      if (p.z === 0) p.vz = 0;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      keepOut(p, 2, false);
    }
    const d = dist(p, h);
    if (p.kind === "chest") {
      if (p.age > 0.5 && d < 10) {
        openChest(b, rng, p);
        b.drops.splice(k, 1);
      }
      continue;
    }
    // within the farmer's reach, or brought by the pet
    const fetched = !!b.pal && p.kind === "coin" && dist(p, b.pal) < b.pal.fetch;
    if (p.age > 0.35 && (d < h.stats.pickup || fetched)) {
      const dir = norm({ x: h.x - p.x, y: h.y - 4 - p.y });
      const v = 120 + Math.max(0, h.stats.pickup - d) * 6 + (fetched ? 60 : 0);
      p.x += dir.x * v * dt;
      p.y += dir.y * v * dt;
    }
    if (p.age > 0.35 && dist(p, { x: h.x, y: h.y - 4 }) < 6) {
      if (p.kind === "coin") b.coins += 1;
      else if (p.kind === "heart") h.hp = Math.min(h.maxHp, h.hp + 18);
      else h.mp = Math.min(h.maxMp, h.mp + 25);
      b.events.push({ type: "pick", kind: p.kind });
      b.drops.splice(k, 1);
    }
  }

  // ---- the end of a wave, or of the farmer
  if (h.hp <= 0) {
    b.phase = "over";
    b.events.push({ type: "over" });
  } else if (!b.queue.length && !b.mobs.length) {
    // the coins still lying about are swept up, and the chests opened
    b.coins += b.drops.filter((p) => p.kind === "coin").length;
    for (const p of b.drops) if (p.kind === "chest") openChest(b, rng, p);
    b.drops = [];
    b.shots = [];
    b.dragons = [];
    b.marks = [];
    b.zones = [];
    h.charge2 = null;
    b.events.push({ type: "clear", wave: b.wave });
    // the first boss beaten: the dragon skill sends two
    if (b.wave >= DRAGON.upgrade && h.dragonLv < 2 && KITS[h.weapon].includes("dragon")) {
      h.dragonLv = 2;
      b.events.push({ type: "upgrade", skill: "dragon", level: 2 });
    }
    b.phase = (b.wave >= WAVES && !b.endless && !b.tower) || b.daily ? "won" : "rune";
    // the Daily Boss beaten: today's chest, the first time
    if (b.daily && b.dailyChest) openChest(b, rng, h);
    // a floor of the tower: its coins and chest the first time, and a fuller rest before the next
    if (b.tower && !b.daily) {
      const first = b.wave > b.towerBest;
      const bonus = first ? towerBonus(b.wave) : 0;
      const chest = first && towerChest(b.wave);
      b.coins += bonus;
      if (chest) openChest(b, rng, h);
      b.events.push({ type: "floor", floor: b.wave, bonus, chest });
      h.hp = Math.min(h.maxHp, h.hp + h.maxHp * (TOWER.heal - 0.25));
      h.mp = h.maxMp;
    }
    if (b.pal) {
      b.pal.x = h.x - 16;
      b.pal.y = h.y + 6;
    }
    h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.25);
  }
}

/** where the pet waits: a little behind the farmer */
const heel = (h: Hero): Vec => ({ x: h.x - h.face.x * 14 - (h.face.x === 0 ? 12 : 0), y: h.y - h.face.y * 10 + 6 });

/**
 * The pet's moment: at the monster nearest it among those close to the farmer, biting when it is there and its
 * bite is ready (a share of the farmer's blow; the hedgehog's spikes slow too); else back at the farmer's heels.
 * Never hurt; left far behind, it catches up at once.
 */
function movePal(b: Battle, p: Pal, dt: number) {
  const h = b.hero;
  p.cd -= dt;
  const prey = nearestMob(b, p, 110);
  const hunt = prey && dist(prey, h) < 150 ? prey : null;
  const goal = hunt ?? heel(h);
  const reach = hunt ? MONSTERS[hunt.kind].r + 5 : 4;
  const d = dist(p, goal);
  if (d > 220) {
    Object.assign(p, heel(h));
  } else if (d > reach) {
    const dir = norm({ x: goal.x - p.x, y: goal.y - p.y });
    const v = Math.min(d / dt, p.speed * (d > 60 ? 1.7 : 1));
    p.x += dir.x * v * dt;
    p.y += dir.y * v * dt;
    if (Math.abs(dir.x) > 0.15) p.left = dir.x < 0;
    p.moving = true;
    p.walk += dt;
  } else p.moving = false;
  keepOut(p, 3, !p.flies);
  if (hunt && dist(p, hunt) <= reach + 3 && p.cd <= 0 && !faded(b, hunt)) {
    p.cd = p.every;
    const n = Math.max(1, Math.round(h.stats.atk * p.dmg * h.stats.dmgMul));
    hunt.hp -= n;
    hunt.hitAt = b.t;
    if (p.slows) hunt.slowUntil = Math.max(hunt.slowUntil, b.t + 0.8);
    b.events.push({ type: "hit", x: hunt.x, y: hunt.y - 8, dmg: n, crit: false });
    b.events.push({ type: "bite", x: hunt.x, y: hunt.y - 4 });
  }
}

/** A weapon in hand: the plain attack becomes its own, with the runes' haste kept. */
/** a potion drunk, when there is one and it would do something */
export function drink(b: Battle, id: PotionId) {
  const h = b.hero;
  if (b.potions[id] <= 0) return;
  if (id === "hp") {
    if (h.hp >= h.maxHp) return;
    h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * POTIONS.hp.gives));
  } else {
    if (h.mp >= h.maxMp) return;
    h.mp = Math.min(h.maxMp, h.mp + POTIONS.mp.gives);
  }
  b.potions = { ...b.potions, [id]: b.potions[id] - 1 };
  b.events.push({ type: "drink", potion: id, x: h.x, y: h.y });
}

export function equip(b: Battle, id: WeaponId, tier: Tier = 1) {
  const w = weaponById(id);
  const s = b.hero.stats;
  b.hero.weapon = id;
  b.hero.tier = tier;
  b.hero.plus = b.plus[`${id}-${tier}`] ?? 0;
  s.atk = Math.round(w.atk * TIER_ATK[tier - 1] * plusMul(b.hero.plus));
  s.atkEvery = w.every * TIER_EVERY[tier - 1] * s.haste;
  s.atkRange = w.reach;
  s.cleave = w.cleave;
  s.shotRange = w.shot;
  s.shotShare = w.share;
  s.shotPace = w.pace;
  s.shotSpeed = w.speed;
  s.pierce = w.pierces;
  s.guard = w.guard;
}

/** Three runes to choose from, none already taken as often as it can be. */
export function offerRunes(b: Battle, rng: Rng): RuneId[] {
  // fire and frost runes only for a weapon with skills of fire or frost
  const has = (el: "fire" | "frost") => KITS[b.hero.weapon].some((id) => skillById(id).element === el);
  const open = RUNES.filter((r) => (b.hero.runes[r.id] ?? 0) < r.max && (r.id !== "fiery" || has("fire")) && (r.id !== "icy" || has("frost"))).map((r) => r.id);
  const out: RuneId[] = [];
  while (out.length < 3 && open.length) out.push(open.splice(Math.floor(rng() * open.length), 1)[0]);
  return out;
}

/** A rune taken: its power for the rest of the run, and with the meaning picked right, a heal on top. */
export function takeRune(b: Battle, id: RuneId, right: boolean) {
  const h = b.hero;
  const s = h.stats;
  h.runes[id] = (h.runes[id] ?? 0) + 1;
  if (id === "swift") s.speed *= 1.12;
  else if (id === "mighty") s.dmgMul += 0.22;
  else if (id === "sturdy") {
    h.maxHp += 30;
    h.hp += 30;
  } else if (id === "wise") s.cdMul *= 0.82;
  else if (id === "greedy") {
    s.coinMul += 0.5;
    s.pickup += 14;
  } else if (id === "fiery") s.fireMul += 0.4;
  else if (id === "icy") {
    s.frostDur += 1.2;
    s.frostDmg += 12;
  } else if (id === "vampiric") s.lifesteal += 0.04;
  else if (id === "calm") s.mpRegen *= 1.4;
  else if (id === "brave") {
    s.haste *= 0.78;
    s.atkEvery *= 0.78;
  }
  else if (id === "lucky") s.crit += 0.12;
  else if (id === "tough") s.armor *= 0.82;
  if (right) h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.3);
}

/** the four meanings for a rune's question: its own and three others, in the order given by rng */
export function runeChoices(id: RuneId, rng: Rng): string[] {
  const right = RUNES.find((r) => r.id === id)!.vi;
  const others = RUNES.filter((r) => r.id !== id).map((r) => r.vi);
  const pick: string[] = [];
  while (pick.length < 3) pick.push(others.splice(Math.floor(rng() * others.length), 1)[0]);
  const all = [right, ...pick];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}
