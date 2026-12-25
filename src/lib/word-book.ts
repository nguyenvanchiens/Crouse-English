import type { LessonPart } from "@/content/types";
import { spellingOf } from "./due";
import { COURSE_PARTS, taughtThrough } from "./part-marks";
import type { PackWord, PracticePack } from "./practice";
import { CUSTOM_COURSE, customWordKey, lessonKey, marksOf, topicKey, vocabKey, type CustomWord, type ProgressState } from "./progress-core";
import { normalize } from "./scoring";

/*
 * Words by the key of their review card, from every course the learner has met: a session asks for a word due
 * and gets its meaning, its sound and the words around it for the wrong answers.
 */

/** Every word a course teaches, by lesson and by topic of its word bank (built by review-source.ts). */
export interface CourseWords {
  lessons: Record<string, PackWord[]>;
  topics: Record<string, PackWord[]>;
  /** words of its bank that a lesson learned part by part teaches besides its own (Lesson.extras) */
  extras: Record<string, string[]>;
}

/** The same words, as they are written only. */
export interface CourseSpelling {
  lessons: Record<string, readonly string[]>;
  topics: Record<string, readonly string[]>;
  extras: Record<string, readonly string[]>;
}

/** One course's words as the lists they are taught in: a lesson's together, a topic's together. */
export interface BookPart {
  course: string;
  lists: readonly (readonly PackWord[])[];
}

export interface WordBook {
  /** the word a card is about; undefined once no course teaches it */
  get(key: string): PackWord | undefined;
  /** the words around one, the nearest first: its own list, the lists beside it, then the rest of the book */
  near(key: string): PackWord[];
}

/** As many words around one as wrong answers are picked from. */
const NEAR = 24;

/** The lists of a course's words, in the order they are taught. */
export const listsOf = (c: CourseWords): PackWord[][] => [...Object.values(c.lessons), ...Object.values(c.topics)];

/** The lists of a lesson's pack: its own words, those of its texts, those of the lessons before it. */
export const listsIn = ({ words, parts, earlier }: PracticePack): PackWord[][] => [words, ...(parts ? [Object.values(parts.extra).flat()] : []), earlier];

/** The words of a course's bank that its lessons teach besides their own. */
function extraWords(c: CourseWords): PackWord[] {
  const wanted = new Set(Object.values(c.extras).flat().map(normalize));
  return Object.values(c.topics).flatMap((l) => l.filter((w) => wanted.has(normalize(w.w))));
}

/** The learner's own words, and of each course its lessons' and those of the topics they added. */
export const partsOf = (state: ProgressState, words: Record<string, CourseWords>): BookPart[] => [
  { course: CUSTOM_COURSE, lists: [ownWords(state.custom)] },
  ...Object.entries(words).map(([course, c]) => ({
    course,
    lists: [...Object.values(c.lessons), extraWords(c), ...Object.entries(c.topics).flatMap(([id, l]) => (state.topics.includes(topicKey(course, id)) ? [l] : []))],
  })),
];

/** Of a word in two parts, the first one is used: put the lesson being practised, with its examples, first. */
export function wordBook(parts: readonly BookPart[]): WordBook {
  const words = new Map<string, { word: PackWord; part: number; list: number }>();
  parts.forEach(({ course, lists }, part) =>
    lists.forEach((l, list) =>
      l.forEach((word) => {
        const key = vocabKey(course, word.w);
        if (!words.has(key)) words.set(key, { word, part, list });
      }),
    ),
  );
  return {
    get: (key) => words.get(key)?.word,
    near(key) {
      const at = words.get(key);
      if (!at) return [];
      const own = parts[at.part].lists;
      const beside = own.map((l, i) => ({ l, d: Math.abs(i - at.list) })).sort((a, b) => a.d - b.d);
      const rest = parts.filter((_, i) => i !== at.part).flatMap((p) => p.lists);
      const out = new Map<string, PackWord>();
      for (const l of [...beside.map((x) => x.l), ...rest]) {
        for (const w of l) if (normalize(w.w) !== normalize(at.word.w) && !out.has(normalize(w.w))) out.set(normalize(w.w), w);
        if (out.size >= NEAR) break;
      }
      return [...out.values()].slice(0, NEAR);
    },
  };
}

