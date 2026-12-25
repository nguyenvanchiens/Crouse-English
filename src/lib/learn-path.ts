import { FINAL_PASS } from "@/content/review";
import type { Course, Lesson, LessonPart, Level, Module } from "@/content/types";
import { addedAfter, askedLessons, suggestCourseSlug } from "./course-utils";
import { dueMistakes, dueWords, needsReview, reviewPlan, waitingFor, type ReviewPlan } from "./due";
import { owedPart, partToDo } from "./parts";
import { cardOf, COVER_BEST, customWordKey, lessonKey, topicKey, vocabKey, type PracticeRecord, type ProgressState } from "./progress-core";
import { neverAsked, type CourseSpelling } from "./word-book";

/*
 * The learner's way through the courses: which level they are on, how far, and the one thing to do next. Every
 * button that sends them on asks here (the home page, /luyen, /bat-dau, "Khóa học của tôi", a course's page, the
 * lesson's header), so no two pages disagree.
 *
 * A lesson is behind the learner once it is finished in full, or practised enough (PracticeRecord.covered, decided
 * as each session ends). A level is, once its final test is passed. Nothing is locked: any lesson or test opens.
 */

export const LEVEL_ORDER: Level[] = ["A1", "A2", "B1", "B2", "C1"];

export const lessonsOf = (course: Course): Lesson[] => course.modules.flatMap((m) => m.lessons);

export const practiceCount = (state: ProgressState, course: Course, lesson: Lesson): number =>
  state.practiced[lessonKey(course.slug, lesson.slug)]?.n ?? 0;

export const isDone = (state: ProgressState, course: Course, lesson: Lesson): boolean =>
  state.lessons[lessonKey(course.slug, lesson.slug)]?.done === true;

/** The best score on a course's test; null when it was never taken. */
const bestScore = (state: ProgressState, course: Course, test: Lesson | null): number | null =>
  test ? (state.lessons[lessonKey(course.slug, test.slug)]?.score ?? null) : null;

/** Behind the learner: a lesson finished in full or practised enough, a test passed. */
export const isCovered = (state: ProgressState, course: Course, lesson: Lesson): boolean =>
  lesson.final
    ? (bestScore(state, course, lesson) ?? 0) >= FINAL_PASS
    : isDone(state, course, lesson) || state.practiced[lessonKey(course.slug, lesson.slug)]?.covered === true;

/** How many of a lesson's words have been met, of how many (a chapter review has none of its own). */
export function wordsMet(state: ProgressState, course: Course, lesson: Lesson): { met: number; total: number } {
  const words = [...new Set(lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => vocabKey(course.slug, w.word)) : [])))];
  return { met: words.filter((k) => cardOf(state.srs, k) !== undefined).length, total: words.length };
}

/**
 * What a lesson's quick practice still needs before the lesson is behind the learner: words to meet (`met` of
 * `total`), one more session, or one more that is right often enough; null once it is there. The rule itself is
 * applied as each session ends (applyFinishSession).
 */
export function lessonNeeds(record: PracticeRecord | undefined, met: number, total: number): "words" | "session" | "score" | null {
  if (record?.covered) return null;
  if (met < total) return "words";
  return record && record.best < COVER_BEST ? "score" : "session";
}

/** Whether a lesson has a quick practice: any lesson of an open course but the final test, with words or exercises, or a chapter review. */
export function canPractice(course: Course, lesson: Lesson): boolean {
  if (course.status !== "open" || lesson.final) return false;
  return lesson.review === true || lesson.steps.some((s) => (s.type === "vocab" && s.words.length > 0) || (s.type === "exercise" && s.items.length > 0));
}

/** Where the main button leads in a course: a lesson, and the part of it when it is learned part by part. */
interface NextLesson {
  lesson: Lesson;
  part?: LessonPart;
  /** a part of a lesson gone through already, offered once more before its chapter is gone over */
  owed?: true;
}

/**
 * The first lesson not behind the learner, or with a part still to do; before a chapter's review, what is owed in the
 * chapter. With the course's test passed no part is asked for any more.
 */
function nextIn(course: Course, state: ProgressState, passed: boolean): NextLesson | null {
  for (const m of course.modules) {
    const lessons = m.lessons.filter((l) => !l.final && !addedAfter(course, l, state.before));
    for (const lesson of lessons) {
      const part = passed ? null : partToDo(state, course, lesson);
      if (part) return { lesson, part };
      if (isCovered(state, course, lesson)) continue;
      const owed = lesson.review && !passed ? owedPart(state, course, lessons) : null;
      return owed ? { ...owed, owed: true } : { lesson };
    }
  }
  return null;
}

