/**
 * The day's treasure hunt: the bottle on the shore, the map in it (one clue a day, in order), whether its
 * Vietnamese was looked at, and whether the treasure was dug up. Where each clue's place lies is on the map
 * (lib/farm-world.ts).
 */
import { CLUES, TREASURE, clueById, type TreasureClue } from "@/content/treasure";
import type { FarmState } from "./farm";

export interface TreasureDay {
  day: string;
  clue: string;
  /** the map's Vietnamese was looked at */
  vi: boolean;
  found: boolean;
}

const dayNumber = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
};

/** the day's clue: the clues in order, one a day, skipping those whose place cannot be dug today (ok) */
export function clueOf(day: string, ok: (c: TreasureClue) => boolean = () => true): TreasureClue {
  const start = ((dayNumber(day) % CLUES.length) + CLUES.length) % CLUES.length;
  for (let k = 0; k < CLUES.length; k++) {
    const c = CLUES[(start + k) % CLUES.length];
    if (ok(c)) return c;
  }
  return CLUES[start];
}

/** a bottle waits on the shore: none opened today */
export const bottleWaiting = (f: FarmState, day: string): boolean => f.treasure?.day !== day;

/** the hunt is on: today's map read, its treasure not yet found */
export const huntOn = (f: FarmState, day: string): boolean => f.treasure?.day === day && !f.treasure.found;

export function openBottle(f: FarmState, day: string, clue: string): FarmState | null {
  if (!bottleWaiting(f, day) || !clueById(clue)) return null;
  return { ...f, treasure: { day, clue, vi: false, found: false } };
}

/** the map's Vietnamese looked at: the English-only bonus is gone */
export function seeMapVi(f: FarmState): FarmState {
  return f.treasure && !f.treasure.vi && !f.treasure.found ? { ...f, treasure: { ...f.treasure, vi: true } } : f;
}

/** the treasure dug up: coins (more when the map was read in English only) and farm XP */
export function digTreasure(f: FarmState, day: string): { farm: FarmState; coins: number; xp: number; english: boolean } | null {
  if (!huntOn(f, day)) return null;
  const t = f.treasure!;
  const english = !t.vi;
  return {
    farm: { ...f, xp: f.xp + TREASURE.xp, treasure: { ...t, found: true } },
    coins: TREASURE.coins + (english ? TREASURE.english : 0),
    xp: TREASURE.xp,
    english,
  };
}

export function parseTreasure(v: unknown): TreasureDay | null {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
  const r = v as Record<string, unknown>;
  if (typeof r.day !== "string" || typeof r.clue !== "string" || !clueById(r.clue)) return null;
  return { day: r.day, clue: r.clue, vi: r.vi === true, found: r.found === true };
}
