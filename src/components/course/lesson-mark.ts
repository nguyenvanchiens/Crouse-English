import { CheckCircle2, Crown, RotateCcw, type LucideIcon } from "lucide-react";
import { FINAL_PASS } from "@/content/review";
import type { Course, Lesson } from "@/content/types";
import { courseStanding, isCovered, isDone } from "@/lib/learn-path";
import type { ProgressState } from "@/lib/progress-core";

/** How a lesson stands, beside its title in a course's contents; null when it is still ahead. The same marks as on the path. */
export function lessonMark(state: ProgressState, course: Course, lesson: Lesson): { Icon: LucideIcon; tone: string; note: string } | null {
  if (lesson.final) {
    const { best, passed } = courseStanding(course, state);
    if (best === null) return null;
    return passed ? { Icon: Crown, tone: "text-tangerine-deep", note: `đạt ${best}%` } : { Icon: RotateCcw, tone: "text-ink-soft", note: `${best}%, cần ${FINAL_PASS}%` };
  }
  if (isDone(state, course, lesson)) return { Icon: Crown, tone: "text-tangerine-deep", note: "đã học đủ" };
  if (isCovered(state, course, lesson)) return { Icon: CheckCircle2, tone: "text-leaf", note: "đã qua" };
  return null;
}
