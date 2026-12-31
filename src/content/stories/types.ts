import type { Exercise, LectureBlock, Level, TaskStep } from "@/content/types";

/** Who wrote and who reads a story: people of the Voice of America or of LibriVox, or the course itself with a machine's voice. */
export type StorySource =
  | { kind: "voa"; url: string; by?: string }
  | { kind: "original"; by: string; reader: string; url: string }
  | { kind: "own" };

/** A question on the story, in English as in an exam; `para`: the paragraph that answers it. */
export interface StoryAsk {
  q: string;
  options: string[];
  answer: number;
  explain: string;
  para: number;
}

/**
 * A story to read and hear, longer than any text of the lessons, with one point of the language that no lesson of its
 * level teaches. Made with tools/stories.
 */
export interface Story {
  slug: string;
  level: Level;
  title: string;
  /** the title in Vietnamese */
  vi: string;
  /** what it is about, in Vietnamese, without giving the end away */
  lead: string;
  source: StorySource;
  paras: { en: string; vi: string }[];
  /** the second each paragraph begins at in the recording */
  at: number[];
  seconds: number;
  /** the start of the recording's hash, which stands in its name: a new recording has a new one; and its size */
  sound: string;
  bytes: number;
  /** words and phrases as they stand in the text, with what they mean there */
  gloss: Record<string, string>;
  asks: StoryAsk[];
  /** words and phrases worth keeping: what they mean, and the sentence of the story */
  words: { en: string; vi: string; ex: string }[];
  point: { title: string; blocks: LectureBlock[] };
  drill: Exercise[];
  retell: Omit<TaskStep, "type">;
}
