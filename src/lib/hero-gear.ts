/**
 * The hunter's own gear and stat points, kept in the kit: the pieces in the bag, the one worn in each slot, the points
 * put into each attribute. Rolling a piece (its slot, set, rarity and stats), wearing and taking it off, breaking it
 * down into enhance stones, and what all that worn adds up to. Pure but for the random numbers it is handed.
 */
import { ATTRS, ATTR_IDS, BAG_MAX, EXTRA, ITEM_LV_MAX, MAIN, POINTS_PER_LEVEL, RARITY, RARITY_ODDS, SETS, SLOTS, STAT_CAP, STAT_IDS, type AttrId, type Rarity, type Slot, type StatId } from "@/content/hero-gear";
import { MAT_MAX } from "@/content/forge";
import type { Kit } from "./battle-gear";

export type Stats = Partial<Record<StatId, number>>;
export interface Piece {
  id: number;
  slot: Slot;
  /** its set (and so its look and name), by index in SETS */
  set: number;
  rarity: Rarity;
  /** its item level */
  lv: number;
  stats: Stats;
  /** kept from breaking down */
  locked?: boolean;
  /** not looked at yet */
  fresh?: boolean;
}
/** a piece before it is in the bag (and has its number) */
export type Loot = Omit<Piece, "id">;
export interface Hero {
  bag: Piece[];
  /** the piece worn in each slot, by its number */
  worn: Partial<Record<Slot, number>>;
  attrs: Record<AttrId, number>;
  /** the next piece's number */
  seq: number;
}
export const startHero = (): Hero => ({ bag: [], worn: {}, attrs: { str: 0, vit: 0, spi: 0, agi: 0 }, seq: 1 });

/* ---- rolling a piece */

/** the set a piece found at an item level belongs to */
export const setForLevel = (lv: number) => {
  let i = 0;
  SETS.forEach((s, k) => {
    if (lv >= s.from) i = k;
  });
  return i;
};
const round1 = (v: number) => Math.round(v * 10) / 10;
/** a stat's value as kept: health and mana whole, shares to a tenth */
const tidy = (id: StatId, v: number) => (id === "hp" || id === "mp" ? Math.round(v) : round1(v));

export function rollRarity(source: keyof typeof RARITY_ODDS, rng: () => number): Rarity {
  const o = RARITY_ODDS[source];
  const r = rng();
  return r < o.legend ? 3 : r < o.legend + o.epic ? 2 : r < o.legend + o.epic + o.rare ? 1 : 0;
}

/** a piece found at an item level: a random slot, the level's set, a rarity, its slot's stats and as many extra as its rarity */
export function rollPiece(lv: number, source: keyof typeof RARITY_ODDS, rng: () => number, slot?: Slot): Loot {
  const L = Math.max(1, Math.min(ITEM_LV_MAX, Math.round(lv)));
  const s = slot ?? SLOTS[Math.floor(rng() * SLOTS.length) % SLOTS.length];
  const rarity = rollRarity(source, rng);
  const mul = RARITY[rarity].main;
  const stats: Stats = {};
  for (const m of MAIN[s]) stats[m.stat] = tidy(m.stat, (m.base + m.per * L) * mul * (0.9 + rng() * 0.1));
  // the extras: different from the slot's own and from each other
  const pool = STAT_IDS.filter((id) => !MAIN[s].some((m) => m.stat === id));
  for (let k = 0; k < rarity && pool.length; k++) {
    const id = pool.splice(Math.floor(rng() * pool.length) % pool.length, 1)[0];
    const e = EXTRA[id];
    stats[id] = Math.max(id === "hp" || id === "mp" ? 1 : 0.1, tidy(id, (e.base + e.per * L) * (0.6 + rng() * 0.4)));
  }
  return { slot: s, set: setForLevel(L), rarity, lv: L, stats, fresh: true };
}

export const pieceName = (p: Pick<Piece, "slot" | "set">) => SETS[p.set].names[p.slot];

/* ---- the bag */

