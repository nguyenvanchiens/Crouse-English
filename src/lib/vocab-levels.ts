import type { Course } from "@/content/types";
import { courseStanding, currentLevel, hasBegun } from "./learn-path";
import type { ProgressState } from "./progress-core";

/** The levels in the order of the page: the learner's own first, once a lesson or a test has told which it is; the others as they came. */
export function ownLevelFirst<T extends { course: Course }>(levels: T[], state: ProgressState): (T & { own: boolean })[] {
  const courses = levels.map((l) => l.course);
  const told = state.placement !== null || courses.some((c) => hasBegun(c, state) || courseStanding(c, state).passed);
  const mine = told ? currentLevel(courses, state)?.slug : undefined;
  const marked = levels.map((l) => ({ ...l, own: l.course.slug === mine }));
  return [...marked.filter((l) => l.own), ...marked.filter((l) => !l.own)];
}
