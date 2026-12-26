import type { Exercise } from "@/content/types";
import type { Cut, Item, Scene } from "./practice";

/*
 * How long the screens of a session take, in seconds: the one table for what fits in a session, for the minutes the
 * site names, and for the made-up learners of tools/learner-sim. Measured on the site's own screens and recordings;
 * for reading and writing, the pace of the level.
 */

/** A session is about five minutes long, its end screens with it. */
export const SESSION_SECONDS = 300;
export const END_SECONDS = 16;

const count = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
/** Seconds a word. A beginner reads a hundred words in 66 seconds, and writes ten in a minute. */
export interface Pace {
  read: number;
  write: number;
}
const BEGINNER: Pace = { read: 0.66, write: 6 };
/**
 * From B1 on, by level: 109, 125 and 143 words read in a minute. No study found gives it by level. Native speakers
 * read 238; of students after six years of English, those who understood what they read 139, the others 61 (Hirai
 * 1999, in Brysbaert 2019). So these are careful guesses.
 */
export const PACES: Partial<Record<string, Pace>> = {
  B1: { read: 0.55, write: 5.5 },
  B2: { read: 0.48, write: 5 },
  C1: { read: 0.42, write: 4.7 },
};
/** The device's voice: a pause, then about two words a second. */
const spoken = (text: string) => 0.7 + count(text) * 0.45;
/** To press the button, and what follows the last word. */
const PRESS = 4;

/** How long some lines of a scene are heard for. */
export function heardFor(scene: Scene, from = 0, to = scene.lines.length): number {
  const times = scene.sound?.times;
  if (times) return times[to - 1][1] - times[from][0];
  return scene.lines.slice(from, to).reduce((n, l) => n + spoken(l.en), 0);
}

function exerciseSeconds(x: Exercise, sound?: Cut): number {
  switch (x.kind) {
    case "multiple-choice":
    case "fill-blank":
      return 13;
    case "reorder":
    case "correct":
      return 19;
    case "listen-choose":
      return PRESS + (sound ? sound.to - sound.from : spoken(x.audioText)) + 11;
  }
}

export function secondsOf(item: Item): number {
  switch (item.kind) {
    case "teach":
      return 10;
    case "tip":
      return 29;
    case "meaning":
    case "recall":
    case "listen":
    case "hear":
      return 11;
    case "pairs":
      return 5 * item.pairs.length;
    case "spell":
    case "gap":
      return 13;
    case "build":
      return 16;
    case "speak":
      return 19;
    case "exercise":
      return exerciseSeconds(item.exercise, item.sound);
    case "scene":
      return (item.again ? 0 : PRESS + heardFor(item.scene, item.from, item.to)) + 10;
    case "lines":
      return PRESS + heardFor(item.scene);
    case "text":
      return count(item.text.paragraphs.join(" ")) * (item.text.pace ?? BEGINNER).read;
    case "reading":
      return 14;
    case "ask":
      return 20;
    case "frame":
      return 10 + count(item.frame.sample) * BEGINNER.write;
    case "compose": {
      // most write more than they must, and less than the message shown afterwards
      const { write, pace = BEGINNER } = item.own;
      return "model" in write ? 10 + ((write.minWords + count(write.model)) / 2) * pace.write : 0;
    }
    case "compare":
      return 20;
    case "tell":
      return 20;
  }
}

/** A whole session. */
export const sessionSeconds = (items: readonly Item[]): number => items.reduce((n, x) => n + secondsOf(x), END_SECONDS);
