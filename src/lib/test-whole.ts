import type { Course } from "@/content/types";

/**
 * A course as it is when its lessons are practised as a whole: for the tests of what the site does with such a course.
 * Of those on the way from A1 to C1 none is left; the pronunciation course is one, and any new course begins as one.
 */
export const asWhole = (course: Course): Course => ({
  ...course,
  modules: course.modules.map((m) => ({
    ...m,
    lessons: m.lessons.map((l) => {
      const whole = { ...l };
      delete whole.parts;
      delete whole.extras;
      return whole;
    }),
  })),
});
