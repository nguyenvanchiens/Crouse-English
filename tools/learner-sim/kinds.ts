import type { Course, Lesson, Level } from "@/content/types";
import { suggestCourseSlug } from "@/lib/course-utils";
import { lessonsOf } from "@/lib/learn-path";
import { MARKS_OF, partsOf } from "@/lib/part-marks";
import { addDays, applyCompleteLesson, COVER_AFTER, emptyState, lessonKey, parseState, savedState, SRS_INTERVALS, vocabKey, type ProgressState } from "@/lib/progress-core";
import type { Learner } from "./learner";

/** The kinds of learners that study, and what the site must have reached with each when that is not the usual. */
export interface Kind extends Learner {
  /** how long they are followed; half a year if not said */
  days?: number;
  /** from this day on, no more than so many words more than a week late; null: never */
  late?: readonly [day: number, most: number] | null;
  /** from that day on, no more than so many mistakes due at once */
  mistakes?: number;
  /** on the last day, no more than so many words of full lessons never asked */
  unasked?: number;
  /** of the topic added, at least so many words asked by day 90 */
  topic?: number;
  /** the test of their level comes while they are followed */
  tested?: true;
  /** when it comes, no more than so many of the level's words were never taught to them; null: any number */
  untaught?: number | null;
  /** nine in ten of the words due are asked no more than so many days after their day */
  waited?: number;
}

/** The day before the first one they are followed. */
const YESTERDAY = "2026-12-31";
const HOUR = "T12:00:00.000Z";

const wordsOf = (course: Course, lessons: readonly Lesson[]): string[] => [
  ...new Set(lessons.flatMap((l) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => vocabKey(course.slug, w.word)) : [])))),
];
/** A1 as it was before lessons had parts: without those added since, and without its test. */
const oldA1 = (courses: Course[]): { a1: Course; lessons: Lesson[] } => {
  const a1 = courses.find((c) => c.slug === suggestCourseSlug("A1"))!;
  return { a1, lessons: lessonsOf(a1).filter((l) => !l.late && !l.final) };
};
/** Progress as the site saved it then: nothing says which parts were done. */
const savedBeforeParts = (state: ProgressState): ProgressState => parseState(JSON.stringify(savedState(state)));
const practised = (n: number, day: string) => ({ n, best: 85, at: day + HOUR, covered: n >= COVER_AFTER });

/** Two months of quick practice on the site before it had one queue: 278 words, from A1 and the courses after it, long overdue. */
const oldPile = (courses: Course[]): ProgressState => {
  const { a1, lessons } = oldA1(courses);
  const words = [...wordsOf(a1, lessons), ...courses.filter((c) => c.goal === "lo-trinh" && c !== a1).flatMap((c) => wordsOf(c, lessonsOf(c)))];
  return savedBeforeParts({
    ...emptyState(),
    srs: Object.fromEntries([...new Set(words)].slice(0, 278).map((k, i) => [k, { box: i % 4, due: addDays("2026-12-20", -(i % 40)) }])),
    practiced: Object.fromEntries(lessons.map((l) => [lessonKey(a1.slug, l.slug), practised(COVER_AFTER, "2026-12-20")])),
  });
};

/** Two chapters of A1 behind them and the lesson after these begun, until yesterday. */
const halfWay = (courses: Course[]): ProgressState => {
  const { a1, lessons } = oldA1(courses);
  const second = lessons.findIndex((l, i) => l.review && lessons.slice(0, i).some((x) => x.review));
  const behind = lessons.slice(0, second + 1);
  const begun = lessons[second + 1];
  return savedBeforeParts({
    ...emptyState(),
    srs: Object.fromEntries([...wordsOf(a1, behind), ...wordsOf(a1, [begun]).slice(0, 4)].map((k, i) => [k, { box: 1 + (i % 4), due: addDays(YESTERDAY, 1 + (i % 14)) }])),
    practiced: Object.fromEntries([
      ...behind.map((l, i) => [lessonKey(a1.slug, l.slug), practised(COVER_AFTER, addDays(YESTERDAY, 2 * (i - behind.length)))]),
      [lessonKey(a1.slug, begun.slug), practised(1, YESTERDAY)],
    ]),
  });
};

