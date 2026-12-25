import type { Course } from "../types";
import icons from "./icons.json";
import scenes from "./scenes.json";

/*
 * The pictures of the lessons, drawn with Meta AI from the words in tools/pictures/prompts.py and cut by cut.py there,
 * which writes both tables: files under public/du-lieu/tranh/ with their content's hash in their name. A lesson that is
 * not here has none, and every screen does without.
 */

/** The scene of a lesson's conversation, 16:9. */
export const scenePicture = (lesson: string): string | null => (scenes as Record<string, string>)[lesson] ?? null;

/** Where a lesson's icon is: one picture holds all of a course, in rows of `cols` squares. */
export interface LessonIcon {
  src: string;
  cols: number;
  rows: number;
  /** its square, counted from 0, row after row */
  at: number;
}

interface IconSheet {
  src: string;
  cols: number;
  rows: number;
  /** the lessons' slugs in the order of the squares */
  of: string[];
}

function iconOn(page: string, name: string): LessonIcon | null {
  const sheet = (icons as Record<string, IconSheet>)[page];
  const at = sheet?.of.indexOf(name) ?? -1;
  return at < 0 ? null : { src: sheet.src, cols: sheet.cols, rows: sheet.rows, at };
}

/** The reviews of all courses share one, and so do their final tests. */
export function lessonIcon(course: string, lesson: string): LessonIcon | null {
  if (lesson.startsWith("on-tap-chuong-")) return iconOn("chung", "review");
  if (lesson === "kiem-tra-cuoi-khoa") return iconOn("chung", "final");
  return iconOn(course, lesson);
}

/** Every picture of the home page on the day of a lesson and on the next: its course's icons, the shared ones, the two scenes. */
export function homePictures(course: Course, lesson: string | null): string[] {
  const lessons = course.modules.flatMap((m) => m.lessons.map((l) => l.slug));
  const sheets = [course.slug, "chung"].map((page) => (icons as Record<string, IconSheet>)[page]?.src);
  const at = lesson === null ? -1 : lessons.indexOf(lesson);
  const scenesOf = at < 0 ? [] : lessons.slice(at, at + 2).map(scenePicture);
  return [...sheets, ...scenesOf].filter((src) => typeof src === "string");
}

/** The icon of a part of a lesson (lib/part-marks). */
export const partIcon = (part: string): LessonIcon | null => iconOn("chung", part);