export interface CourseStanding {
  /** lessons behind the learner, of all but the test */
  covered: number;
  total: number;
  percent: number;
  /** lessons finished in full: what the certificate counts */
  full: number;
  /** the lesson the main button leads to: the first not behind the learner, or with a part still to do */
  next: Lesson | null;
  test: Lesson | null;
  /** the best score on the test; null when it was never taken */
  best: number | null;
  passed: boolean;
}

/** How far the learner is in a course: the one count every page shows. */
export function courseStanding(course: Course, state: ProgressState): CourseStanding {
  const lessons = askedLessons(course, state.before).filter((l) => !l.final);
  const test = lessonsOf(course).find((l) => l.final) ?? null;
  const covered = lessons.filter((l) => isCovered(state, course, l)).length;
  const best = bestScore(state, course, test);
  const passed = (best ?? 0) >= FINAL_PASS;
  return {
    covered,
    total: lessons.length,
    percent: lessons.length === 0 ? 0 : Math.floor((100 * covered) / lessons.length),
    full: lessons.filter((l) => isDone(state, course, l)).length,
    next: nextIn(course, state, passed)?.lesson ?? null,
    test,
    best,
    passed,
  };
}

const timeOf = (iso: string | undefined): number => Date.parse(iso ?? "") || 0;

/** When the learner did some of a course's lessons, as times: in full for the first time, practised for the first and the last. */
const timesOf = (course: Course, state: ProgressState, lessons: Lesson[]): number[] =>
  lessons
    .map((l) => lessonKey(course.slug, l.slug))
    .flatMap((k) => [state.lessons[k]?.completedAt, state.practiced[k]?.first, state.practiced[k]?.at].map(timeOf))
    .filter((t) => t > 0);

/** Whether the learner did a lesson of a course, in full or practised; having only tried its test is no beginning. */
export const hasBegun = (course: Course, state: ProgressState): boolean => timesOf(course, state, lessonsOf(course).filter((l) => !l.final)).length > 0;

const open = (courses: Course[]) => courses.filter((c) => c.status === "open" && c.modules.length > 0);
/** The courses from A1 to C1, in order. */
const ladder = (courses: Course[]) =>
  open(courses)
    .filter((c) => c.goal === "lo-trinh")
    .sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));

/** The course after this one on the way to C1 (the pronunciation course leads to A1). */
export function nextCourse(courses: Course[], course: Course): Course | null {
  const path = ladder(courses);
  return path[course.goal === "phat-am" ? 0 : path.findIndex((c) => c.slug === course.slug) + 1] ?? null;
}

/** Something done that may say which course the learner is on. */
interface Deed {
  t: number;
  course: Course;
  /** `tried`: a test failed, or a chapter review, which goes over things known */
  what: "studied" | "advised" | "passed" | "tried";
}

/** What the learner did in a course that may say where they are. */
function deedsIn(course: Course, state: ProgressState, path: Course[]): Deed[] {
  const deeds = (what: Deed["what"], times: number[]): Deed[] => times.map((t) => ({ t, course, what }));
  const timesIn = (which: (l: Lesson) => boolean | undefined) => timesOf(course, state, lessonsOf(course).filter(which));
  const studied = deeds("studied", timesIn((l) => !l.final && !l.review));
  // the pronunciation course is no level: its test moves nobody
  if (!path.includes(course)) return studied;
  const { placement } = state;
  const advised = deeds("advised", placement && course.slug === suggestCourseSlug(placement.startLevel) ? [timeOf(placement.takenAt)] : []);
  const reviews = deeds("tried", timesIn((l) => l.review));
  const tests = timesIn((l) => l.final);
  // a test keeps the day it was first passed
  if (courseStanding(course, state).passed) return [...studied, ...advised, ...reviews, ...deeds("passed", [Math.max(0, ...tests)])];
  const last = Math.max(timeOf(state.tests[course.slug]?.at), ...tests);
  return [...studied, ...advised, ...reviews, ...deeds("tried", last > 0 ? [last] : [])];
}

