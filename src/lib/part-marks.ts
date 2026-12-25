import type { Lesson, LessonPart } from "@/content/types";

/*
 * What the short sessions of a lesson leave behind, as marks that are only ever added:
 *   "words" "talk" "hear" "drill" "read" "own"   the part was done
 *   "heard:talk" "heard:hear"                    its conversation, its real people, were played to the end
 *   "said" "wrote"                               the learner said, and wrote, their own sentences
 *   "later:own"                                  the part was put aside
 *   "again:talk"                                 a part was offered once more, before its chapter is gone over
 *   "skip"                                       the learner left the rest of the lesson
 */

/** Every kind of part, in the order a lesson has them. */
export const PARTS: readonly LessonPart[] = ["words", "talk", "hear", "drill", "read", "own"];

/** The courses whose lessons are learned part by part, in the order they became so, and what each of their lessons has. */
export const COURSE_PARTS: Readonly<Record<string, readonly LessonPart[]>> = {
  "tieng-anh-a1": ["words", "talk", "hear", "read", "own"],
  "tieng-anh-a2": ["words", "talk", "drill", "read", "own"],
  "tieng-anh-b1": ["words", "talk", "drill", "read", "own"],
  "tieng-anh-b2": ["words", "talk", "drill", "read", "own"],
  "tieng-anh-c1": ["words", "talk", "drill", "read", "own"],
  "phat-am-ipa": ["words", "talk", "drill", "read", "own"],
};

/**
 * The courses that changed once people had begun them, in the order they did: their lessons got parts, or one was added
 * (Lesson.late). What was behind a learner then is remembered (see parseState). A course that changed again has a second
 * entry, with what changed after a "#": the first alone says that its learner has not been here since.
 */
export const CHANGED_COURSES: readonly string[] = ["tieng-anh-a1", "tieng-anh-a2", "tieng-anh-b1", "tieng-anh-b1#parts", "tieng-anh-b2", "tieng-anh-c1", "phat-am-ipa"];

/** The course an entry of CHANGED_COURSES is about. */
export const courseChanged = (change: string): string => change.split("#")[0];

/** The parts of a lesson; none for one that is practised as a whole. */
export const partsOf = ({ parts }: Pick<Lesson, "parts">): readonly LessonPart[] => (parts ? PARTS.filter((p) => p === "words" || parts[p] !== undefined) : []);

/** What a part leaves when it was done as it is meant to be. */
export const MARKS_OF: Record<LessonPart, readonly string[]> = { words: [], talk: ["heard:talk"], hear: ["heard:hear"], drill: [], read: [], own: ["said", "wrote"] };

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

/** Whether none of a lesson's `parts` that teach words is still to come, by its marks alone: all teach some but the learner's own sentences. */
export const taughtThrough = (marks: readonly string[], parts: readonly LessonPart[]): boolean =>
  marks.includes("skip") || parts.every((p) => p === "own" || marks.includes(p) || marks.includes(`later:${p}`));