export const bagFull = (k: Kit) => k.bag.length >= BAG_MAX;
/** a piece put in the bag (when there is room), with its number */
export function addPiece(k: Kit, loot: Loot): Kit {
  if (bagFull(k)) return k;
  return { ...k, bag: [...k.bag, { ...loot, id: k.seq }], seq: k.seq + 1 };
}
export const isWorn = (k: Kit, id: number) => Object.values(k.worn).includes(id);
export const pieceById = (k: Kit, id: number) => k.bag.find((p) => p.id === id);
/** the piece worn in each slot */
export function wornPieces(k: Kit): Partial<Record<Slot, Piece>> {
  const out: Partial<Record<Slot, Piece>> = {};
  for (const s of SLOTS) {
    const id = k.worn[s];
    const p = id === undefined ? undefined : pieceById(k, id);
    if (p) out[s] = p;
  }
  return out;
}
/** a piece in the bag put on (the one in its slot comes off), and looked at */
export function equip(k: Kit, id: number): Kit {
  const p = pieceById(k, id);
  if (!p) return k;
  return { ...k, worn: { ...k.worn, [p.slot]: id }, bag: k.bag.map((q) => (q.id === id && q.fresh ? { ...q, fresh: false } : q)) };
}
export function unequip(k: Kit, slot: Slot): Kit {
  const worn = { ...k.worn };
  delete worn[slot];
  return { ...k, worn };
}
export function toggleLock(k: Kit, id: number): Kit {
  return { ...k, bag: k.bag.map((p) => (p.id === id ? { ...p, locked: !p.locked } : p)) };
}
/** every new piece looked at */
export const seeAll = (k: Kit): Kit => (k.bag.some((p) => p.fresh) ? { ...k, bag: k.bag.map((p) => (p.fresh ? { ...p, fresh: false } : p)) } : k);
export const freshCount = (k: Kit) => k.bag.filter((p) => p.fresh).length;

/** what a piece breaks down into */
export const salvageValue = (p: Pick<Piece, "rarity" | "lv">) => RARITY[p.rarity].salvage + Math.floor(p.lv / 10);
export const canSalvage = (k: Kit, p: Piece) => !p.locked && !isWorn(k, p.id);
/** pieces broken down into enhance stones (not one worn or locked): the kit after, and the stones */
export function salvage(k: Kit, ids: number[]): { kit: Kit; stones: number; n: number } {
  const gone = k.bag.filter((p) => ids.includes(p.id) && canSalvage(k, p));
  if (!gone.length) return { kit: k, stones: 0, n: 0 };
  const stones = gone.reduce((sum, p) => sum + salvageValue(p), 0);
  return {
    kit: { ...k, bag: k.bag.filter((p) => !gone.includes(p)), mats: { ...k.mats, stone: Math.min(MAT_MAX, k.mats.stone + stones) } },
    stones,
    n: gone.length,
  };
}
/** every piece that may go, of a rarity or lower and not better than what is worn in its slot */
export function junk(k: Kit, upTo: Rarity): number[] {
  const worn = wornPieces(k);
  return k.bag.filter((p) => canSalvage(k, p) && p.rarity <= upTo && pieceScore(p) <= (worn[p.slot] ? pieceScore(worn[p.slot]!) : -1)).map((p) => p.id);
}
/** the bag in order: by slot, then the rarest and highest first */
export function sortBag(k: Kit): Kit {
  const bag = [...k.bag].sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot) || b.rarity - a.rarity || pieceScore(b) - pieceScore(a) || a.id - b.id);
  return { ...k, bag };
}

/* ---- what it is worth */

/** how much each stat is worth, for comparing pieces and the hunter's power */
const WORTH: Record<StatId, number> = { hp: 0.5, mp: 0.3, atk: 3, def: 3, crit: 3, haste: 2.5, dodge: 3, skill: 1, regen: 0.4, coins: 0.5, xp: 0.6 };
export const statsScore = (s: Stats) => STAT_IDS.reduce((sum, id) => sum + (s[id] ?? 0) * WORTH[id], 0);
export const pieceScore = (p: Pick<Piece, "stats">) => Math.round(statsScore(p.stats) * 10) / 10;
/** the best piece of each slot put on (a slot with nothing better keeps what it has) */
export function wearBest(k: Kit): Kit {
  const worn = { ...k.worn };
  for (const s of SLOTS) {
    const best = k.bag.filter((p) => p.slot === s).sort((a, b) => pieceScore(b) - pieceScore(a))[0];
    const now = worn[s] === undefined ? undefined : pieceById(k, worn[s]!);
    if (best && (!now || pieceScore(best) > pieceScore(now))) worn[s] = best.id;
  }
  const ids = Object.values(worn);
  return { ...k, worn, bag: k.bag.map((p) => (p.fresh && ids.includes(p.id) ? { ...p, fresh: false } : p)) };
}

/* ---- stat points */

export function points(k: Kit, hunterLv: number): { total: number; spent: number; free: number } {
  const total = Math.max(0, (hunterLv - 1) * POINTS_PER_LEVEL);
  const spent = ATTR_IDS.reduce((sum, id) => sum + k.attrs[id], 0);
  return { total, spent, free: Math.max(0, total - spent) };
}
/** points put into an attribute (as many of `n` as are free), or taken back out (n below 0) */
export function addAttr(k: Kit, id: AttrId, n: number, hunterLv: number): Kit {
  const { free } = points(k, hunterLv);
  const d = n > 0 ? Math.min(n, free) : Math.max(n, -k.attrs[id]);
  return d ? { ...k, attrs: { ...k.attrs, [id]: k.attrs[id] + d } } : k;
}
export const resetAttrs = (k: Kit): Kit => ({ ...k, attrs: { str: 0, vit: 0, spi: 0, agi: 0 } });

