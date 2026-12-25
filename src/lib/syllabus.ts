import type { Course } from "@/content/types";
import { studyStep } from "./learn-path";
import type { ProgressState } from "./progress-core";

/**
 * Where a course's contents open, by id and slug: the chapter and the lesson its main button leads to. Neither once
 * nothing is left to do; the first chapter alone in a course that is not open yet.
 */
export function placeIn(course: Course, state: ProgressState): { chapter: string | null; lesson: string | null } {
  const step = studyStep([course], state);
  if (!step) return { chapter: course.modules[0]?.id ?? null, lesson: null };
  if (step.kind === "done") return { chapter: null, lesson: null };
  const { slug } = step.lesson;
  return { chapter: course.modules.find((m) => m.lessons.some((l) => l.slug === slug))?.id ?? null, lesson: slug };
}
