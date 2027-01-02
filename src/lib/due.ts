import type { LessonPart } from "@/content/types";
import { dayNumber, SRS_INTERVALS, type SrsCard } from "./progress-core";

/*
 * The one list of what is asked again, and how much of it a session takes: every word and every exercise done wrong
 * whose day has come, from every course; then the words met but never asked, a few at a time. The practice sessions
 * ask from its top and "Mai có gì?" reads tomorrow's from the same functions, so what is promised is what is asked.
 */

/** How much waits to be asked. */
export interface Load {
  /** words whose day has come */
  words: number;
  /** exercises done wrong whose day has come */
  mistakes: number;
  /** words taught in lessons done in full and never asked (see neverAsked) */
  taught: number;
  /** words the learner added, their own or a topic's, never asked */
  added: number;
}

/** Words and mistakes one review asks, at most (a mistake takes the place of a word). */
export const REVIEW_WORDS = 30;
export const REVIEW_MISTAKES = 4;
/** This many waiting at once and a review comes before a new lesson: about three quarters of what one asks. */
export const REVIEW_AT = 22;
/** This many are a heap: the words due change their order, and right after a review another one may come. */
export const HEAP = 32;
/** It does once so many of them are so many days late: a word a day late is hardly forgotten, and the lessons ask old words too. */
export const LATE_DAYS = 2;
export const LATE_AT = 8;
/** Or once so many are waiting, late or not: who takes on more than they can go over would only see it weeks later. */
export const PILE = 46;
/** Reviews in a row, at most: then a lesson, however much is waiting. */
export const REVIEWS_IN_A_ROW = 4;

