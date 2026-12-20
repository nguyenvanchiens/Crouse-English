/**
 * What the learner practised in English on the farm, day by day: right answers and tries in four skills, the
 * words met, and the milestones it reaches. Only counts and words, never a penalty: a wrong answer is a try,
 * nothing more. Pure functions over a FarmState, so they can be tested.
 */
import type { FarmState } from "./farm";

export type Skill = "words" | "listen" | "speak" | "work";

export const SKILLS: { id: Skill; en: string; vi: string; emoji: string }[] = [
  { id: "words", en: "Words", vi: "Từ vựng", emoji: "📚" },
  { id: "listen", en: "Listening", vi: "Nghe", emoji: "🎧" },
  { id: "speak", en: "Speaking", vi: "Nói", emoji: "🎤" },
  { id: "work", en: "Work talk", vi: "Giao tiếp", emoji: "💼" },
];

/** per skill: [right answers, tries] */
export type Tally = Record<Skill, [number, number]>;
export interface DayLog {
  tally: Tally;
  /** the words met that day, lower-case, at most DAY_WORDS */
  words: string[];
}
export interface PracticeLog {
  /** the last KEEP_DAYS days with practice, by day key */
  days: Record<string, DayLog>;
  /** every answer so far */
  total: Tally;
  /** every word met so far, lower-case, at most ALL_WORDS */
  words: string[];
  /** days with at least one right answer */
  active: number;
  /** the milestones already claimed */
  got: string[];
}

const KEEP_DAYS = 30;
const DAY_WORDS = 200;
const ALL_WORDS = 3000;

const emptyTally = (): Tally => ({ words: [0, 0], listen: [0, 0], speak: [0, 0], work: [0, 0] });
export const emptyLog = (): PracticeLog => ({ days: {}, total: emptyTally(), words: [], active: 0, got: [] });

const rights = (t: Tally) => SKILLS.reduce((n, s) => n + t[s.id][0], 0);
const tries = (t: Tally) => SKILLS.reduce((n, s) => n + t[s.id][1], 0);
const add = (t: Tally, skill: Skill, right: boolean): Tally => ({ ...t, [skill]: [t[skill][0] + (right ? 1 : 0), t[skill][1] + 1] });
const withWord = (list: string[], word: string | undefined, max: number) => {
  const w = word?.trim().toLowerCase();
  return !w || list.includes(w) || list.length >= max ? list : [...list, w];
};

/** An answer given in English on the farm: counted for the day and for good, with the word it was about. */
export function practiced(f: FarmState, skill: Skill, right: boolean, day: string, word?: string): FarmState {
  const log = f.log;
  const was = log.days[day] ?? { tally: emptyTally(), words: [] };
  const firstRight = right && rights(was.tally) === 0;
  const today: DayLog = { tally: add(was.tally, skill, right), words: withWord(was.words, word, DAY_WORDS) };
  const kept = Object.keys(log.days)
    .filter((d) => d !== day)
    .sort()
    .slice(-(KEEP_DAYS - 1));
  const days = Object.fromEntries([...kept.map((d) => [d, log.days[d]] as const), [day, today] as const]);
  return {
    ...f,
    log: { ...log, days, total: add(log.total, skill, right), words: withWord(log.words, word, ALL_WORDS), active: log.active + (firstRight ? 1 : 0) },
  };
}

export interface DayStats {
  right: number;
  tries: number;
  /** right answers out of every try, in percent; null with no try */
  pct: number | null;
  words: number;
  tally: Tally;
}

export function dayStats(f: FarmState, day: string): DayStats {
  const d = f.log.days[day];
  const tally = d?.tally ?? emptyTally();
  const r = rights(tally);
  const t = tries(tally);
  return { right: r, tries: t, pct: t ? Math.round((r / t) * 100) : null, words: d?.words.length ?? 0, tally };
}

/** right answers on each of the days given */
export const rightsOn = (f: FarmState, days: string[]) => days.map((d) => (f.log.days[d] ? rights(f.log.days[d].tally) : 0));

/* ---- milestones: each reached once and claimed once, for coins or a streak freeze */

export interface Milestone {
  id: string;
  en: string;
  vi: string;
  emoji: string;
  goal: number;
  /** coins, or a streak freeze (coins instead when the learner holds the most freezes) */
  reward: { coins: number; freeze?: boolean };
  value: (log: PracticeLog, f: FarmState) => number;
}

