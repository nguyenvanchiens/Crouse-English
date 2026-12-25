import { FINAL_PASS } from "@/content/review";
import type { Course, Level } from "@/content/types";
import { finalQuestions } from "./final-test";
import { lessonHref, lessonsOf } from "./learn-path";
import { lessonKey, type ProgressState } from "./progress-core";
import { levelName } from "./step-text";

/* The page of all tests: the one at the end of each course, and the reviews of its chapters. */

export interface CourseExam {
  course: string;
  /** "A1"; "Phát âm" for the pronunciation course */
  name: string;
  /** the colour it stands on; null for the pronunciation course, which is beside the levels */
  level: Level | null;
  href: string;
  /** the test in its course */
  slug: string;
  /** "40 câu, khoảng 25 phút" */
  size: string;
  reviews: { number: number; title: string; href: string }[];
}

/** The tests of the open courses: the levels in their order, then the pronunciation course. */
export function courseExams(courses: readonly Course[]): CourseExam[] {
  const open = courses.filter((c) => c.status === "open");
  const levels = open.filter((c) => c.goal === "lo-trinh").sort((a, b) => a.level.localeCompare(b.level));
  return [...levels, ...open.filter((c) => c.goal === "phat-am")].flatMap((c) => {
    const test = lessonsOf(c).find((l) => l.final);
    if (!test) return [];
    return [
      {
        course: c.slug,
        name: levelName(c),
        level: c.goal === "phat-am" ? null : c.level,
        href: lessonHref(c.slug, test.slug),
        slug: test.slug,
        size: `${finalQuestions(c)} câu, khoảng ${test.minutes} phút`,
        reviews: c.modules.flatMap((m, i) => m.lessons.filter((l) => l.review).map((l) => ({ number: i + 1, title: m.title, href: lessonHref(c.slug, l.slug) }))),
      },
    ];
  });
}

/** How the learner did in a course's test, by their best score; null when they never took it. */
export function examResult(state: ProgressState, { course, slug }: Pick<CourseExam, "course" | "slug">): { passed: boolean; text: string } | null {
  const best = state.lessons[lessonKey(course, slug)]?.score ?? null;
  if (best === null) return null;
  const passed = best >= FINAL_PASS;
  return { passed, text: passed ? `Đạt ${best}%` : `${best}%, cần ${FINAL_PASS}%` };
}