/** These levels learned part by part, a session a day, and the test of each passed, the last one yesterday: the older a word, the longer until it is asked again. */
const past =
  (...levels: Level[]) =>
  (courses: Course[]): ProgressState => {
    const behind = levels.map((l) => courses.find((c) => c.slug === suggestCourseSlug(l))!);
    const studied = (c: Course) => lessonsOf(c).filter((l) => !l.final);
    const all = [...new Set(behind.flatMap((c) => [...wordsOf(c, studied(c)), ...studied(c).flatMap((l) => (l.extras ?? []).map((w) => vocabKey(c.slug, w)))]))];
    const cardOf = (i: number) => {
      const age = Math.round(210 * levels.length * (1 - i / all.length));
      let [box, days] = [1, 0];
      while (box < SRS_INTERVALS.length && days + SRS_INTERVALS[box - 1] <= age) days += SRS_INTERVALS[box++ - 1];
      return { box, due: addDays(YESTERDAY, 1 + ((7 * i) % SRS_INTERVALS[box - 1])) };
    };
    const lessons = behind.flatMap((c) => studied(c).map((l) => ({ key: lessonKey(c.slug, l.slug), l })));
    const learned: ProgressState = {
      ...emptyState(),
      srs: Object.fromEntries(all.map((k, i) => [k, cardOf(i)])),
      practiced: Object.fromEntries(lessons.map(({ key }, i) => [key, practised(COVER_AFTER, addDays(YESTERDAY, i - lessons.length))])),
      parts: Object.fromEntries(lessons.filter(({ l }) => l.parts).map(({ key, l }) => [key, partsOf(l).flatMap((p) => [p, ...MARKS_OF[p]])])),
    };
    return behind.reduce(
      (state, c, i) => applyCompleteLesson(state, c.slug, lessonsOf(c).find((l) => l.final)!.slug, 88, new Date(addDays(YESTERDAY, 1 + i - behind.length) + HOUR), "final"),
      learned,
    );
  };

/**
 * The words added to the lessons are taught in their parts. Who goes through a lesson without these meets them later,
 * one or two in a review with places left, and may come to the test before the last: the test asks none of them, and
 * the screen after it says how many are missing.
 */
const NOT_IN_PARTS = { untaught: 100 };

/** Who gets a third of the questions wrong, and forgets fast. */
const SLOW = { right: 0.65, half: 0.9, gain: 1.75 };
const twiceAWeek = (day: number) => day % 7 === 0 || day % 7 === 3;

/** Followed until the test of their level has come. */
export const ONE_A_DAY = "quick, 1 a day";
export const TWO_A_DAY = "quick, 2 a day";
export const A2_ONE_A_DAY = "A2, 1 a day";
export const A2_TWO_A_DAY = "A2, 2 a day";
export const B1_ONE_A_DAY = "B1, 1 a day";
export const B1_TWO_A_DAY = "B1, 2 a day";
export const B2_ONE_A_DAY = "B2, 1 a day";
export const B2_TWO_A_DAY = "B2, 2 a day";
export const C1_ONE_A_DAY = "C1, 1 a day";
export const C1_TWO_A_DAY = "C1, 2 a day";

