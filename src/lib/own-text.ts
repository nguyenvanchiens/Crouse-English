import type { PackOwn } from "./practice";
import { matchSpeech, normalize } from "./scoring";

/*
 * What the learner writes about themselves in a lesson's last short session. Kept on this device only, at every key
 * pressed, and there again the next time the lesson is opened.
 */

const KEY = "ce:own:v1";

/** What stands in the gaps of the frames, or a message. */
export interface OwnText {
  gaps?: string[];
  text?: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** What is stored, by lesson. */
export function parseOwn(raw: string | null): Record<string, OwnText> {
  let all: unknown = null;
  try {
    all = JSON.parse(raw ?? "null");
  } catch {
    // written by something else
  }
  if (!isRecord(all)) return {};
  return Object.fromEntries(
    Object.entries(all).flatMap(([lesson, v]): [string, OwnText][] => {
      if (!isRecord(v)) return [];
      const own: OwnText = {
        ...(Array.isArray(v.gaps) ? { gaps: v.gaps.map((x) => (typeof x === "string" ? x : "")) } : {}),
        ...(typeof v.text === "string" ? { text: v.text } : {}),
      };
      return [[lesson, own]];
    }),
  );
}

function readAll(): Record<string, OwnText> {
  try {
    return parseOwn(window.localStorage.getItem(KEY));
  } catch {
    return {};
  }
}

/** `lesson`: its lessonKey(). */
export const getOwn = (lesson: string): OwnText => readAll()[lesson] ?? {};

export function setOwn(lesson: string, own: OwnText) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [lesson]: own }));
  } catch {
    // no place to keep it: it is there for as long as the session is open
  }
}

export const wordsIn = (text: string): number => text.trim().split(/\s+/).filter(Boolean).length;

const TITLE = /^(mr|mrs|ms|dr)\.$/i;
/** A text cut into its sentences; a line of its own (a greeting, a name) is one too. */
export function sentencesOf(text: string): string[] {
  return text.split(/\n+/).flatMap((line) => {
    const out: string[] = [];
    const words: string[] = [];
    for (const w of line.split(/\s+/).filter(Boolean)) {
      words.push(w);
      if (/[.!?]["'”’)]*$/.test(w) && !TITLE.test(w)) out.push(words.splice(0).join(" "));
    }
    return words.length > 0 ? [...out, words.join(" ")] : out;
  });
}

const filled = ({ before, after }: { before: string; after: string }, gap: string) => `${before} ${gap.trim()}${after}`.trim();

/** The frames with what was written in them, each beside the model's. `n`: which frame it is. */
export function ownSentences(own: PackOwn, { gaps = [] }: OwnText): { n: number; en: string; model: string }[] {
  if (!("frames" in own.write)) return [];
  return own.write.frames.flatMap((f, n) => ((gaps[n] ?? "").trim() ? [{ n, en: filled(f, gaps[n]), model: filled(f, f.sample) }] : []));
}

/** Whether all of it was written: every frame, or as many words as were asked for. */
export function isWritten(own: PackOwn, { gaps = [], text = "" }: OwnText): boolean {
  return "frames" in own.write ? own.write.frames.every((_, n) => (gaps[n] ?? "").trim() !== "") : wordsIn(text) >= own.write.minWords;
}

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const number = (n: number): string[] => (n < 20 ? [ONES[n]] : [TENS[Math.floor(n / 10) - 2], ...(n % 10 ? [ONES[n % 10]] : [])]);

/** Figures as they are said, the way scoring.ts takes them from the microphone: "2" is two, "7:30" seven thirty, a long number digit by digit. */
function asSaid(word: string): string[] {
  const bare = word.replace(/[.,!?;:]+$/, "");
  const time = /^(\d{1,2})[:.](\d{2})$/.exec(bare);
  if (time) return [...number(Number(time[1])), ...(time[2] === "00" ? ["o'clock"] : number(Number(time[2])))];
  if (!/^\d+$/.test(bare)) return [word];
  return bare.length > 2 || (bare.length > 1 && bare.startsWith("0")) ? [...bare].flatMap((d) => number(Number(d))) : number(Number(bare));
}

/** An English ear writes "Ngọc" as "Ngoc". */
const withoutMarks = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D");

/** A sentence of the learner's, read aloud: its words as they were written, and which of them were heard. */
export function readAloud(sentence: string, heard: string): { word: string; matched: boolean }[] {
  const written = sentence.split(/[\s-]+/).filter((w) => normalize(w) !== "");
  const said = written.map((w) => asSaid(withoutMarks(w)));
  const found = matchSpeech(said.flat().join(" "), withoutMarks(heard)).words;
  let at = 0;
  return written.map((word, i) => ({ word, matched: found.slice(at, (at += said[i].length)).every((w) => w.matched) }));
}