/** Where what the learner did has led them. */
interface Whereabouts {
  /** their level; null when nothing they did tells */
  level: Course | null;
  /** a pass has opened that level, and nothing has put them there since */
  opened: boolean;
  /** the pronunciation course, when studied since */
  beside: Course | null;
}

/**
 * Follows what the learner did in its order. A lesson of a level puts them on that level, and so does a placement test
 * that names it. A level passed is behind them: passing its test, or a lesson of it after that, takes who is not above
 * it already to the next level not passed. A test failed or a chapter gone over moves nobody. The pronunciation course
 * is studied beside a level, until the next of these; of the last two, only one of their own level.
 */
function follow(courses: Course[], state: ProgressState): Whereabouts {
  const all = open(courses);
  const path = ladder(all);
  // of two things done at one time, the pronunciation course's is the later
  const deeds = [...path, ...all.filter((c) => !path.includes(c))].flatMap((c) => deedsIn(c, state, path));
  const passed = new Set<number>();
  let level = -1;
  let opened = false;
  let beside: Course | null = null;
  for (const { course, what } of deeds.sort((a, b) => a.t - b.t)) {
    const at = path.indexOf(course);
    if (at < 0) {
      beside = course;
      continue;
    }
    if (what === "tried" && at !== level) continue;
    beside = null;
    if (what === "tried") continue;
    if (what === "passed") passed.add(at);
    if (what === "advised" || !passed.has(at) || at > level) level = at;
    if (level === at) opened = false;
    for (; passed.has(level) && level < path.length - 1; level++) opened = true;
  }
  return { level: path[level] ?? null, opened, beside };
}

/** The course the learner is on (see follow). Who did nothing that tells is on the course joined last, else on A1. */
export function currentCourse(courses: Course[], state: ProgressState): Course | null {
  const all = open(courses);
  const { level, beside } = follow(courses, state);
  const joined = [...state.enrolled].reverse().map((s) => all.find((c) => c.slug === s)).find((c) => c !== undefined);
  return beside ?? level ?? joined ?? ladder(all)[0] ?? all[0] ?? null;
}

/** The level the learner is on, the pronunciation course aside. Only having joined one does not tell: opening a lesson's page does that. */
export const currentLevel = (courses: Course[], state: ProgressState): Course | null => currentCourse(ladder(courses), { ...state, enrolled: [] });

/** What to study next, reviews aside. */
export type StudyStep =
  /** the lesson the main button leads to, and the part of it; `levelUp`: a pass has opened this level and nothing is done there yet */
  | ({ kind: "lesson"; course: Course; levelUp: boolean } & NextLesson)
  /** a weak chapter to go over after a test failed with `score`, `left` of them before it is offered again */
  | { kind: "chapter"; course: Course; lesson: Lesson; left: number; score: number }
  /** `opens`: the level it leads to, if any */
  | { kind: "test"; course: Course; lesson: Lesson; again: boolean; best: number | null; opens: Level | null }
  /** the last level passed, all its lessons behind the learner */
  | { kind: "done"; course: Course };

/** The level a course's test opens: the next one among `courses`, unless it is passed already; null when there is none. */
function levelAfter(courses: Course[], course: Course, state: ProgressState): Level | null {
  const next = course.goal === "phat-am" ? null : nextCourse(courses, course);
  return next && !courseStanding(next, state).passed ? next.level : null;
}

/** The same for this learner: also null when the test is passed already, or below the level they are on. */
export function levelOpened(courses: Course[], course: Course, state: ProgressState): Level | null {
  const on = currentLevel(courses, state);
  const above = on !== null && LEVEL_ORDER.indexOf(on.level) > LEVEL_ORDER.indexOf(course.level);
  return above || courseStanding(course, state).passed ? null : levelAfter(courses, course, state);
}

/** The chapters to go over since the last test taken, as their reviews, those not practised since. */
function weakChapters(course: Course, state: ProgressState): Lesson[] {
  const taken = state.tests[course.slug];
  if (!taken) return [];
  return lessonsOf(course).filter((l) => taken.weak.includes(l.slug) && !taken.revised.includes(l.slug));
}

