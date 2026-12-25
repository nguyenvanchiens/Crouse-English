import type { GrammarEntry } from "./grammar";
import type { Scene } from "./practice";
import { lessonKey, type ProgressState } from "./progress-core";

/** A passage of real people in the list of all of them (/nghe); made in real-index.ts, which is not for a page. */
export interface RealEntry extends Pick<GrammarEntry, "courseSlug" | "courseTitle" | "level" | "lessonSlug" | "lessonTitle">, Pick<Scene, "title" | "by"> {
  /** who speaks, each once */
  who: string[];
  seconds: number;
}

type Place = Pick<RealEntry, "courseSlug" | "lessonSlug">;

export const realHref = ({ courseSlug, lessonSlug }: Place): string => `/nghe/${courseSlug}/${lessonSlug}`;

/** "24 giây", "1 phút 3 giây". */
export function howLong(seconds: number): string {
  const all = Math.round(seconds);
  const [min, rest] = [Math.floor(all / 60), all % 60];
  return [min ? `${min} phút` : "", rest ? `${rest} giây` : ""].filter(Boolean).join(" ");
}

const marksAt = (state: ProgressState, { courseSlug, lessonSlug }: Place): readonly string[] => state.parts[lessonKey(courseSlug, lessonSlug)] ?? [];

/** Heard to its end: on its own page, or in its lesson. */
export const heardHere = (state: ProgressState, place: Place): boolean => marksAt(state, place).includes("heard:hear");

/** Its lines were seen: once it was heard, or in its lesson, where they can be read instead. */
export const linesSeen = (state: ProgressState, place: Place): boolean => heardHere(state, place) || marksAt(state, place).includes("hear");