export const MILESTONES: Milestone[] = [
  { id: "first", en: "First steps", vi: "10 câu đúng", emoji: "🌱", goal: 10, reward: { coins: 20 }, value: (l) => rights(l.total) },
  { id: "words", en: "Word collector", vi: "Gặp 50 từ", emoji: "📚", goal: 50, reward: { coins: 40 }, value: (l) => l.words.length },
  { id: "ear", en: "Good ear", vi: "Nghe đúng 50 lần", emoji: "🎧", goal: 50, reward: { coins: 50 }, value: (l) => l.total.listen[0] },
  { id: "voice", en: "Brave voice", vi: "Nói 20 câu", emoji: "🎤", goal: 20, reward: { coins: 60 }, value: (l) => l.total.speak[0] },
  { id: "work", en: "Office pro", vi: "30 câu giao tiếp", emoji: "💼", goal: 30, reward: { coins: 50 }, value: (l) => l.total.work[0] },
  { id: "busy", en: "Busy day", vi: "30 câu đúng một ngày", emoji: "☀️", goal: 30, reward: { coins: 40 }, value: (l) => Math.max(0, ...Object.values(l.days).map((d) => rights(d.tally))) },
  { id: "week", en: "Seven days", vi: "7 ngày có học", emoji: "🧊", goal: 7, reward: { coins: 50, freeze: true }, value: (l) => l.active },
  { id: "weeds", en: "Green thumb", vi: "Nhổ 20 cỏ từ vựng", emoji: "🌿", goal: 20, reward: { coins: 40 }, value: (_, f) => f.weeds?.pulled ?? 0 },
  { id: "century", en: "Three hundred", vi: "300 câu đúng", emoji: "🏆", goal: 300, reward: { coins: 150 }, value: (l) => rights(l.total) },
];

export const milestoneById = (id: string) => MILESTONES.find((m) => m.id === id);

export function milestones(f: FarmState) {
  return MILESTONES.map((m) => {
    const value = Math.min(m.goal, m.value(f.log, f));
    return { m, value, done: value >= m.goal, got: f.log.got.includes(m.id) };
  });
}

export const milestonesReady = (f: FarmState) => milestones(f).filter((x) => x.done && !x.got).length;

/** Takes a milestone reached and not yet claimed; the caller pays its reward. Null otherwise. */
export function claimMilestone(f: FarmState, id: string): { farm: FarmState; m: Milestone } | null {
  const x = milestones(f).find((y) => y.m.id === id);
  if (!x || !x.done || x.got) return null;
  return { farm: { ...f, log: { ...f.log, got: [...f.log.got, id] } }, m: x.m };
}

/* ---- reading a save */

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

function parseTally(v: unknown): Tally {
  const t = emptyTally();
  if (!isRecord(v)) return t;
  for (const s of SKILLS) {
    const x = v[s.id];
    if (Array.isArray(x)) {
      const r = count(x[0]);
      t[s.id] = [r, Math.max(r, count(x[1]))];
    }
  }
  return t;
}

const parseWords = (v: unknown, max: number) =>
  Array.isArray(v) ? [...new Set(v.filter((w): w is string => typeof w === "string" && !!w.trim()).map((w) => w.trim().toLowerCase()))].slice(0, max) : [];

export function parseLog(v: unknown): PracticeLog {
  if (!isRecord(v)) return emptyLog();
  const days = isRecord(v.days)
    ? Object.fromEntries(
        Object.entries(v.days)
          .filter(([d, x]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && isRecord(x))
          .sort(([a], [b]) => (a < b ? -1 : 1))
          .slice(-KEEP_DAYS)
          .map(([d, x]) => [d, { tally: parseTally((x as Record<string, unknown>).tally), words: parseWords((x as Record<string, unknown>).words, DAY_WORDS) }]),
      )
    : {};
  return {
    days,
    total: parseTally(v.total),
    words: parseWords(v.words, ALL_WORDS),
    active: count(v.active),
    got: Array.isArray(v.got) ? [...new Set(v.got.filter((x): x is string => typeof x === "string" && !!milestoneById(x)))] : [],
  };
}