/** A key's own number, the same every day: orders cards of one day and box without following a lesson's list. */
function hash(key: string): number {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** How a word is written, from its vocabKey(). */
export const spellingOf = (key: string): string => key.slice(key.indexOf("/") + 1);

/** Days a card in a box waits to be asked again. */
const waitOf = (box: number): number => SRS_INTERVALS[Math.min(Math.max(box, 1), SRS_INTERVALS.length) - 1];

/**
 * The words due on a day, in the order they are asked: the weakest first (the lowest box), then the longest
 * overdue. In a heap, those least late for the wait they had come first: they are the likeliest to be still known,
 * and one that is leaves the heap for longer each time, while those long forgotten would take every place and be
 * back the next day. Of two written the same (in two courses, or a word of the learner's own) only the first is
 * here: the other waits, or one would give the other away. `known`: whether a key still leads to a word.
 */
export function dueWords(srs: Record<string, SrsCard>, day: string, known: (key: string) => boolean = () => true): string[] {
  const now = dayNumber(day);
  const due = Object.entries(srs)
    .filter(([k, c]) => c.due <= day && known(k))
    .map(([key, c]) => ({ key, box: c.box, due: c.due, late: (now - dayNumber(c.due)) / waitOf(c.box), at: hash(key) }));
  const heap = due.length >= HEAP;
  due.sort((a, b) => (heap ? a.late - b.late : 0) || a.box - b.box || a.due.localeCompare(b.due) || a.at - b.at || a.key.localeCompare(b.key));
  const written = new Set<string>();
  return due.flatMap(({ key }) => {
    const w = spellingOf(key);
    if (written.has(w)) return [];
    written.add(w);
    return [key];
  });
}

/**
 * A lesson's new words in the order it teaches them, of those never asked (`unmet`). One that a full lesson has taught
 * waits among the old words (`old`) and is not new. One written like an old word goes last: the two are never asked
 * in one session, and the old one may have been named the day before.
 */
export function newWords<T extends { key: string }>(unmet: readonly T[], old: readonly { key: string }[]): T[] {
  const keys = new Set(old.map((x) => x.key));
  const written = new Set(old.map((x) => spellingOf(x.key)));
  const fresh = unmet.filter((x) => !keys.has(x.key));
  const twin = (x: T) => written.has(spellingOf(x.key));
  return [...fresh.filter((x) => !twin(x)), ...fresh.filter(twin)];
}

/** Those not written like one of `words`. */
export function apartFrom<T extends { key: string }>(xs: readonly T[], words: readonly { key: string }[]): T[] {
  const written = new Set(words.map((x) => spellingOf(x.key)));
  return xs.filter((x) => !written.has(spellingOf(x.key)));
}

/** Old words the end screen names for the day after, at most (see tomorrow.ts). */
export const NAMED = 4;
/**
 * The old words a lesson's session asks in any case, so those that may be named the day before: the front of its
 * queue, words due and then words of full lessons never asked. One written like a word it may teach waits.
 */
export const sureOf = <T extends { key: string }>(due: readonly T[], taught: readonly T[], mayTeach: readonly { key: string }[] = []): T[] =>
  [...apartFrom(due, mayTeach), ...apartFrom(taught, mayTeach).slice(0, TAUGHT_AT_ONCE)].slice(0, NAMED);

/** The exercises done wrong that are due on a day: those not yet put right first, then the longest overdue. */
export function dueMistakes(mistakes: Record<string, SrsCard>, day: string): string[] {
  return Object.entries(mistakes)
    .filter(([, c]) => c.due <= day)
    .sort(([a, x], [b, y]) => x.box - y.box || x.due.localeCompare(y.due) || a.localeCompare(b))
    .map(([k]) => k);
}

/**
 * How much counts towards a review: the words due, those taught in full lessons and never asked, and no more
 * mistakes than it asks. Words the learner added wait for a free place: they were never learned, so none is being
 * forgotten.
 */
export const waitingFor = ({ words, mistakes, taught }: Load): number => words + Math.min(mistakes, REVIEW_MISTAKES) + taught;

/** Whether a review has anything of its own to ask, beyond words whose day has not come. */
export const asksAnything = ({ words, mistakes, taught, added }: Load): boolean => words + mistakes + taught + added > 0;

/**
 * Of the words due on a day and the exercises done wrong, how many have waited LATE_DAYS or more; and with them all those
 * `taught` in full lessons and never asked: they have no day of their own, and nothing but a review ever asks them.
 */
export function lateOf({ srs, mistakes }: { srs: Record<string, SrsCard>; mistakes: Record<string, SrsCard> }, words: readonly string[], taught: number, day: string): number {
  return taught + [...words.map((k) => srs[k]), ...dueMistakes(mistakes, day).map((k) => mistakes[k])].filter((c) => dayNumber(day) - dayNumber(c.due) >= LATE_DAYS).length;
}

/**
 * Whether a review comes before the next lesson: `waiting` as counted by waitingFor, after `run` reviews in a row,
 * `late` as counted by lateOf. Right after one it is the lesson's turn, unless what is due is falling behind or piling up.
 */
export const needsReview = (waiting: number, run: number, late: number): boolean => (run === 0 ? waiting >= REVIEW_AT : run < REVIEWS_IN_A_ROW && (waiting >= PILE || (waiting >= HEAP && late >= LATE_AT)));

/** The words whose day has not come, the soonest first, without those written like one that is due. */
export function comingWords(srs: Record<string, SrsCard>, day: string, known: (key: string) => boolean = () => true): string[] {
  const written = new Set(dueWords(srs, day, known).map(spellingOf));
  return Object.entries(srs)
    .filter(([k, c]) => c.due > day && known(k))
    .sort(([a, x], [b, y]) => x.due.localeCompare(y.due) || x.box - y.box || hash(a) - hash(b) || a.localeCompare(b))
    .flatMap(([k]) => {
      const w = spellingOf(k);
      if (written.has(w)) return [];
      written.add(w);
      return [k];
    });
}

/**
 * Words taught in full lessons that one session asks for the first time, at most: about one lesson's. More come at
 * once than a session can take, so they wait their turn and none is ever overdue.
 */
export const TAUGHT_AT_ONCE = 8;
/** New words in one session, at most: about what short memory holds. */
export const NEW_PER_SESSION = 4;
/** In a review a word never met takes two places: it is taught, then asked, and matched on a board. */
export const NEW_PLACES = 2;

/** What the next review asks of each kind, and how many words it leaves waiting, those the learner added aside. */
export interface ReviewPlan extends Load {
  left: number;
}

/**
 * Of so much waiting, what the next review asks: what is due first, the others in the places left. One word the
 * learner added keeps its places beside those of full lessons: these come faster than a review a day can ask them,
 * so the learner's own would wait for as long as they study that way.
 */
export function reviewPlan({ words, mistakes, taught, added }: Load): ReviewPlan {
  const m = Math.min(mistakes, REVIEW_MISTAKES);
  const w = Math.min(words, REVIEW_WORDS - m);
  const free = REVIEW_WORDS - m - w;
  const kept = added > 0 && free >= NEW_PLACES ? NEW_PLACES : 0;
  const t = Math.min(taught, TAUGHT_AT_ONCE, free - kept);
  const a = Math.min(added, NEW_PER_SESSION, Math.floor((free - t) / NEW_PLACES));
  return { words: w, mistakes: m, taught: t, added: a, left: words - w + taught - t };
}

/**
 * New words a lesson's session teaches: fewer the more old ones are due, so those still fit. In a lesson learned part
 * by part: four of its words first, then three before each of its texts and before its exercises, where old words are
 * asked on boards and take less time; none among the learner's own sentences. With `real` people to hear in a part of
 * their own, as in A1, the conversation and they have four each: a beginner knows hardly a word of what is said.
 */
export function newPlaces(part: LessonPart | null, due: number, real = false): number {
  if (part === null) return due <= 9 ? NEW_PER_SESSION : due <= 11 ? 3 : 2;
  if (part === "words") return due <= 9 ? NEW_PER_SESSION : 3;
  if (part === "own") return 0;
  return real && part !== "read" ? NEW_PER_SESSION : 3;
}