export const KINDS: Record<string, Kind> = {
  [ONE_A_DAY]: { sessions: 1, days: 400, tested: true },
  [TWO_A_DAY]: { sessions: 2, days: 240, tested: true },
  [A2_ONE_A_DAY]: { level: "A2", sessions: 1, days: 480, start: past("A1"), since: 5, firm: true, tested: true },
  [A2_TWO_A_DAY]: { level: "A2", sessions: 2, days: 280, start: past("A1"), since: 5, firm: true, tested: true },
  [B1_ONE_A_DAY]: { level: "B1", sessions: 1, days: 500, start: past("A1", "A2"), since: 5, firm: true, tested: true },
  [B1_TWO_A_DAY]: { level: "B1", sessions: 2, days: 300, start: past("A1", "A2"), since: 5, firm: true, tested: true },
  // with so many words behind them, four sessions in five are reviews; at C1 some words wait longer than a week for a while
  [B2_ONE_A_DAY]: { level: "B2", sessions: 1, days: 520, start: past("A1", "A2", "B1"), since: 5, firm: true, tested: true },
  [B2_TWO_A_DAY]: { level: "B2", sessions: 2, days: 320, start: past("A1", "A2", "B1"), since: 5, firm: true, tested: true },
  [C1_ONE_A_DAY]: { level: "C1", sessions: 1, days: 520, start: past("A1", "A2", "B1", "B2"), since: 5, firm: true, tested: true, late: [90, 30] },
  [C1_TWO_A_DAY]: { level: "C1", sessions: 2, days: 320, start: past("A1", "A2", "B1", "B2"), since: 5, firm: true, tested: true },
  "quick, the pronunciation course first": { sessions: 1, start: () => ({ ...emptyState(), enrolled: ["phat-am-ipa"] }) },
  "quick, every other day": { sessions: 1, away: (d) => d % 2 === 1, waited: 3 }, // left out of one review, a word waits for two days more
  "quick, 65% right": { sessions: 1, ...SLOW },
  "quick, away for 20 days": { sessions: 1, away: (d) => d >= 40 && d < 60 },
  "quick, 65% right, away for 20 days": { sessions: 1, away: (d) => d >= 40 && d < 60, ...SLOW },
  // these three take on more than they then come to go over
  "quick, 65% right, 5 a day for two weeks, then 1": { sessions: (d) => (d < 14 ? 5 : 1), ...SLOW, late: [180, 25] },
  "quick, goes past every second review": { sessions: 1, skips: true, late: [90, 25] },
  // the test is what comes next, before the words added to the lessons behind them
  "quick, an old pile of 278": { sessions: 1, start: oldPile, late: [180, 60], tested: true, untaught: null },
  "quick, knows a third of the new words": { sessions: 2, days: 240, knows: 0.33, tested: true },
  "quick, a word of their own a week": { sessions: 1, ownEvery: 7 },
  "quick, topic added on day 10": { sessions: 1, topicOn: 10, topic: 20 },
  // what they do with the parts of a lesson: two sessions a day, to see them through to the test
  "parts, never heard to the end": { sessions: 2, days: 240, hears: 0, tested: true },
  "parts, nothing said nor written": { sessions: 2, days: 240, says: 0, writes: 0, tested: true },
  "parts, the last one put aside": { sessions: 2, days: 240, later: 1, tested: true },
  "parts, the rest left once a lesson is behind them": { sessions: 2, days: 240, leaves: 1, tested: true, untaught: 60 },
  "parts, opened out of turn": { sessions: 2, days: 240, wanders: 0.5, tested: true },
  "parts, some done and some not, 65% right": { sessions: 2, hears: 0.6, says: 0.5, writes: 0.6, later: 0.4, leaves: 0.1, ...SLOW, days: 280, tested: true },
  "parts, half-way through A1 when lessons got them": { sessions: 1, start: halfWay, since: 1, tested: true, untaught: 50 },
  // as many mistakes come as a review a day asks again: how many are due goes up and down by chance
  "full, 1 a day, 1 quick a day": { sessions: 1, full: () => true, mistakes: 35, ...NOT_IN_PARTS },
  "full instead of quick, 1 a day": { sessions: 1, inFull: true, ...NOT_IN_PARTS },
  "full, 2 lessons a week, 1 quick a day": { sessions: 1, full: twiceAWeek, ...NOT_IN_PARTS },
  // the lessons in full leave more to go over than a session a day clears: new words by topic wait for the learner to ask
  "full, 2 a week, 1 quick, topic on day 10": { sessions: 1, full: twiceAWeek, topicOn: 10, ...NOT_IN_PARTS },
  "full, 2 a week, 1 quick, 65% right": { sessions: 1, full: twiceAWeek, ...SLOW, ...NOT_IN_PARTS },
  "full, 2 a week, 1 quick, the reviews offered": { sessions: 1, extra: true, full: twiceAWeek, unasked: 30, ...NOT_IN_PARTS },
  "full, 1 a day, 2 quick a day": { sessions: 2, full: () => true, ...NOT_IN_PARTS },
  "hopeless, 1 a day": { sessions: 1, hopeless: true, late: null },
  "hopeless, at the test of A1 again and again": { sessions: 2, hopeless: true, start: oldPile, late: null, tested: true, untaught: null },
};

export const DAYS = 180;
export const daysOf = (kind: Kind): number => kind.days ?? DAYS;
/** The days a learner is looked at. */
export const AT = [14, 30, 60, 90, 180];
/** Learners of each kind, every one with a number of their own for what is left to chance: with EACH=16 more of them, to tell a limit broken by chance from one that is. */
export const EACH = Number(process.env.EACH ?? 4);
export const seedOf = (learner: number): number => 4001 + learner * 7919;
