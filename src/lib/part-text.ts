import type { Course, Lesson, LessonPart, Level } from "@/content/types";
import { lessonsOf } from "./learn-path";
import { MARKS_OF } from "./part-marks";
import { partsDone, partsOf, partToOpen } from "./parts";
import { lessonKey, marksOf, type ProgressState } from "./progress-core";

/*
 * What the short sessions of a lesson are called, how far they are and what each adds to: one wording for the card of
 * today's lesson, the path, the end of a session and what comes tomorrow.
 */

/** What a short session is said to take, on everything that opens one. */
export const SHORT = "5 phút";

/** The same for one part of a lesson: from B2 on the texts and the messages are longer. */
export const partTime = (level: Level, part: LessonPart): string => ((level === "B2" || level === "C1") && (part === "read" || part === "own") ? "6–7 phút" : SHORT);

export const PART_NAMES: Record<LessonPart, string> = { words: "Từ mới", talk: "Hội thoại", hear: "Nghe người thật", drill: "Luyện câu", read: "Bài đọc", own: "Nói và viết" };

/** Its place among those its lesson has, from 1. */
export const partNumber = (lesson: Lesson, part: LessonPart): number => partsOf(lesson).indexOf(part) + 1;

export const partName = (lesson: Lesson, part: LessonPart): string => `Phần ${partNumber(lesson, part)}/${partsOf(lesson).length}: ${PART_NAMES[part]}`;

/** The title of a part's text; the words have none. */
export const textOf = (lesson: Lesson, part: LessonPart): string | null => (part === "words" ? null : (lesson.parts?.[part] ?? null));

export interface PartMark {
  part: LessonPart;
  /** its place among them, from 1 */
  n: number;
  name: string;
  title: string | null;
  state: "done" | "now" | "ahead";
}

/** The parts of a lesson in their order, `now` being the next one or the one a screen is about; empty for a lesson that has none. */
export function partMarks(state: ProgressState, course: Course, lesson: Lesson, now: LessonPart | null = partToOpen(state, course, lesson)): PartMark[] {
  const done = partsDone(state, course, lesson);
  return partsOf(lesson).map((part, i) => ({ part, n: i + 1, name: PART_NAMES[part], title: textOf(lesson, part), state: part === now ? "now" : done.has(part) ? "done" : "ahead" }));
}

/** The parts a lesson still has, inside a sentence: "bài đọc, nói và viết". */
export const leftNames = (state: ProgressState, course: Course, lesson: Lesson): string =>
  partMarks(state, course, lesson, null)
    .filter((m) => m.state !== "done")
    .map((m) => m.name.toLowerCase())
    .join(", ");

const GREW: Record<Exclude<LessonPart, "words">, string> = {
  talk: "Hội thoại đã nghe",
  hear: "Đoạn người thật đã nghe",
  drill: "Điểm ngữ pháp đã luyện",
  read: "Bài đọc đã xong",
  own: "Lần tự nói, tự viết",
};

/** What a part just done adds to, over the whole course; null when nothing was heard, said or written in it. */
export function grewLine(state: ProgressState, course: Course, lesson: Lesson, part: LessonPart): string | null {
  if (part === "words") return `Vốn từ của bạn: ${Object.keys(state.srs).length} từ`;
  const marks = MARKS_OF[part];
  const counts = (l: Lesson) => {
    const left = state.parts[lessonKey(course.slug, l.slug)] ?? [];
    return left.includes(part) && (marks.length === 0 || marks.some((m) => left.includes(m)));
  };
  const lessons = lessonsOf(course).filter((l) => partsOf(l).includes(part));
  return counts(lesson) ? `${GREW[part]}: ${lessons.filter(counts).length}/${lessons.length}` : null;
}

/** What the end of a part's session says first, and under it: that a lesson now has all of them, by the progress `before` and `after`. */
export function partEnd(before: ProgressState, after: ProgressState, course: Course, lesson: Lesson, part: LessonPart, perfect: boolean): { title: string; under: string } {
  const all = partToOpen(before, course, lesson) !== null && partToOpen(after, course, lesson) === null;
  const of = partsOf(lesson).length;
  const which = all ? `Đủ ${of} phần` : `Xong phần ${partNumber(lesson, part)}/${of}`;
  return perfect ? { title: "Không sai câu nào!", under: `${which} của bài ${lesson.title}` } : { title: `${which}!`, under: lesson.title };
}

/** Whether a lesson's conversation, or its real people, was gone through without its sound ever played to the end. */
export function onlyRead(state: ProgressState, course: Course, lesson: Lesson, part: LessonPart): boolean {
  const marks = state.parts[lessonKey(course.slug, lesson.slug)] ?? [];
  return (part === "talk" || part === "hear") && marks.includes(part) && !MARKS_OF[part].some((m) => marks.includes(m));
}

/** What the full lesson says of its short sessions, to who did some of them; null when there is nothing to say. */
export function practisedLine(state: ProgressState, course: Course, lesson: Lesson): string | null {
  const parts = partsOf(lesson);
  if (parts.length === 0) return null;
  const key = lessonKey(course.slug, lesson.slug);
  const n = state.practiced[key]?.n ?? 0;
  const marks = marksOf(state, key);
  const done = parts.filter((p) => marks.includes(p)).length;
  // a session is one part at most: the real people may have been heard in the full lesson itself
  return n > 0 ? `Bạn đã làm ${Math.min(n, done)}/${parts.length} phần của bài này trong Luyện nhanh.` : null;
}

/** A lesson studied next, and the part of it. */
export interface Coming {
  title: string;
  part: LessonPart | null;
  /** its place among the lesson's */
  n: number;
  /** the title of that part's text */
  text: string | null;
  /** the lesson just practised */
  same: boolean;
}

/** `part` of a lesson, or the whole of it, as what is studied next; `same`: it is the lesson just practised. */
export const comingOf = (lesson: Lesson, part: LessonPart | null, same: boolean): Coming => ({
  title: lesson.title,
  part,
  n: part ? partNumber(lesson, part) : 0,
  text: part && textOf(lesson, part),
  same,
});

/** What is studied next, in a line: a part under way by its text, a lesson not begun by its title. */
export function comingText({ title, part, n, text, same }: Coming, afterReview = false): { lead: string; title: string } {
  if (part === null || text === null) return { lead: afterReview ? "Rồi tới bài" : "Bài tiếp", title };
  const which = same ? `, ${PART_NAMES[part].toLowerCase()}` : ` của bài ${title}`;
  return { lead: `${afterReview ? "Rồi tới phần" : "Phần"} ${n}${which}`, title: text };
}