/** The meanings a word is given, apart from what stands in brackets: "to, lớn" is two. */
const senses = (w: PackWord): string[] =>
  w.vi
    .replace(/\([^)]*\)/g, " ")
    .split(/[,;/]/)
    .map(normalize)
    .filter(Boolean);

/** Whether two words share a meaning: then neither is a wrong answer for the other. */
export function sharesMeaning(a: PackWord, b: PackWord): boolean {
  const of = new Set(senses(a));
  return senses(b).some((s) => of.has(s));
}

/** The learner's own words, as a session needs them. */
export const ownWords = (custom: readonly CustomWord[]): PackWord[] =>
  custom.map((c) => ({ w: c.word, ipa: c.ipa, vi: c.meaning, ...(c.example ? { ex: c.example } : {}) }));

/** A word by the key of its card. */
export interface KeyedWord {
  key: string;
  word: PackWord;
}

/** Words met but never asked: they have no card yet. */
export interface Waiting<T = KeyedWord> {
  /** taught in lessons done in full, the latest lesson's first: what was just learned is asked before it fades */
  taught: T[];
  /**
   * to be taught: those added by the learner, their own and their topics' by turns, so neither waits for the other to
   * run out; then those that the lessons behind them have left
   */
  added: T[];
}

export const spelledIn = ({ lessons, topics, extras }: CourseWords): CourseSpelling => {
  const spelled = (lists: Record<string, PackWord[]>) => Object.fromEntries(Object.entries(lists).map(([id, l]) => [id, l.map((w) => w.w)]));
  return { lessons: spelled(lessons), topics: spelled(topics), extras };
};

/** Whether a lesson is behind the learner and nothing that teaches its words will lead back into it; `parts`: those it is learned in, if it is. */
function goneThrough(state: ProgressState, key: string, parts: readonly LessonPart[]): boolean {
  if (state.lessons[key]?.done) return true;
  return state.practiced[key]?.covered === true && (parts.length === 0 || state.before.includes(key) || taughtThrough(marksOf(state, key), parts));
}

const byTurns = <T>(a: readonly T[], b: readonly T[]): T[] =>
  Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [...a.slice(i, i + 1), ...b.slice(i, i + 1)]).flat();

/**
 * The keys of the words met but never asked, one of each spelling: a word asked under another course was asked.
 * `level`: the course of the level the learner is on; only its lessons' words are run after.
 */
export function neverAsked(state: ProgressState, words: Record<string, CourseSpelling>, level: string | null = null): Waiting<string> {
  const written = new Set(Object.keys(state.srs).map(spellingOf));
  const once = (keys: string[]) =>
    keys.filter((k) => {
      const w = spellingOf(k);
      if (written.has(w)) return false;
      written.add(w);
      return true;
    });
  const courses = Object.entries(words);
  const done = courses.flatMap(([c, { lessons }]) =>
    Object.entries(lessons).flatMap(([slug, l]) => {
      const record = state.lessons[lessonKey(c, slug)];
      return record?.done ? [{ at: record.completedAt, keys: l.map((w) => vocabKey(c, w)) }] : [];
    }),
  );
  const topics = courses.flatMap(([c, { topics }]) => Object.entries(topics).flatMap(([id, l]) => (state.topics.includes(topicKey(c, id)) ? l.map((w) => vocabKey(c, w)) : [])));
  const on = level === null ? undefined : words[level];
  const left = Object.entries(on?.lessons ?? {}).flatMap(([slug, own]) => {
    const extras = on!.extras[slug];
    return goneThrough(state, lessonKey(level!, slug), extras === undefined ? [] : (COURSE_PARTS[level!] ?? [])) ? [...own, ...(extras ?? [])].map((w) => vocabKey(level!, w)) : [];
  });
  return {
    taught: once(done.sort((a, b) => b.at.localeCompare(a.at)).flatMap((l) => l.keys)),
    added: once([...byTurns(state.custom.map((c) => customWordKey(c.word)), topics), ...left]),
  };
}
