import type { Course } from "@/content/types";
import type { BankTopic } from "./bank";
import { askedLessons } from "./course-utils";
import { REVIEW_AT, spellingOf } from "./due";
import { currentLevel, isCovered, ladder, type StudyStep } from "./learn-path";
import { partsDone, partsOf, partToDo } from "./parts";
import { topicKey, vocabKey, type ProgressState } from "./progress-core";

/*
 * "8 từ mới": the words of a level's word bank, learned eight at a time on the way through its lessons, so that who
 * only presses the main button meets them all by the end of the level. Which words come next, and when a session of
 * them comes before the next lesson. What such a session is made of: practice-bunch.ts.
 */

/** New words in one session of them. */
export const BUNCH = 8;
/** Words the learner may say they know already, in one session, at most. */
export const KNOWN = 15;

export interface NewWord {
  key: string;
  w: string;
  /** its course and topic */
  course: string;
  topic: string;
}
export interface Bunch {
  /** it comes before the next lesson (and after the review, if one is first) */
  now: boolean;
  /** the words to come, in their order: those of the next session first, then what stands in for the ones known already */
  words: NewWord[];
  /** where the first of them is from */
  course: Course;
  topic: { id: string; title: string };
  /** of that level's words, those met and all of them, without the topics the learner took out */
  met: number;
  total: number;
}

/** The lessons of a course gone through, a lesson under way by its parts done. */
export function wayDone(course: Course, state: ProgressState): number {
  return askedLessons(course, state.before)
    .filter((l) => !l.final)
    .reduce((n, l) => {
      if (isCovered(state, course, l) && partToDo(state, course, l) === null) return n + 1;
      return l.parts ? n + partsDone(state, course, l).size / partsOf(l).length : n;
    }, 0);
}

/** How many of a level's words go with so much of its way (`gone` of `lessons`): none with the first lesson, all with the last. */
export const expectedWords = (size: number, gone: number, lessons: number): number =>
  gone >= lessons ? size : Math.floor((size * Math.max(0, gone - 1)) / Math.max(1, lessons - 1));

/** How many of a course's words by topic were met, without the topics the learner took out. */
export function bankMet(course: Course, topics: readonly BankTopic[], state: ProgressState): { met: number; total: number } {
  const met = new Set(Object.keys(state.srs).map(spellingOf));
  const words = topics.filter((t) => !state.bunch.off.includes(topicKey(course.slug, t.id))).flatMap((t) => t.words);
  return { met: words.filter((w) => met.has(w.toLowerCase())).length, total: words.length };
}

/** When the learner last studied a lesson, in short or in full. */
const lastLesson = ({ practiced, lessons }: ProgressState): string =>
  [...Object.values(practiced).map((p) => p.at), ...Object.values(lessons).map((l) => l.completedAt)].reduce((a, b) => (b > a ? b : a), "");

export interface Ahead {
  courses: Course[];
  state: ProgressState;
  /** the learner's next step, new words and reviews aside */
  study: StudyStep;
  reviewFirst: boolean;
  /** how much waits to be asked (see waitingFor) */
  waiting: number;
  /** the topics of each course's word bank, by its slug, in the order they are learned */
  banks: Readonly<Record<string, readonly BankTopic[]>>;
  /** a topic asked for (topicKey): it comes first */
  wanted?: string | null;
}

/** The new words to come, and whether they come now; null when every one was met. */
export function bunchOf({ courses, state, study, reviewFirst, waiting, banks, wanted = null }: Ahead): Bunch | null {
  const path = ladder(courses);
  const level = path.findIndex((c) => c.slug === currentLevel(courses, state)?.slug);
  if (level < 0) return null;
  const met = new Set(Object.keys(state.srs).map(spellingOf));
  const isMet = (w: string) => met.has(w.toLowerCase());

  const levels = path.map((course) => {
    const all = banks[course.slug] ?? [];
    const topics = all.filter((t) => !state.bunch.off.includes(topicKey(course.slug, t.id)));
    const words = topics.flatMap((t) => t.words);
    const lessons = askedLessons(course, state.before).filter((l) => !l.final);
    const gone = wayDone(course, state);
    const known = words.filter(isMet).length;
    // a lesson still to come teaches some of them itself
    const kept = new Set(lessons.flatMap((l) => (isCovered(state, course, l) ? [] : (l.extras ?? []))).map((w) => w.toLowerCase()));
    return { course, all, topics, total: words.length, met: known, owed: Math.max(0, expectedWords(words.length, gone, lessons.length) - known), over: lessons.length > 0 && gone >= lessons.length, kept };
  });
  type InLevel = (typeof levels)[number];
  const wordsOf = ({ course, kept }: InLevel, t: BankTopic, any = false): NewWord[] =>
    t.words.flatMap((w) => (isMet(w) || (!any && kept.has(w.toLowerCase())) ? [] : [{ key: vocabKey(course.slug, w), w, course: course.slug, topic: t.id }]));
  const every = (which: (l: InLevel, key: string) => boolean, any = false) => levels.flatMap((l) => l.all.filter((t) => which(l, topicKey(l.course.slug, t.id))).flatMap((t) => wordsOf(l, t, any)));

  const stream = [
    ...every((_, key) => key === wanted, true),
    ...every((_, key) => state.topics.includes(key)),
    ...levels.slice(0, level + 1).flatMap((l, i) => {
      const left = l.topics.flatMap((t) => wordsOf(l, t));
      return i === level ? left : left.slice(0, l.owed);
    }),
  ];
  const written = new Set<string>();
  const words = stream.filter(({ key }) => !written.has(spellingOf(key)) && written.add(spellingOf(key))).slice(0, BUNCH + KNOWN);
  if (words.length === 0) return null;

  const from = levels.find((l) => l.course.slug === words[0].course)!;
  const { id, title } = from.all.find((t) => t.id === words[0].topic)!;
  const left = (l: InLevel) => l.topics.some((t) => wordsOf(l, t).length > 0);
  const behind = levels.slice(0, level + 1).some((l) => (l.owed >= BUNCH || (l.over && l.owed > 0)) && left(l));
  // a level just reached opens on its own first lesson, not on what the one before has left
  const turn = study.kind === "done" || (study.kind === "lesson" && !study.levelUp && state.bunch.at <= lastLesson(state));
  return { now: turn && behind && (reviewFirst || waiting < REVIEW_AT), words, course: from.course, topic: { id, title }, met: from.met, total: from.total };
}
