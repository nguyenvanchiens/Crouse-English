import type { LessonPart, Level } from "../types";

/*
 * The free mock exams of telc, one for each level, for a learner to sit at home: what each part asks, on which page, for
 * how long and for how many points, by the exam's own booklet. Nothing of their texts is copied here: they are telc's.
 */

/** Something to mark: so many answers right, each worth so many points. `levels`: words for 0, 1, 2… where there is nothing to count. */
export interface MockMark {
  id: string;
  label: string;
  of: number;
  each: number;
  levels?: readonly string[];
  /** the points of each of the `levels`, where the exam does not go up in even steps; the last is `of` times `each` */
  worth?: readonly number[];
}

export type MockSkillId = "words" | "listening" | "replies" | "reading" | "writing" | "speaking";
export interface MockSkill {
  id: MockSkillId;
  /** the name in the booklet, and in Vietnamese */
  en: string;
  name: string;
  pages: string;
  minutes: string;
  todo: string;
  marks: readonly MockMark[];
  /** what to go over when it is weak: some words, and parts of lessons of the level */
  again: string;
  lessons: readonly (readonly [lesson: string, part: LessonPart])[];
}

export interface MockExam {
  level: Level;
  /** its own page, with the button that gives the booklet and the recording in one file */
  page: string;
  /** all of it, in words: "khoảng một tiếng rưỡi" */
  lasts: string;
  /** the ZIP: how big, and the pages to leave closed until the marking */
  file: { mb: number; closed: string };
  skills: readonly MockSkill[];
  /** the points to pass; `name` where parts of the exam are passed each on its own: "phần nói" */
  pass: readonly { skills: readonly MockSkillId[]; need: number; name?: string }[];
  /** how the learner marks it */
  marking: string;
  /** words of its instructions that the site does not teach up to this level */
  words: readonly (readonly [en: string, vi: string])[];
}

/** The button on every one of telc's pages. */
export const MOCK_BUTTON = "Download Mock Examination";