/** What to study next in the learner's course (see currentCourse). Once through the pronunciation course, back to their level. */
export function studyStep(courses: Course[], state: ProgressState): StudyStep | null {
  let course = currentCourse(courses, state);
  if (course?.goal === "phat-am" && !courseStanding(course, state).next) course = currentLevel(courses, state) ?? course;
  if (!course) return null;
  const { test, passed, best } = courseStanding(course, state);
  const next = nextIn(course, state, passed);
  if (next) return { kind: "lesson", course, ...next, levelUp: !passed && follow(courses, state).opened && !hasBegun(course, state) };
  if (!test || passed) return { kind: "done", course };
  const weak = weakChapters(course, state);
  if (weak.length > 0) return { kind: "chapter", course, lesson: weak[0], left: weak.length, score: state.tests[course.slug].score };
  return { kind: "test", course, lesson: test, again: best !== null, best, opens: levelAfter(courses, course, state) };
}

/**
 * For who would rather go on than take a level's test now, or go over a chapter before taking it again: the first
 * lesson not behind them of the next level not passed. It puts them on that level, as a chapter's review would not.
 * The test stays to be taken (see levelBand).
 */
export function pastTest(courses: Course[], state: ProgressState, study: StudyStep): { course: Course; lesson: Lesson } | null {
  if (study.kind !== "test" && study.kind !== "chapter") return null;
  let next = nextCourse(courses, study.course);
  while (next && courseStanding(next, state).passed) next = nextCourse(courses, next);
  const course = next;
  const lesson = course && askedLessons(course, state.before).find((l) => !l.final && !l.review && !isCovered(state, course, l));
  return course && lesson ? { course, lesson } : null;
}

/**
 * What a full lesson leads on to in its course: the lesson after it, unless that one is behind the learner or is the
 * test; then the course's own next step. With the level passed that is what its certificate still needs: the next
 * lesson not yet done in full.
 */
export function stepAfter(course: Course, lesson: Lesson, state: ProgressState): StudyStep | null {
  const all = lessonsOf(course).filter((l) => l.slug === lesson.slug || !addedAfter(course, l, state.before));
  const at = all.findIndex((l) => l.slug === lesson.slug);
  const go = (next: Lesson): StudyStep => {
    const part = partToDo(state, course, next);
    return { kind: "lesson", course, lesson: next, ...(part ? { part } : {}), levelUp: false };
  };
  const after = all[at + 1];
  if (after && !after.final && !isCovered(state, course, after)) return go(after);
  const step = studyStep([course], state);
  if (step?.kind !== "done" && !courseStanding(course, state).passed) return step;
  const partly = [...all.slice(at + 1), ...all.slice(0, at)].find((l) => !l.final && !isDone(state, course, l));
  return partly ? go(partly) : step;
}

/**
 * Whether a card's key leads to a word in the learner's review: one that a lesson teaches, a word-bank topic's while it
 * is added, or their own. Takes the courses with their words' spelling (summarizeCourse).
 */
export function knownWords(courses: Course[], state: ProgressState): (key: string) => boolean {
  const keys = new Set(state.custom.map((c) => customWordKey(c.word)));
  for (const c of courses) {
    for (const l of lessonsOf(c)) {
      for (const s of l.steps) if (s.type === "vocab") for (const w of s.words) keys.add(vocabKey(c.slug, w.word));
      for (const w of l.extras ?? []) keys.add(vocabKey(c.slug, w));
    }
    for (const t of c.wordBank ?? []) if (state.topics.includes(topicKey(c.slug, t.id))) for (const w of t.words) keys.add(vocabKey(c.slug, w.word));
  }
  return (key) => keys.has(key);
}

/** The words a course teaches, as they are written. */
const spellings = (c: Course): CourseSpelling => ({
  lessons: Object.fromEntries(lessonsOf(c).map((l) => [l.slug, l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word) : []))])),
  topics: Object.fromEntries((c.wordBank ?? []).map((t) => [t.id, t.words.map((w) => w.word)])),
  extras: Object.fromEntries(lessonsOf(c).flatMap((l) => (l.extras ? [[l.slug, l.extras]] : []))),
});

/** Where the course's topics are added to the review; the pronunciation course has none of its own. */
export const topicsHref = (c: Course): string => (c.wordBank?.length ? `/tu-vung/${c.slug}` : "/tu-vung");

export interface NextStep {
  /** enough waits to be asked for a review to come before the study step */
  reviewFirst: boolean;
  /** what a review would ask today, and what it would leave waiting: the one count of what waits */
  review: ReviewPlan;
  study: StudyStep;
}

