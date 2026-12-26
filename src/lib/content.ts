import { COURSES } from "@/content";
import { lessonWithMeanings } from "@/content/meanings";
import { PLACEMENT_QUESTIONS } from "@/content/placement";
import { inOrder } from "@/content/wordbanks/order";
import type { Course, Lesson, LessonMedia, Module, PlacementQuestion, VocabWord } from "@/content/types";
import { filterCourses, flattenLessons, type CourseFilter } from "./course-utils";

// Data access layer. Swap these bodies for CMS calls later; keep the signatures.

export interface LessonContext {
  course: Course;
  module: Module;
  lesson: Lesson;
  index: number;
  total: number;
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

export async function getCourses(filter: CourseFilter = {}): Promise<Course[]> {
  return filterCourses(COURSES, filter);
}

/** What an outline says of a lesson besides its title: what kind it is, and the names of its short sessions. */
const marksOf = ({ review, final, late, parts }: Lesson): Partial<Lesson> => ({ ...(review ? { review } : {}), ...(final ? { final } : {}), ...(late ? { late } : {}), ...(parts ? { parts } : {}) });

/**
 * A course trimmed for pages that only show progress and course cards (catalog, "my courses", the home
 * dashboard): chapter and lesson outline, and each vocabulary word's spelling (to count words due for review).
 * Passing whole courses to those client components made each page over 3 MB of HTML.
 */
export function summarizeCourse(course: Course): Course {
  // only the spelling travels (thousands of words: empty fields would still weigh); progress code reads `word` only
  const wordOnly = (w: VocabWord): VocabWord => ({ word: w.word }) as VocabWord;
  return {
    ...course,
    faqs: [],
    finalTest: undefined,
    selfStudy: undefined,
    modules: course.modules.map((m) => ({
      ...m,
      lessons: m.lessons.map((l) => ({
        slug: l.slug,
        title: l.title,
        minutes: l.minutes,
        ...marksOf(l),
        ...(l.extras ? { extras: l.extras } : {}),
        steps: l.steps.flatMap((s) => (s.type === "vocab" ? [{ type: "vocab" as const, words: s.words.map(wordOnly) }] : [])),
      })),
    })),
    wordBank: undefined,
    ...(course.wordBank ? { bank: inOrder(course).map(({ id, title, words }) => ({ id, title, words: words.map((w) => w.word).join("|") })) } : {}),
  };
}

/**
 * Only a course's outline: chapters and lessons with their titles, nothing inside a lesson. Enough to work out
 * the learner's path and today's lesson.
 */
export function outlineCourse(course: Course): Course {
  return {
    ...course,
    outcomes: [],
    audience: [],
    faqs: [],
    finalTest: undefined,
    selfStudy: undefined,
    wordBank: undefined,
    bank: undefined,
    modules: course.modules.map((m) => ({
      ...m,
      lessons: m.lessons.map((l) => ({ slug: l.slug, title: l.title, minutes: l.minutes, ...marksOf(l), steps: [] })),
    })),
  };
}

/**
 * What of a lesson's course goes to the page with the lesson: the outline, and which lessons have a video, for the
 * contents beside it. A level's test takes the words' spelling along: a pass says how many of them the learner met.
 * The lesson itself stands in it whole, as one object, which is written to the page once. With whole courses every
 * lesson was a page of 700 KB.
 */
export function aroundLesson(ctx: LessonContext): LessonContext {
  const { lesson } = ctx;
  const course = lesson.final ? { ...summarizeCourse(ctx.course), bank: undefined } : outlineCourse(ctx.course);
  const films = new Set(flattenLessons(ctx.course).flatMap((x) => (x.lesson.media?.kind === "youtube" ? [x.lesson.slug] : [])));
  const film = { media: { kind: "youtube" } as LessonMedia };
  const modules = course.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => (l.slug === lesson.slug ? lesson : { ...l, ...(films.has(l.slug) ? film : {}) })) }));
  return { ...ctx, course: { ...course, modules }, module: modules.find((m) => m.lessons.includes(lesson))! };
}

/** The open courses' outlines: what a practice page needs to say what comes next. */
export const openOutlines = (courses: readonly Course[]): Course[] => courses.filter((c) => c.status === "open").map(outlineCourse);

export async function getCourseSummaries(filter: CourseFilter = {}): Promise<Course[]> {
  return (await getCourses(filter)).map(summarizeCourse);
}

export async function getCourse(slug: string): Promise<Course | null> {
  return COURSES.find((c) => c.slug === slug) ?? null;
}

export async function getLesson(courseSlug: string, lessonSlug: string): Promise<LessonContext | null> {
  const course = await getCourse(courseSlug);
  if (!course) return null;
  const flat = flattenLessons(course);
  const index = flat.findIndex((x) => x.lesson.slug === lessonSlug);
  if (index === -1) return null;
  const ref = (i: number) => (flat[i] ? { slug: flat[i].lesson.slug, title: flat[i].lesson.title } : null);
  return {
    course,
    module: flat[index].module,
    // only the lesson being opened carries the meanings: the course travels to the page too (for the contents)
    lesson: lessonWithMeanings(flat[index].lesson),
    index,
    total: flat.length,
    prev: ref(index - 1),
    next: ref(index + 1),
  };
}

export async function getAllLessonParams(): Promise<{ course: string; lesson: string }[]> {
  return COURSES.filter((c) => c.status === "open").flatMap((c) => flattenLessons(c).map((x) => ({ course: c.slug, lesson: x.lesson.slug })));
}

export async function getPlacementTest(): Promise<PlacementQuestion[]> {
  return PLACEMENT_QUESTIONS;
}