/* ---- what it all adds */

/** how many pieces of each set are worn */
export function setCounts(k: Kit): number[] {
  const n = SETS.map(() => 0);
  for (const p of Object.values(wornPieces(k))) if (p) n[p.set]++;
  return n;
}
const add = (to: Stats, s: Partial<Record<StatId, number>>, times = 1) => {
  for (const id of STAT_IDS) if (s[id]) to[id] = (to[id] ?? 0) + s[id]! * times;
};
/** the stats from one source each: the worn pieces, the sets, the attributes */
export function bonusParts(k: Kit, hunterLv: number): { gear: Stats; sets: Stats; attrs: Stats } {
  const gear: Stats = {};
  for (const p of Object.values(wornPieces(k))) if (p) add(gear, p.stats);
  const sets: Stats = {};
  setCounts(k).forEach((n, i) => {
    if (n >= 2) add(sets, SETS[i].two);
    if (n >= 4) add(sets, SETS[i].four);
  });
  // never more points at work than the level gives (a record kept from a higher level, a level lost)
  const { total, spent } = points(k, hunterLv);
  const scale = spent > total ? total / spent : 1;
  const attrs: Stats = {};
  for (const id of ATTR_IDS) add(attrs, ATTRS[id].gives, k.attrs[id] * scale);
  return { gear, sets, attrs };
}
/** everything the hunter's own gear and points add, each stat kept to its cap */
export function heroBonus(k: Kit, hunterLv: number): Stats {
  const { gear, sets, attrs } = bonusParts(k, hunterLv);
  const all: Stats = {};
  add(all, gear);
  add(all, sets);
  add(all, attrs);
  for (const id of STAT_IDS) {
    if (all[id] === undefined) continue;
    const cap = STAT_CAP[id];
    all[id] = tidy(id, cap === undefined ? all[id]! : Math.min(cap, all[id]!));
  }
  return all;
}

/* ---- from storage */

const isSlot = (x: unknown): x is Slot => SLOTS.includes(x as Slot);
const num = (x: unknown, lo: number, hi: number) => (typeof x === "number" && Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : null);
export function parsePiece(v: unknown): Piece | null {
  if (typeof v !== "object" || v === null) return null;
  const o = v as Record<string, unknown>;
  const id = num(o.id, 1, 1e9);
  const set = num(o.set, 0, SETS.length - 1);
  const rarity = num(o.rarity, 0, 3);
  const lv = num(o.lv, 1, ITEM_LV_MAX);
  if (id === null || set === null || rarity === null || lv === null || !isSlot(o.slot)) return null;
  const stats: Stats = {};
  if (typeof o.stats === "object" && o.stats !== null) {
    for (const s of STAT_IDS) {
      const x = num((o.stats as Record<string, unknown>)[s], 0, 9999);
      if (x) stats[s] = tidy(s, x);
    }
  }
  const p: Piece = { id: Math.floor(id), slot: o.slot, set: Math.floor(set), rarity: Math.floor(rarity) as Rarity, lv: Math.floor(lv), stats };
  if (o.locked === true) p.locked = true;
  if (o.fresh === true) p.fresh = true;
  return p;
}
/** the hunter's own part of a kit kept on the device: what makes no sense is dropped */
export function parseHero(o: Record<string, unknown>): Hero {
  const h = startHero();
  const seen = new Set<number>();
  if (Array.isArray(o.bag)) {
    for (const v of o.bag) {
      const p = parsePiece(v);
      if (p && !seen.has(p.id) && h.bag.length < BAG_MAX) {
        seen.add(p.id);
        h.bag.push(p);
      }
    }
  }
  if (typeof o.worn === "object" && o.worn !== null) {
    for (const s of SLOTS) {
      const id = (o.worn as Record<string, unknown>)[s];
      if (typeof id === "number" && h.bag.some((p) => p.id === id && p.slot === s)) h.worn[s] = id;
    }
  }
  if (typeof o.attrs === "object" && o.attrs !== null) {
    for (const id of ATTR_IDS) h.attrs[id] = Math.floor(num((o.attrs as Record<string, unknown>)[id], 0, 999) ?? 0);
  }
  const top = h.bag.reduce((m, p) => Math.max(m, p.id), 0);
  h.seq = Math.max(top + 1, Math.floor(num(o.seq, 1, 1e9) ?? 1));
  return h;
}
