import type { Course } from "@/content/types";
import type { BankTopic } from "./bank";
import { bunchOf, type Ahead, type Bunch } from "./bunch";
import { suggestCourseSlug } from "./course-utils";
import { dueMistakes } from "./due";
import type { Piece } from "./listen-again";
import type { Mistake, PracticePack } from "./practice";
import { addDays, exerciseKey, type ProgressState } from "./progress-core";
import type { CourseExercises, ReviewIndex } from "./review-source";
import { listsIn, neverAsked, partsOf, spelledIn, wordBook, type CourseWords, type KeyedWord, type Waiting, type WordBook } from "./word-book";

/*
 * Loads, in the browser, the words and exercises a session brings back from other lessons (written at build time,
 * see review-source.ts). Only the courses the learner has something due in, only once a visit; without a network the
 * copies the service worker kept.
 */

/** A session waits no longer than this for its old words: a lesson then starts without them. */
const WAIT_MS = 4000;

/** A file asked for: when, and whether it came. */
interface Asked<T> {
  file: Promise<T | null>;
  at: number;
  here: boolean;
}
const asked = new Map<string, Asked<unknown>>();

/**
 * A file, kept once loaded; null when it cannot be, and asked for again the next time. So is one still not there
 * after the wait, whoever asked for it: its request may be lost or only slow, and whichever answers first is taken.
 * The second one goes past the browser's cache, which can hold it back until the first has ended.
 */
function load<T>(url: string): Promise<T | null> {
  const before = asked.get(url) as Asked<T> | undefined;
  if (before && (before.here || Date.now() - before.at < WAIT_MS)) return before.file;
  const come = (r: Response): Promise<T> => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))));
  const tries: Promise<T | null>[] = before ? [fetch(url, { cache: "no-store" }).then(come), before.file.then((f) => f ?? Promise.reject(new Error("not come")))] : [fetch(url).then(come)];
  const now: Asked<T> = {
    at: Date.now(),
    here: false,
    file: Promise.any(tries).then(
      (f) => {
        now.here = true;
        return f;
      },
      () => {
        // a later request may have brought it
        if (asked.get(url) === now) asked.delete(url);
        return null;
      },
    ),
  };
  asked.set(url, now);
  return now.file;
}

/** A file, waited for only so long; null when it did not come. */
const within = <T>(url: string): Promise<T | null> => Promise.race([load<T>(url), new Promise<null>((done) => setTimeout(() => done(null), WAIT_MS))]);

const courseOf = (key: string): string => key.slice(0, key.indexOf("/"));
/** The courses some keys belong to, of those with files. */
const coursesOf = (keys: readonly string[], index: ReviewIndex): string[] => [...new Set(keys.map(courseOf))].filter((c) => c in index);

/** One file, once; null when it did not come in time. */
export const loadOne = <T>(url: string): Promise<T | null> => within<T>(url);

/** Several courses' files, those that load, and whether one did not. */
export async function loadAll<T>(courses: readonly string[], url: (course: string) => string): Promise<{ found: Record<string, T>; missing: boolean }> {
  const files = await Promise.all(courses.map(async (c) => [c, await within<T>(url(c))] as const));
  return { found: Object.fromEntries(files.flatMap(([c, f]) => (f ? [[c, f]] : []))), missing: files.some(([, f]) => f === null) };
}

/** The lessons behind the learner and the topics added: their courses may have words never asked. */
const learnedIn = (state: ProgressState): string[] => [
  ...Object.entries(state.lessons).flatMap(([k, l]) => (l.done ? [k] : [])),
  ...Object.entries(state.practiced).flatMap(([k, p]) => (p.covered ? [k] : [])),
  ...state.topics,
];
/** Courses whose words a review of everything asks: those met. */
export const metCourses = (state: ProgressState, index: ReviewIndex): string[] => coursesOf([...Object.keys(state.srs), ...learnedIn(state)], index);
/** Courses with something the learner can hear again: a lesson behind them, or a part of one with something to hear. The latest level first, as `index` goes from A1 up. */
const heardCourses = (state: ProgressState, index: ReviewIndex): string[] => {
  const inParts = Object.entries(state.parts).flatMap(([k, marks]) => (marks.includes("talk") || marks.includes("hear") ? [k] : []));
  const learned = coursesOf([...inParts, ...learnedIn(state)], index);
  return Object.keys(index).filter((c) => index[c].pieces && learned.includes(c)).reverse();
};
/** For who has only words of their own, A1 as well: for the wrong answers beside them, so nothing is missing without it. */
const besideOwn = (state: ProgressState, index: ReviewIndex): string[] =>
  state.custom.length > 0 && metCourses(state, index).length === 0 ? [suggestCourseSlug("A1")].filter((c) => c in index) : [];

/** What a course's file says of its word bank, as the pages have it (see bank.ts). */
const topicsOf = ({ bank = [], topics }: CourseWords): BankTopic[] => bank.map(({ id, title }) => ({ id, title, words: topics[id].map((w) => w.w) }));

/** The outlines with the words that a lesson's texts teach, which only the files know. */
const withExtras = (courses: Course[], words: Record<string, CourseWords>): Course[] =>
  courses.map((c) => {
    const extras = words[c.slug]?.extras;
    return extras ? { ...c, modules: c.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => (extras[l.slug] ? { ...l, extras: extras[l.slug] } : l)) })) } : c;
  });