/** What to do next: the old things when enough of them wait (see needsReview), then the lesson, the test or the next level. */
export function nextStep(courses: Course[], state: ProgressState, today: string): NextStep | null {
  const study = studyStep(courses, state);
  if (!study) return null;
  const { taught, added } = neverAsked(state, Object.fromEntries(courses.map((c) => [c.slug, spellings(c)])), currentLevel(courses, state)?.slug);
  const load = {
    words: dueWords(state.srs, today, knownWords(courses, state)).length,
    mistakes: dueMistakes(state.mistakes, today).length,
    taught: taught.length,
    added: added.length,
  };
  return { reviewFirst: needsReview(waitingFor(load), state.reviews.run), review: reviewPlan(load), study };
}

/** A level as the learner's own strip shows it. */
export interface LevelMark {
  course: Course;
  /**
   * passed: by its test. placed: settled by a higher level's test or the placement test. current: being studied, or
   * left for the pronunciation course. open: below that one, with nothing to say it is known. ahead: still to come.
   */
  state: "passed" | "placed" | "current" | "open" | "ahead";
}

export function levelBand(courses: Course[], state: ProgressState): LevelMark[] {
  const path = ladder(courses);
  const { course: studied } = studyStep(courses, state) ?? {};
  // the pronunciation course is no level: the one it leads to is studied only if it was begun
  const now = studied?.goal === "lo-trinh" ? studied : currentLevel(courses, state);
  const begun = now !== null && (now === studied || hasBegun(now, state));
  const at = path.findIndex((c) => c.slug === now?.slug);
  const passed = path.map((c) => courseStanding(c, state).passed);
  const start = state.placement ? LEVEL_ORDER.indexOf(state.placement.startLevel) : 0;
  return path.map((course, i) => {
    if (passed[i]) return { course, state: "passed" };
    if (i === at) return { course, state: begun ? "current" : "ahead" };
    if (LEVEL_ORDER.indexOf(course.level) < start || passed.some((p, k) => p && k > i)) return { course, state: "placed" };
    return { course, state: i < at ? "open" : "ahead" };
  });
}

export type NodeKind = "lesson" | "review" | "final";

export interface PathNode {
  lesson: Lesson;
  kind: NodeKind;
  /** finished in full */
  done: boolean;
  practice: number;
  /** behind the learner */
  covered: boolean;
  /** the test's best score; null for a lesson, or when it was never taken */
  best: number | null;
  /** what to study next */
  current: boolean;
  /** added to the course once the learner was past its place: there for who wants it, counted nowhere */
  extra: boolean;
}

export interface PathChapter {
  module: Module;
  nodes: PathNode[];
  /** nodes behind the learner */
  covered: number;
}

/** A course as chapters of nodes, the next one to study marked. */
export function coursePath(course: Course, state: ProgressState, current: Lesson | null): PathChapter[] {
  return course.modules.map((m) => {
    const nodes = m.lessons.map((l) => ({
      lesson: l,
      kind: (l.final ? "final" : l.review ? "review" : "lesson") as NodeKind,
      done: isDone(state, course, l),
      practice: practiceCount(state, course, l),
      covered: isCovered(state, course, l),
      best: l.final ? bestScore(state, course, l) : null,
      current: current?.slug === l.slug,
      extra: addedAfter(course, l, state.before),
    }));
    return { module: m, nodes, covered: nodes.filter((n) => n.covered && !n.extra).length };
  });
}

/** The quick practice of a lesson (one of its parts), its full lesson, and the review of everything learned. */
export const practiceHref = (course: string, lesson: string, part?: LessonPart) => `/luyen/${course}/${lesson}${part ? `?phan=${part}` : ""}`;
export const lessonHref = (course: string, lesson: string) => `/hoc/${course}/${lesson}`;
export const REVIEW_HREF = "/luyen/on-tap";

/** Where a study step's main button goes: the quick practice, or the test itself. */
export const stepHref = (s: StudyStep): string =>
  s.kind === "done" ? REVIEW_HREF : s.kind === "test" ? lessonHref(s.course.slug, s.lesson.slug) : practiceHref(s.course.slug, s.lesson.slug, s.kind === "lesson" ? s.part : undefined);

/**
 * Where "Luyện nhanh" and the calendar's reminder lead: what comes first, but a review instead of a whole test
 * unasked, or of a lesson the device may not have (`online`: whether there is a network).
 */
export const practiceStart = (n: NextStep, online = true): string => (n.reviewFirst || n.study.kind === "test" || !online ? REVIEW_HREF : stepHref(n.study));
