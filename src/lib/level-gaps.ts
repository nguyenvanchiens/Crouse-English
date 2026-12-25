import type { Course, Lesson, LessonPart } from "@/content/types";
import { isDone, lessonHref, lessonsOf, practiceHref, wordsMet } from "./learn-path";
import { MARKS_OF, PARTS, partsOf } from "./part-marks";
import { PART_NAMES } from "./part-text";
import { lessonKey, type ProgressState } from "./progress-core";

/*
 * What a learner has not done of a course, over all its lessons: part by part where they have parts (Lesson.parts), as
 * full lessons where they have none. A pass of its test does not tell. Shown once that is passed, and with the
 * certificate.
 */

export interface LevelGap {
  /** none of lessons without parts */
  part?: LessonPart;
  name: string;
  /** the words met, or the lessons done: that part as it is meant to be, or all of it in full */
  done: number;
  of: number;
  /** the two in a few words: "Đã nghe 3/22 bài" */
  text: string;
  /** where the first lesson that lacks it has it */
  href: string;
}

const COUNTED: Record<LessonPart, [verb: string, unit: string]> = {
  words: ["Đã gặp", "từ"],
  talk: ["Đã nghe", "bài"],
  hear: ["Đã nghe", "bài"],
  drill: ["Đã luyện câu", "bài"],
  read: ["Đã đọc", "bài"],
  own: ["Đã nói và viết", "bài"],
};

/** How much of a part of a lesson is done, of how much. The full lesson goes through all but the real people, which it did not always have. */
function doneOf(state: ProgressState, course: Course, lesson: Lesson, part: LessonPart): { done: number; of: number } {
  const full = part !== "hear" && isDone(state, course, lesson);
  if (part === "words") {
    const { met, total } = wordsMet(state, course, lesson);
    return { done: full ? total : met, of: total };
  }
  const marks = state.parts[lessonKey(course.slug, lesson.slug)] ?? [];
  return { done: full || [part, ...MARKS_OF[part]].every((m) => marks.includes(m)) ? 1 : 0, of: 1 };
}

/** Lessons without parts: their short sessions ask words and exercises, the rest is only in the full lesson. */
function notInFull(state: ProgressState, course: Course): LevelGap[] {
  const lessons = lessonsOf(course).filter((l) => !l.review && !l.final);
  const left = lessons.filter((l) => !isDone(state, course, l));
  if (left.length === 0) return [];
  const [done, of] = [lessons.length - left.length, lessons.length];
  return [{ name: "Hội thoại, bài đọc, nói và viết", done, of, text: `Đã học đầy đủ ${done}/${of} bài`, href: `${lessonHref(course.slug, left[0].slug)}?buoc=hoi-thoai` }];
}

/** The parts that lack something, in their order; one row for the lessons of a course without parts. */
export function levelGaps(state: ProgressState, course: Course): LevelGap[] {
  if (!lessonsOf(course).some((l) => l.parts)) return notInFull(state, course);
  const lessons = lessonsOf(course).filter((l) => l.parts);
  return PARTS.flatMap((part) => {
    const each = lessons.filter((l) => partsOf(l).includes(part)).map((lesson) => ({ lesson, ...doneOf(state, course, lesson, part) }));
    const first = each.find((x) => x.done < x.of);
    if (!first) return [];
    const [done, of] = [each.reduce((n, x) => n + x.done, 0), each.reduce((n, x) => n + x.of, 0)];
    const [verb, unit] = COUNTED[part];
    return [{ part, name: PART_NAMES[part], done, of, text: `${verb} ${done}/${of} ${unit}`, href: practiceHref(course.slug, first.lesson.slug, part) }];
  });
}
