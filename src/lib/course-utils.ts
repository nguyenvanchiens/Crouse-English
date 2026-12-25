import type { Course, Goal, Lesson, Level, Module } from "@/content/types";

export interface CourseFilter { goal?: Goal; level?: Level }
export interface LessonRef { module: Module; lesson: Lesson }

const GOALS: Goal[] = ["phat-am", "lo-trinh", "ielts", "toeic", "tre-em"];
const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1"];

export const isGoal = (v: string | null): v is Goal => v !== null && (GOALS as string[]).includes(v);
export const isLevel = (v: string | null): v is Level => v !== null && (LEVELS as string[]).includes(v);

export function filterCourses(courses: Course[], filter: CourseFilter): Course[] {
  return courses.filter(
    (c) => (!filter.goal || c.goal === filter.goal) && (!filter.level || c.level === filter.level),
  );
}

export function flattenLessons(course: Course): LessonRef[] {
  return course.modules.flatMap((m) => m.lessons.map((lesson) => ({ module: m, lesson })));
}

/**
 * Whether a lesson was added to its course (Lesson.late) when the learner was past its place: `before`, the lessons
 * behind them at that time, has the one after it, or the course's test.
 */
export function addedAfter(course: Course, lesson: Lesson, before: readonly string[]): boolean {
  if (!lesson.late || before.length === 0) return false;
  const all = flattenLessons(course).map((x) => x.lesson);
  const next = all.slice(all.findIndex((l) => l.slug === lesson.slug) + 1).find((l) => !l.late);
  return [next, all.find((l) => l.final)].some((l) => l !== undefined && before.includes(`${course.slug}/${l.slug}`));
}

/** A course's lessons, without those added once the learner was past them: what is asked of this learner. */
export const askedLessons = (course: Course, before: readonly string[]): Lesson[] =>
  flattenLessons(course)
    .map((x) => x.lesson)
    .filter((l) => !addedAfter(course, l, before));

/** Lessons and chapter reviews, all but the test: what a learner's progress is counted over. */
export const lessonTotal = (course: Course): number => flattenLessons(course).filter(({ lesson }) => !lesson.final).length;

/** What some lessons are, in words: "18 bài học", "4 bài ôn tập", "1 bài kiểm tra". */
export function lessonParts(lessons: Lesson[]): string[] {
  const reviews = lessons.filter((l) => l.review).length;
  const tests = lessons.filter((l) => l.final).length;
  const parts: [number, string][] = [[lessons.length - reviews - tests, "bài học"], [reviews, "bài ôn tập"], [tests, "bài kiểm tra"]];
  return parts.flatMap(([n, name]) => (n > 0 ? [`${n} ${name}`] : []));
}

/** Hours of lesson content (lessons, reviews and test), rounded to the nearest half hour. */
export function contentHours(course: Course): number {
  const minutes = course.modules.flatMap((m) => m.lessons).reduce((n, l) => n + l.minutes, 0);
  return Math.round((minutes / 60) * 2) / 2;
}

/**
 * Cambridge English's estimate of guided learning hours needed to reach each CEFR level,
 * counted from complete beginner (support.cambridgeenglish.org, "Guided learning hours").
 */
export const GUIDED_HOURS: Record<Level, [number, number]> = {
  A1: [90, 100],
  A2: [180, 200],
  B1: [350, 400],
  B2: [500, 600],
  C1: [700, 800],
};

export const formatHours = (h: number) => h.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

export function suggestCourseSlug(level: Level): string {
  return `tieng-anh-${level.toLowerCase()}`;
}

/** The A1 course alone has pictures of its words (see content/word-pics). */
export const hasPics = (course: Course): boolean => course.goal === "lo-trinh" && course.level === "A1";
