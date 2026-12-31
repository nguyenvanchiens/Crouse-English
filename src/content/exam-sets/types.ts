import type { Exercise, LectureBlock, Level } from "@/content/types";

/*
 * Practice for one kind of task of the real exams, which no lesson asks: how it goes, then a go at it. Written with
 * tools/exam-sets, a file a set in data/.
 */

/** A recording said by the synthetic voices; its name carries the start of its hash. `at`: when each line begins. */
export interface SetSound {
  hash: string;
  bytes: number;
  seconds: number;
  at: number[];
}

export interface HeardLine {
  /** who says it, as the exam names them: "Speaker 1", "Woman" */
  who?: string;
  voice: string;
  en: string;
  vi: string;
}

interface PartBase {
  /** in Vietnamese */
  title: string;
  /** what to do, in English as the exam says it */
  task: string;
}
/** Something heard with its lines hidden, and questions on it; `once`: the exam plays it once only. */
export interface ListenPart extends PartBase { kind: "listen"; once?: true; lines: HeardLine[]; items: Exercise[]; sound?: SetSound }
/** One text or several, and questions on them. A gap in a text is written "(1) ______". */
export interface ReadPart extends PartBase { kind: "read"; texts: { title?: string; paras: string[] }[]; gloss: Record<string, string>; items: Exercise[] }
/** Phrases to learn, then exercises on them, or exercises alone. */
export interface DrillPart extends PartBase { kind: "drill"; words?: { en: string; vi: string; ex: string }[]; items: Exercise[] }
/** A drawing of a lesson, by the lesson's slug, and what it shows, in English. */
export interface SetPicture {
  lesson: string;
  shows: string;
}
/** A long turn alone, by the clock, then the examiner's questions. */
export interface TalkPart extends PartBase {
  kind: "talk";
  pictures?: SetPicture[];
  hints: string[];
  /** minutes */
  talk: number;
  model: string[];
  checklist: string[];
  follow: { q: string; model: string }[];
  sound?: SetSound;
}
/** A talk with a partner whose lines are heard, up to a decision taken together. */
export interface DiscussPart extends PartBase {
  kind: "discuss";
  options: string[];
  /** `partner`: what they say; `you`: what to answer with, in Vietnamese; `model`: an answer that would do */
  turns: { partner: string; vi: string; you: string; model: string }[];
  voice: string;
  checklist: string[];
  sound?: SetSound;
}
/** A text to write from what the exam gives: notes, an advertisement, drawings. */
export interface WritePart extends PartBase {
  kind: "write";
  pictures?: SetPicture[];
  given?: { title?: string; lines: string[] }[];
  /** in Vietnamese: what to write, in one or two sentences */
  prompt: string;
  hints: string[];
  model: string;
  checklist: string[];
  minWords: number;
}
export type SetPart = ListenPart | ReadPart | DrillPart | TalkPart | DiscussPart | WritePart;

export interface ExamSet {
  slug: string;
  level: Level;
  /** in Vietnamese */
  vi: string;
  lead: string;
  how: { title: string; blocks: LectureBlock[] };
  parts: SetPart[];
}
