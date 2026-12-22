/**
 * The Winter Festival's days and gifts: whether a day is in the festival, the gifts of a day (where each lies is
 * worked out on the map, lib/farm-world.ts), the word in each, and what was opened and answered.
 */
import { FESTIVAL, GIFT_WORDS, type GiftWord } from "@/content/festival";
import type { FarmState } from "./farm";

export type GiftGot = "open" | "right" | "wrong";
/** the day's gifts opened (by number, 0 to 2), and how each one's question was answered */
export interface GiftDay {
  day: string;
  got: Record<number, GiftGot>;
}

export const emptyGifts = (): GiftDay => ({ day: "", got: {} });

const pad = (n: number) => String(n).padStart(2, "0");
/** the local date of a moment, as "2026-12-22" */
export const dayOf = (now: number): string => {
  const d = new Date(now);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** whether a day ("2026-12-22") is in the festival */
export function festivalOn(day: string): boolean {
  const [, m, d] = day.split("-").map(Number);
  const [fm, fd] = FESTIVAL.from;
  const [tm, td] = FESTIVAL.to;
  return (m === fm && d >= fd) || (m === tm && d <= td);
}

/** the festival's day number, from 0 on its first day */
export function festivalIndex(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  const startYear = m === FESTIVAL.from[0] ? y : y - 1;
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(startYear, FESTIVAL.from[0] - 1, FESTIVAL.from[1])) / 86_400_000);
}

/** the word in a day's gift: the season's words in order, three a day, round again */
export const giftWord = (day: string, k: number): GiftWord => GIFT_WORDS[(Math.max(0, festivalIndex(day)) * FESTIVAL.gifts + k) % GIFT_WORDS.length];

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 17);

/** the three meanings offered for a word: its own and two others, in the alphabet's order */
export function giftOptions(w: GiftWord): string[] {
  const others = GIFT_WORDS.filter((x) => x.vi !== w.vi);
  const h = hash(w.en);
  const a = others[h % others.length];
  const b = others[(h * 7 + 3) % others.length] === a ? others[(h % others.length + 1) % others.length] : others[(h * 7 + 3) % others.length];
  return [w.vi, a.vi, b.vi].sort((x, y) => x.localeCompare(y, "vi"));
}

/** where a day's gifts lie, among the open spots given: spread over them, the same all day */
export function pickSpots(day: string, open: number[]): number[] {
  if (!open.length) return [];
  const n = Math.min(FESTIVAL.gifts, open.length);
  const start = hash(day) % open.length;
  const gap = Math.max(1, Math.floor(open.length / n));
  return Array.from({ length: n }, (_, k) => open[(start + k * gap) % open.length]);
}

/** the day's gifts as kept (none opened when the day kept is another) */
export const giftsOn = (f: FarmState, day: string): GiftDay => (f.gifts.day === day ? f.gifts : { day, got: {} });

export function openGift(f: FarmState, day: string, k: number): FarmState | null {
  if (!festivalOn(day) || k < 0 || k >= FESTIVAL.gifts) return null;
  const g = giftsOn(f, day);
  if (g.got[k]) return null;
  return { ...f, gifts: { day, got: { ...g.got, [k]: "open" } } };
}

/** a gift's question answered, once: right or not */
export function answerGift(f: FarmState, day: string, k: number, pick: string): { farm: FarmState; right: boolean } | null {
  const g = giftsOn(f, day);
  if (g.got[k] !== "open") return null;
  const right = pick === giftWord(day, k).vi;
  return { farm: { ...f, gifts: { day, got: { ...g.got, [k]: right ? "right" : "wrong" } } }, right };
}

/** how many of the day's gifts are opened */
export const giftsOpened = (f: FarmState, day: string): number => Object.keys(giftsOn(f, day).got).length;

export function parseGifts(v: unknown): GiftDay {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return emptyGifts();
  const r = v as Record<string, unknown>;
  if (typeof r.day !== "string" || typeof r.got !== "object" || r.got === null) return emptyGifts();
  const got: Record<number, GiftGot> = {};
  for (const [k, x] of Object.entries(r.got as Record<string, unknown>)) {
    const n = Number(k);
    if (Number.isInteger(n) && n >= 0 && n < FESTIVAL.gifts && (x === "open" || x === "right" || x === "wrong")) got[n] = x;
  }
  return { day: r.day, got };
}
