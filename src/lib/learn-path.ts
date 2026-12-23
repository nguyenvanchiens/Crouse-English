import type { Course, Lesson, Level, Module } from "@/content/types";
import { suggestCourseSlug } from "./course-utils";
import { lessonKey, type ProgressState } from "./progress-core";

/*
 * The learner's path through a course, as the home page draws it: where they are, what comes next, and the
 * one lesson to practise today. A lesson is behind the learner once it is finished in full, or practised
 * PRACTICE_COVERS times in the quick practice: a learner with five minutes a day moves on too.
 */

/** Quick-practice sessions after which a lesson counts as covered. */
export const PRACTICE_COVERS = 2;

const LEVEL_ORDER: Level[] = ["A1", "A2", "B1", "B2", "C1"];

export const lessonsOf = (course: Course): Lesson[] => course.modules.flatMap((m) => m.lessons);

export const practiceCount = (state: ProgressState, course: Course, lesson: Lesson): number =>
  state.practiced[lessonKey(course.slug, lesson.slug)]?.n ?? 0;

export const isDone = (state: ProgressState, course: Course, lesson: Lesson): boolean =>
  state.lessons[lessonKey(course.slug, lesson.slug)]?.done === true;

/** Finished in full, or practised enough. */
export const isCovered = (state: ProgressState, course: Course, lesson: Lesson): boolean =>
  isDone(state, course, lesson) || practiceCount(state, course, lesson) >= PRACTICE_COVERS;

/** Whether a lesson has a quick practice: any lesson of an open course but the final test, with words or exercises, or a chapter review. */
export function canPractice(course: Course, lesson: Lesson): boolean {
  if (course.status !== "open" || lesson.final) return false;
  return lesson.review === true || lesson.steps.some((s) => (s.type === "vocab" && s.words.length > 0) || (s.type === "exercise" && s.items.length > 0));
}

/** The first lesson of a course not yet covered, the final test aside; null once all are. */
export const nextUncovered = (course: Course, state: ProgressState): Lesson | null =>
  lessonsOf(course).find((l) => !l.final && !isCovered(state, course, l)) ?? null;

/** When the learner last did something in a course (a lesson finished, a session), as a time; 0 for never. */
export function lastActivity(course: Course, state: ProgressState): number {
  let t = 0;
  for (const l of lessonsOf(course)) {
    const k = lessonKey(course.slug, l.slug);
    t = Math.max(t, Date.parse(state.lessons[k]?.completedAt ?? "") || 0, Date.parse(state.practiced[k]?.at ?? "") || 0);
  }
  return t;
}

const open = (courses: Course[]) => courses.filter((c) => c.status === "open" && c.modules.length > 0);

/** The course after this one on the way to C1 (the pronunciation course leads to A1). */
export function nextCourse(courses: Course[], course: Course): Course | null {
  const path = open(courses).filter((c) => c.goal === "lo-trinh");
  if (course.goal === "phat-am") return path.find((c) => c.level === "A1") ?? null;
  const at = LEVEL_ORDER.indexOf(course.level);
  return path.filter((c) => LEVEL_ORDER.indexOf(c.level) > at).sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level))[0] ?? null;
}

/**
 * The course the learner is on: the one worked in last; else the one joined last; else the level the
 * placement test suggested; else A1.
 */
export function currentCourse(courses: Course[], state: ProgressState): Course | null {
  const all = open(courses);
  const active = all.map((c) => ({ c, t: lastActivity(c, state) })).filter((x) => x.t > 0).sort((a, b) => b.t - a.t)[0];
  if (active) return active.c;
  const joined = [...state.enrolled].reverse().map((s) => all.find((c) => c.slug === s)).find((c) => c !== undefined);
  if (joined) return joined;
  const suggested = state.placement ? all.find((c) => c.slug === suggestCourseSlug(state.placement!.startLevel)) : undefined;
  return suggested ?? all.find((c) => c.goal === "lo-trinh" && c.level === "A1") ?? all[0] ?? null;
}

export interface Target {
  course: Course;
  lesson: Lesson;
  /** every lesson of the course is behind the learner: this is the next course's first */
  nextLevel: boolean;
}

/**
 * Today's lesson: the first one of the current course not yet covered (the final test is not practised; it
 * is offered on the path). When the whole course is covered, the next course's first lesson.
 */
export function practiceTarget(courses: Course[], state: ProgressState): Target | null {
  const course = currentCourse(courses, state);
  if (!course) return null;
  const lessons = lessonsOf(course).filter((l) => !l.final);
  const lesson = nextUncovered(course, state);
  if (lesson) return { course, lesson, nextLevel: false };
  const after = nextCourse(courses, course);
  const first = after ? lessonsOf(after).find((l) => !l.final) : undefined;
  if (after && first) return { course: after, lesson: first, nextLevel: true };
  const last = lessons[lessons.length - 1];
  return last ? { course, lesson: last, nextLevel: false } : null;
}

export type NodeKind = "lesson" | "review" | "final";

export interface PathNode {
  lesson: Lesson;
  kind: NodeKind;
  done: boolean;
  practice: number;
  covered: boolean;
  /** today's lesson */
  current: boolean;
}

export interface PathChapter {
  module: Module;
  nodes: PathNode[];
  /** nodes behind the learner */
  covered: number;
}

/** A course as chapters of nodes, today's lesson marked. */
export function coursePath(course: Course, state: ProgressState, current: Lesson | null): PathChapter[] {
  return course.modules.map((m) => {
    const nodes = m.lessons.map((l) => ({
      lesson: l,
      kind: (l.final ? "final" : l.review ? "review" : "lesson") as NodeKind,
      done: isDone(state, course, l),
      practice: practiceCount(state, course, l),
      covered: isCovered(state, course, l),
      current: current?.slug === l.slug,
    }));
    return { module: m, nodes, covered: nodes.filter((n) => n.covered).length };
  });
}

/** The quick practice of a lesson, and its full lesson. */
export const practiceHref = (course: string, lesson: string) => `/luyen/${course}/${lesson}`;
export const lessonHref = (course: string, lesson: string) => `/hoc/${course}/${lesson}`;
