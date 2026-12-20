/**
 * Word weeds: a word the learner got wrong anywhere on the farm comes back later as a weed on the grass, just as
 * it is about to be forgotten. Pulled by remembering its meaning, it comes back once more a few days later, and
 * again after longer each time (a Leitner box), until it is known for good. A weed left standing costs nothing:
 * it only waits. Pure functions over a FarmState.
 */
import type { FarmState } from "./farm";

const H = 3600_000;
const D = 24 * H;

export const WEEDS = {
  /** how long until a word comes back, by its box: first a few hours after the miss, then longer each time */
  wait: [4 * H, D, 3 * D, 7 * D, 16 * D],
  /** the most weeds standing at once */
  show: 6,
  /** the most words waiting to come back, the oldest dropped */
  keep: 400,
  coins: 3,
  xp: 3,
};

export interface WeedCard {
  /** how many times in a row it has been pulled: 0 just after a miss */
  box: number;
  /** when it comes up as a weed */
  due: number;
}
export interface WeedState {
  /** by the word, lower-case */
  cards: Record<string, WeedCard>;
  /** weeds pulled, ever */
  pulled: number;
  /** words known for good: pulled from the last box */
  known: number;
}

export const emptyWeeds = (): WeedState => ({ cards: {}, pulled: 0, known: 0 });
const key = (word: string) => word.trim().toLowerCase();

/** a word got wrong: it starts over, back in a few hours */
export function missWord(f: FarmState, word: string, now: number): FarmState {
  const w = key(word);
  if (!w) return f;
  const cards = { ...f.weeds.cards, [w]: { box: 0, due: now + WEEDS.wait[0] } };
  const all = Object.keys(cards);
  if (all.length > WEEDS.keep) {
    // the words furthest off go first: they were already the best known
    for (const k of all.sort((a, b) => cards[b].due - cards[a].due).slice(0, all.length - WEEDS.keep)) delete cards[k];
  }
  return { ...f, weeds: { ...f.weeds, cards } };
}

/** the weeds standing now: the words due, the longest waiting first */
export function dueWeeds(f: FarmState, now: number): string[] {
  return Object.entries(f.weeds.cards)
    .filter(([, c]) => c.due <= now)
    .sort(([a, x], [b, y]) => x.due - y.due || (a < b ? -1 : 1))
    .slice(0, WEEDS.show)
    .map(([w]) => w);
}

/** when the next weed comes up, or null with none waiting */
export function nextWeedAt(f: FarmState, now: number): number | null {
  const later = Object.values(f.weeds.cards)
    .map((c) => c.due)
    .filter((d) => d > now);
  return later.length ? Math.min(...later) : null;
}

/**
 * A weed answered: remembered, it is pulled and comes back after longer (or never, from the last box); forgotten,
 * it starts over and comes back in a few hours. Nothing else is lost.
 */
export function pullWeed(f: FarmState, word: string, right: boolean, now: number): { farm: FarmState; known: boolean } {
  const w = key(word);
  const card = f.weeds.cards[w];
  if (!card || card.due > now) return { farm: f, known: false };
  const cards = { ...f.weeds.cards };
  if (!right) {
    cards[w] = { box: 0, due: now + WEEDS.wait[0] };
    return { farm: { ...f, weeds: { ...f.weeds, cards } }, known: false };
  }
  const box = card.box + 1;
  const known = box >= WEEDS.wait.length;
  if (known) delete cards[w];
  else cards[w] = { box, due: now + WEEDS.wait[box] };
  return {
    farm: { ...f, xp: f.xp + WEEDS.xp, weeds: { cards, pulled: f.weeds.pulled + 1, known: f.weeds.known + (known ? 1 : 0) } },
    known,
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);

export function parseWeeds(v: unknown): WeedState {
  if (!isRecord(v)) return emptyWeeds();
  const cards: Record<string, WeedCard> = {};
  if (isRecord(v.cards))
    for (const [w, c] of Object.entries(v.cards).slice(0, WEEDS.keep))
      if (key(w) && isRecord(c) && typeof c.due === "number" && Number.isFinite(c.due)) cards[key(w)] = { box: Math.min(WEEDS.wait.length - 1, count(c.box)), due: c.due };
  return { cards, pulled: count(v.pulled), known: count(v.known) };
}
