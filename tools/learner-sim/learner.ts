import type { Course, LessonPart, Level } from "@/content/types";
import { isWritten, type OwnText } from "@/lib/own-text";
import { heardWhole, isRetry, isScored, retriesOf, withAgain, type Answer, type Item, type Outcome, type PracticePack } from "@/lib/practice";
import { lessonKey, type ProgressState } from "@/lib/progress-core";
import type { Rng } from "@/lib/test-draw";

/*
 * A made-up learner: how often they come, what they do with the lessons, and what they answer. The answers come from a
 * forgetting curve: a word is remembered for a while (`half` days to a half chance), longer each time it is recalled,
 * the more so the closer it was to being lost.
 */

export interface Learner {
  /** quick sessions a day, taken from the home page's main button */
  sessions: number | ((day: number) => number);
  /** and another review after them, for as long as one is offered */
  extra?: boolean;
  /** goes past every second review put first, straight to what comes after it */
  skips?: boolean;
  /** does a lesson in full that day, before its quick sessions */
  full?: (day: number) => boolean;
  /** never practises a lesson: does it in full wherever the home page offers a quick session of it */
  inFull?: boolean;
  /** days with nothing at all */
  away?: (day: number) => boolean;
  /** chance to get an exercise or a test question right */
  right?: number;
  /** days until a word just met has a half chance to be recalled, and how much longer after each recall */
  half?: number;
  gain?: number;
  /** adds the first word-bank topic of the course that day */
  topicOn?: number;
  /** of the new words offered, the share they know already and tap away */
  knows?: number;
  /** adds a word of their own every so many days */
  ownEvery?: number;
  /** never right, whatever it knows */
  hopeless?: boolean;
  /** what a lesson learned part by part asks for, each done in this share of the sessions, all of them by default: plays what is heard to its end; says, and writes, their own sentences */
  hears?: number;
  says?: number;
  writes?: number;
  /** and what it leaves to the learner, none of them by default: puts the last part aside when it comes next, leaves the rest of a lesson that is behind them, opens another part than the one that comes next */
  later?: number;
  leaves?: number;
  wanders?: number;
  /** the progress they come with, and how many days ago they last studied */
  start?: (courses: Course[]) => ProgressState;
  since?: number;
  /** they know the words they come with as well as their cards say; if not, little better than new ones */
  firm?: true;
  /** the level they learn, whose test ends their story; A1 if not said */
  level?: Level;
}

/** A practice page as it was opened: a lesson's whole session or one of its parts, or a review of everything learned (no pack). */
export interface Place {
  pack: PracticePack | null;
  part: LessonPart | null;
}

/** A session played to its end. */
export interface Played {
  /** every screen of it, with the questions that came back */
  screens: Item[];
  outcomes: Outcome[];
  /** what a part leaves besides being done (see lib/part-marks) */
  marks: string[];
}

const GUESS = 0.25;
const SLIP = 0.05;
/** Of the exercises a learner would get wrong, how many go right once they were shown the answer. */
const LEARNED = 0.5;

export function mindOf({ right = 0.85, half = 1.3, gain = 2.1, hopeless = false, hears = 1, says = 1, writes = 1, firm }: Learner, rng: Rng) {
  const memory = new Map<string, { half: number; at: number }>();
  /** what they wrote about themselves, kept on their device */
  const written = new Map<string, OwnText>();

  const recall = (key: string, day: number) => {
    const m = memory.get(key);
    return m ? 2 ** (-(day - m.at) / m.half) : 0;
  };
  const study = (key: string, day: number) => {
    if (!memory.has(key)) memory.set(key, { half, at: day });
    else memory.get(key)!.at = day;
  };
  const askWord = (key: string, day: number): boolean => {
    const p = recall(key, day);
    const ok = !hopeless && rng() < (p + (1 - p) * GUESS) * (1 - SLIP);
    const m = memory.get(key) ?? { half, at: day };
    if (day > m.at) memory.set(key, { half: rng() < p ? m.half * (gain + 0.9 * (1 - p)) : Math.max(half * 0.8, m.half * 0.45), at: day });
    else memory.set(key, m);
    return ok;
  };
  /** `again`: the answer was shown to them before */
  const askLine = (again = false) => !hopeless && rng() < (again ? right + (1 - right) * LEARNED : right);

  /** Plays a session as practice-session.tsx does: a wrong answer comes back once, a sentence to say can be dropped, and a part leaves its marks. */
  const play = (items: readonly Item[], { pack, part }: Place, day: number, mistakes: ProgressState["mistakes"]): Played => {
    const [listens, speaks, puts] = [hears, says, writes].map((share) => rng() < share);
    let screens = items.filter((x) => speaks || x.kind !== "speak");
    const outcomes: Outcome[] = [];
    const heard = new Set<number>();
    const marks = new Set<string>();
    for (let i = 0; i < screens.length; i++) {
      const item = screens[i];
      if (item.kind === "teach") study(item.key, day);
      if (listens && item.kind === "scene") for (let n = item.from; n < item.to; n++) heard.add(n);
      if (listens && item.kind === "lines") item.scene.lines.forEach((_, n) => heard.add(n));
      if (speaks && (item.kind === "ask" || (item.kind === "tell" && !item.only))) marks.add("said");
      if (!isScored(item)) continue;
      const retry = isRetry(item);
      const missed = item.kind === "pairs" ? item.pairs.filter((p) => !askWord(p.key, day)).map((p) => p.key) : undefined;
      const ok = missed ? missed.length === 0 : "word" in item ? askWord(item.key, day) : askLine(retry || (item.kind === "exercise" && item.key in mistakes));
      outcomes.push({ item, ok, retry, missed });
      const answer: Answer = missed ? { kind: "pairs", missed } : { kind: "choice", index: -1 };
      if (!ok && !retry) screens = withAgain(screens, i, retriesOf(item, answer, rng));
    }
    if (!pack?.parts || part === null) return { screens, outcomes, marks: [] };
    const { own } = pack.parts;
    const key = lessonKey(pack.course, pack.lesson);
    if (part === "own" && puts) written.set(key, "frames" in own.write ? { gaps: own.write.frames.map((f) => f.sample) } : { text: own.write.model });
    if (part === "own" && isWritten(own, written.get(key) ?? {})) marks.add("wrote");
    const scene = part === "talk" || part === "hear" ? pack.parts[part]?.scene : undefined;
    if (scene && heardWhole(scene, heard)) marks.add(`heard:${part}`);
    return { screens, outcomes, marks: [...marks] };
  };

  /** Words they learned before, with their cards, last asked `since` days ago. */
  const knew = (cards: ProgressState["srs"], since: number) => {
    for (const [k, { box }] of Object.entries(cards)) memory.set(k, { half: firm ? half * gain ** box : half * 2, at: -since });
  };
  /** A word they knew before the site brought it up. */
  const known = (key: string, day: number) => void memory.set(key, { half: half * gain ** 5, at: day });
  /** The words they were taught or asked, however long ago. */
  const met = () => [...memory.keys()];
  return { recall, study, askLine, play, knew, known, met };
}