/** What is asked of the new words to come, their bank aside. */
export type Asking = Omit<Ahead, "courses" | "banks">;
/** The new words to come, for a page that has the courses' outlines only; of a course whose file is not among `words`, none. */
export const bunchFrom = (words: Record<string, CourseWords>, courses: Course[], ask: Asking): Bunch | null =>
  bunchOf({ ...ask, courses: withExtras(courses, words), banks: Object.fromEntries(Object.entries(words).map(([c, w]) => [c, topicsOf(w)])) });

export interface SessionData {
  book: WordBook;
  /** exercises done wrong and due, the longest waiting first */
  mistakes: Mistake[];
  /** mistakes due whose exercise is no longer in its course */
  gone: string[];
  /** words met but never asked, for the progress as it is now or once the session is over */
  waiting: (state: ProgressState) => Waiting;
  /** the new words to come (see bunch.ts), the same way; `courses`: the outlines */
  ahead: (courses: Course[], ask: Asking) => Bunch | null;
  /** where the words of some topics are with their examples: what the next session of new words loads */
  topicFiles: (bunch: Bunch | null) => string[];
  /** something due could not be loaded */
  missing: boolean;
  /** what a review, or a chapter's practice, can end with, by course (see listen-again.ts); without them it ends as it is */
  pieces: Record<string, Piece[]>;
}

/** What comes after a session, from the words it has loaded. */
export function toCome(book: WordBook, words: Record<string, CourseWords>, level: string | null): Pick<SessionData, "waiting" | "ahead" | "topicFiles"> {
  const spelled = Object.fromEntries(Object.entries(words).map(([c, w]) => [c, spelledIn(w)]));
  const keyed = (keys: string[]): KeyedWord[] =>
    keys.flatMap((key) => {
      const word = book.get(key);
      return word ? [{ key, word }] : [];
    });
  return {
    waiting: (now) => {
      const { taught, added } = neverAsked(now, spelled, level);
      return { taught: keyed(taught), added: keyed(added) };
    },
    ahead: (courses, ask) => bunchFrom(words, courses, ask),
    topicFiles: (bunch) => [...new Set((bunch?.words ?? []).flatMap((x) => words[x.course]?.bank?.find((t) => t.id === x.topic)?.file ?? []))],
  };
}

/**
 * What a session is built from: for a lesson (`pack`), the words due by tomorrow (its end names tomorrow's), those
 * never asked, and the mistakes due today; for a review, every course the learner has met. `level`: the course of the
 * level they are on (see neverAsked).
 */
export async function sessionData(index: ReviewIndex, state: ProgressState, today: string, pack?: PracticePack, level: string | null = null): Promise<SessionData> {
  const own = pack ? [{ course: pack.course, lists: listsIn(pack) }] : [];
  const near = wordBook([...own, ...partsOf(state, {})]);
  // every key, two of one spelling too: the one asked later may come first tomorrow
  const soon = Object.entries(state.srs).flatMap(([k, c]) => (c.due <= addDays(today, 1) && near.get(k) === undefined ? [k] : []));
  const elsewhere = pack ? coursesOf([...soon, ...learnedIn(state)], index) : metCourses(state, index);
  const wrong = dueMistakes(state.mistakes, today);
  const [words, beside, exercises, pieces] = await Promise.all([
    loadAll<CourseWords>(elsewhere, (c) => index[c].words),
    loadAll<CourseWords>(pack ? [] : besideOwn(state, index), (c) => index[c].words),
    loadAll<CourseExercises>(coursesOf(wrong, index), (c) => index[c].exercises),
    loadAll<Piece[]>((pack ? (pack.review ? [pack.course] : []) : heardCourses(state, index)).filter((c) => index[c]?.pieces), (c) => index[c].pieces!),
  ]);
  const bank = new Map(
    Object.entries(exercises.found).flatMap(([course, lessons]) =>
      Object.values(lessons).flatMap(({ title, items, sounds, gb }) =>
        items.map((exercise): [string, Mistake] => {
          const key = exerciseKey(course, exercise.id);
          const sound = sounds?.[exercise.id];
          return [key, { key, exercise, from: title, ...(gb ? { gb } : {}), ...(sound ? { sound } : {}) }];
        }),
      ),
    ),
  );
  const book = wordBook([...own, ...partsOf(state, { ...words.found, ...beside.found })]);
  return {
    book,
    ...toCome(book, words.found, level),
    mistakes: wrong.flatMap((k) => bank.get(k) ?? []),
    // a file that did not load does not say so
    gone: wrong.filter((k) => !bank.has(k) && (courseOf(k) in exercises.found || !(courseOf(k) in index))),
    missing: words.missing || exercises.missing,
    pieces: pieces.found,
  };
}

/**
 * Fetches ahead the files the next review needs, so that it opens at once, and those of the new words to come: the words
 * of the `level` under way, and their `topics`' files. Then, or after the wait, says which they are.
 */
export async function warmReview(index: ReviewIndex, state: ProgressState, today: string, level: string | null = null, topics: readonly string[] = []): Promise<string[]> {
  const files = [
    ...new Set([...metCourses(state, index), ...besideOwn(state, index), ...(level && level in index ? [level] : [])].map((c) => index[c].words)),
    ...topics,
    ...coursesOf(dueMistakes(state.mistakes, addDays(today, 1)), index).map((c) => index[c].exercises),
    ...heardCourses(state, index).map((c) => index[c].pieces!),
  ];
  await Promise.all(files.map((f) => within(f)));
  return files;
}
