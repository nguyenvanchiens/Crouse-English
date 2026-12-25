import { FINAL_PASS } from "@/content/review";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { courseStanding, stepAfter, studyStep, type PathChapter, type PathNode, type StudyStep } from "./learn-path";
import { leftNames } from "./part-text";
import { partsDone, partToDo, partToOpen } from "./parts";
import { applySkipRest, type ProgressState } from "./progress-core";
import { lessonStatus } from "./step-text";

/*
 * What the course's path says of its lessons, how each one looks there, and what its panel offers: the part its main
 * button leads to, and leaving the rest of a lesson that is behind the learner.
 */

/** How far a lesson is, in its panel. */
export function nodeStatus(state: ProgressState, course: Course, n: PathNode): string {
  if (n.kind === "final") return n.best === null ? "Chưa làm" : n.covered ? `Đạt ${n.best}%` : `${n.best}%, cần ${FINAL_PASS}%`;
  if (n.extra && !n.covered) return "Bài mới thêm";
  // a weak chapter, behind the learner already
  if (n.current && n.covered && n.kind === "review") return "Ôn rồi làm lại bài kiểm tra";
  if (n.current && n.practice === 0 && !n.covered) return "Bài hôm nay";
  return lessonStatus(state, course, n.lesson);
}

export interface NodeLook {
  /** the colour of its button: what to study next, done in full, behind the learner, begun, a test not passed, still to come */
  tone: "now" | "full" | "covered" | "begun" | "test" | "ahead";
  /** at its corner: a crown once done in full, a tick once behind the learner */
  sign: "crown" | "tick" | null;
}

export function nodeLook(n: PathNode): NodeLook {
  // a test is "done" once it was taken: only a pass counts
  const full = n.covered && n.done;
  return {
    tone: n.current ? "now" : full ? "full" : n.covered ? "covered" : n.kind === "final" ? "test" : n.practice > 0 ? "begun" : "ahead",
    sign: full ? "crown" : n.covered ? "tick" : null,
  };
}

/** The part the main button of a lesson's panel leads to: what the learner's next step (`step`) asks of it, else the one it opens on; null for a whole practice. */
export const nodePart = (state: ProgressState, course: Course, lesson: Lesson, step: StudyStep | null): LessonPart | null =>
  (step?.kind === "lesson" && step.lesson.slug === lesson.slug ? step.part : undefined) ?? partToOpen(state, course, lesson);

/** Over the lesson that is next. */
export function startText(state: ProgressState, course: Course, n: PathNode): string {
  const begun = n.lesson.parts ? partsDone(state, course, n.lesson).size > 0 : n.practice > 0 && !n.covered;
  return begun ? "Học tiếp" : "Bắt đầu";
}

/** Whether to offer leaving the rest of a lesson: once it is behind the learner, while the main button still leads into it, today or in its turn. */
export const mayLeave = (state: ProgressState, course: Course, n: PathNode): boolean =>
  n.covered && !n.extra && !courseStanding(course, state).passed && partToDo(state, course, n.lesson) !== null;

/** Asked before it is left. */
export const leaveQuestion = (state: ProgressState, course: Course, lesson: Lesson): string => `Bài này còn: ${leftNames(state, course, lesson)}. Vẫn sang bài sau?`;

/** The lesson to go on with once the rest of `n` is left: the learner's next step, or what follows a lesson that was done ahead of its turn. */
export function afterLeaving(state: ProgressState, course: Course, n: PathNode): Lesson | null {
  const left = applySkipRest(state, course.slug, n.lesson.slug);
  const step = n.current ? studyStep([course], left) : stepAfter(course, n.lesson, left);
  return step && step.kind !== "done" ? step.lesson : null;
}

/** The lessons of a chapter behind the learner, of those asked of them. */
export function chapterCount({ nodes, covered }: PathChapter): { covered: number; total: number; passed: boolean } {
  const total = nodes.filter((n) => !n.extra).length;
  return { covered, total, passed: covered === total };
}
