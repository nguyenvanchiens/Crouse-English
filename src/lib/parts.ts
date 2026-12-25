import type { Course, Lesson, LessonPart } from "@/content/types";
import { lacking, PARTS, partsOf } from "./part-marks";
import { lessonKey, marksOf as marksIn, type ProgressState } from "./progress-core";

/*
 * A lesson learned in five short sessions (Lesson.parts): its words, its conversation, real people or its exercises,
 * its reading text, the learner's own words. Which of them are done, which one the main button leads to and which one
 * the lesson opens on. Two sessions put a lesson behind the learner, as before: the main button goes on through the
 * others all the same.
 */

export { PARTS, partsOf };

/** Offered once more before a chapter is gone over, at most. */
const OWED_A_CHAPTER = 3;

const marksOf = (state: ProgressState, course: Course, lesson: Lesson): readonly string[] => marksIn(state, lessonKey(course.slug, lesson.slug));
const inFull = (state: ProgressState, course: Course, lesson: Lesson): boolean => state.lessons[lessonKey(course.slug, lesson.slug)]?.done === true;

/**
 * The parts of a lesson that are done. The full lesson goes through all of them but the real people, which it did not
 * always have.
 */
export function partsDone(state: ProgressState, course: Course, lesson: Lesson): ReadonlySet<LessonPart> {
  const marks = marksOf(state, course, lesson);
  const full = inFull(state, course, lesson);
  return new Set(partsOf(lesson).filter((p) => marks.includes(p) || (full && p !== "hear")));
}

/** The part a lesson opens on: the first not done yet; null when all are, or it has none. */
export function partToOpen(state: ProgressState, course: Course, lesson: Lesson): LessonPart | null {
  const done = partsDone(state, course, lesson);
  return partsOf(lesson).find((p) => !done.has(p)) ?? null;
}

/** Whether the main button leads into a lesson's parts: not into one done in full, nor one behind the learner when lessons got them. */
const led = (state: ProgressState, course: Course, lesson: Lesson): boolean =>
  lesson.parts !== undefined && !inFull(state, course, lesson) && !state.before.includes(lessonKey(course.slug, lesson.slug));

/** The part of a lesson the main button leads to; null when it goes on to the next lesson. */
export function partToDo(state: ProgressState, course: Course, lesson: Lesson): LessonPart | null {
  if (!led(state, course, lesson)) return null;
  const marks = marksOf(state, course, lesson);
  if (marks.includes("skip")) return null;
  const done = partsDone(state, course, lesson);
  return partsOf(lesson).find((p) => !done.has(p) && !marks.includes(`later:${p}`)) ?? null;
}

/** What is offered once more before a chapter (`lessons`) is gone over: the first part put aside or not done as it is meant to be. */
export function owedPart(state: ProgressState, course: Course, lessons: readonly Lesson[]): { lesson: Lesson; part: LessonPart } | null {
  const offered = lessons.flatMap((l) => marksOf(state, course, l)).filter((m) => m.startsWith("again:")).length;
  if (offered >= OWED_A_CHAPTER) return null;
  for (const lesson of lessons) {
    // the full lesson leaves the marks of real people in every level, a part of their own they have in some
    const part = led(state, course, lesson) && lacking(marksOf(state, course, lesson)).find((p) => partsOf(lesson).includes(p));
    if (part) return { lesson, part };
  }
  return null;
}
