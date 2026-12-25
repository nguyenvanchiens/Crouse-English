import type { Scene } from "@/lib/practice";
import type { Face } from "@/lib/scene-faces";
import type { Course } from "../types";
import briefs from "./briefs.json";
import cast from "./cast.json";
import icons from "./icons.json";
import scenes from "./scenes.json";

/*
 * The pictures of the lessons, drawn with Meta AI from the words in tools/pictures/prompts.py and cut by cut.py there,
 * which writes both tables: files under public/du-lieu/tranh/ with their content's hash in their name. A lesson that is
 * not here has none, and every screen does without.
 */

/** The scene of a lesson's conversation, 16:9. */
export const scenePicture = (lesson: string): string | null => (scenes as Record<string, string>)[lesson] ?? null;

/** The lesson a drawing or a recording is of: its file is named after it. */
const lessonOf = (file: string): string => /([^/.]+)\.[^/]+$/.exec(file)?.[1].replace(/^(hoi-thoai|voa)-/, "") ?? "";

/** Who is where in the drawing of a conversation, from left to right. */
export const facesIn = (picture: string | undefined): readonly Face[] => (cast as Record<string, Face[]>)[lessonOf(picture ?? "")] ?? [];

/** `talk`, `hear` (real people, where a lesson has them): who and where, in a few words, to stand over a question. `note`: something to know about its lines. */
interface Brief {
  talk: string;
  hear?: string;
  note?: string;
}
const briefOf = ({ sound }: Pick<Scene, "sound">): Brief | undefined => (briefs as Record<string, Brief>)[lessonOf(sound?.src ?? "")];

/** What a short session says before a scene, or before a piece of it; the full lesson has the longer text. */
export const sceneIntro = (scene: Scene): string => briefOf(scene)?.[scene.real ? "hear" : "talk"] ?? scene.context;
/** What to know about the lines of a conversation. */
export const sceneNote = (scene: Scene): string | null => (scene.real ? null : (briefOf(scene)?.note ?? null));

/** Where a small drawing is: one picture holds many, in rows of `cols` squares. */
export interface Sprite {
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

function iconOn(page: string, name: string): Sprite | null {
  const sheet = (icons as Record<string, IconSheet>)[page];
  const at = sheet?.of.indexOf(name) ?? -1;
  return at < 0 ? null : { src: sheet.src, cols: sheet.cols, rows: sheet.rows, at };
}

/** The reviews of all courses share one, and so do their final tests. */
export function lessonIcon(course: string, lesson: string): Sprite | null {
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
export const partIcon = (part: string): Sprite | null => iconOn("chung", part);
