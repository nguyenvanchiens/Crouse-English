import type { LessonPart } from "@/content/types";

/*
 * What the short sessions of a lesson leave behind, as marks that are only ever added:
 *   "words" "talk" "hear" "read" "own"   the part was done
 *   "heard:talk" "heard:hear"            its conversation, its real people, were played to the end
 *   "said" "wrote"                       the learner said, and wrote, their own sentences
 *   "later:own"                          the part was put aside
 *   "again:talk"                         a part was offered once more, before its chapter is gone over
 *   "skip"                               the learner left the rest of the lesson
 */

export const PARTS: readonly LessonPart[] = ["words", "talk", "hear", "read", "own"];

/** What a part leaves when it was done as it is meant to be. */
export const MARKS_OF: Record<LessonPart, readonly string[]> = { words: [], talk: ["heard:talk"], hear: ["heard:hear"], read: [], own: ["said", "wrote"] };

/** The parts to offer once more: put aside, not played to the end, not said or not written; each only once. */
export function lacking(marks: readonly string[]): LessonPart[] {
  if (marks.includes("skip")) return [];
  return PARTS.filter((p) => !marks.includes(`again:${p}`) && (marks.includes(p) ? MARKS_OF[p].some((m) => !marks.includes(m)) : marks.includes(`later:${p}`)));
}

const add = (marks: readonly string[], more: readonly string[]): string[] => [...new Set([...marks, ...more])];

/** The marks once a part was done, with what it left (`more`). */
export const withPart = (marks: readonly string[], part: LessonPart, more: readonly string[] = []): string[] =>
  add(marks, [part, ...more, ...(lacking(marks).includes(part) ? [`again:${part}`] : [])]);

/** The marks once a part was put aside: a second time, it is not offered again. */
export const withLater = (marks: readonly string[], part: LessonPart): string[] => add(marks, [marks.includes(part) || marks.includes(`later:${part}`) ? `again:${part}` : `later:${part}`]);

export const withSkip = (marks: readonly string[]): string[] => add(marks, ["skip"]);

/** The parts that teach words. */
const TEACHING: readonly LessonPart[] = ["words", "talk", "hear", "read"];
/** Whether none of a lesson's parts that teach words is still to come, by its marks alone. */
export const taughtThrough = (marks: readonly string[]): boolean => marks.includes("skip") || TEACHING.every((p) => marks.includes(p) || marks.includes(`later:${p}`));
