import type { Course, Lesson, Step } from "@/content/types";
import { courseStanding, isCovered } from "./learn-path";
import type { ProgressState } from "./progress-core";

/*
 * The steps of a full lesson: which of them can be opened, which one its address asks for, and where its main button
 * leads. In order for a lesson that is new; in any order once it is behind the learner. It is done in full with every
 * step done, whatever their order: full lessons earn the certificate.
 */

/** The steps an address can ask for (`?buoc=`): the end of a lesson's short sessions leads to them. */
const ASKED: Record<string, Step["type"]> = { "hoi-thoai": "dialogue", "bai-doc": "reading" };

/** Whether a lesson's steps open in any order: it is passed, or its whole level is. */
export const stepsOpen = (state: ProgressState, course: Course, lesson: Lesson): boolean =>
  isCovered(state, course, lesson) || courseStanding(course, state).passed;

/** Whether step `k` can be opened. */
export const canOpen = (completed: boolean[], k: number, open: boolean): boolean => open || k === 0 || completed[k - 1];

/** The step its address asks for; null when it names none of the lesson, or when the steps are still taken in order. */
export function askedStep(steps: Step[], asked: string | null, open: boolean): number | null {
  const at = open && asked !== null ? steps.findIndex((s) => s.type === ASKED[asked]) : -1;
  return at >= 0 ? at : null;
}

/**
 * Where the main button leads from step `at`: to a step, or out of the finished lesson; null while step `at` has to be
 * done first. With the steps open it goes by those not done yet, and past the last one back to the first of them.
 */
export function onward(completed: boolean[], at: number, open: boolean): number | "finish" | null {
  if (!open && !completed[at]) return null;
  if (!open && at < completed.length - 1) return at + 1;
  const missing = completed.flatMap((done, k) => (done || k === at ? [] : [k]));
  if (missing.length > 0) return missing.find((k) => k > at) ?? missing[0];
  return completed[at] ? "finish" : null;
}
