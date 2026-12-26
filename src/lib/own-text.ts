import type { Item, PackOwn } from "./practice";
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

/** A sentence with its gap filled in; the full stop some type at the end of the gap does not stand before the sentence's own. */
const filled = ({ before, after }: { before: string; after: string }, gap: string) =>
  `${before} ${/^[.,!?]/.test(after) ? gap.replace(/[\s.,!?]+$/, "").trim() : gap.trim()}${after}`.trim();

/** The frames with what was written in them, each beside the model's. `n`: which frame it is. */
export function ownSentences(own: PackOwn, { gaps = [] }: OwnText): { n: number; en: string; model: string }[] {
  if (!("frames" in own.write)) return [];
  return own.write.frames.flatMap((f, n) => ((gaps[n] ?? "").trim() ? [{ n, en: filled(f, gaps[n]), model: filled(f, f.sample) }] : []));
}

/** Whether all of it was written: every frame, or as many words as were asked for. */
export function isWritten(own: PackOwn, { gaps = [], text = "" }: OwnText): boolean {
  return "frames" in own.write ? own.write.frames.every((_, n) => (gaps[n] ?? "").trim() !== "") : wordsIn(text) >= own.write.minWords;
}

type Tell = Extract<Item, { kind: "tell" }>;
/** The learner's own sentences on the screen where they are said: of its frames, or of the message. */
export function toldIn({ own, only }: Pick<Tell, "own" | "only">, text: OwnText): string[] {
  if (!("frames" in own.write)) return sentencesOf(text.text ?? "");
  return ownSentences(own, text).flatMap((s) => (!only || only.includes(s.n) ? [s.en] : []));
}
/** A first session in which nothing was written has nothing to say aloud; a lesson's last part has the model then. */
export const nothingToTell = (item: Item, text: OwnText): boolean => item.kind === "tell" && item.only !== undefined && toldIn(item, text).length === 0;
/** What the learner wrote in a session, for its end. */
export function ownIn(queue: readonly Item[], text: OwnText): string[] {
  const tell = queue.find((x): x is Tell => x.kind === "tell");
  return tell ? toldIn(tell, text) : [];
}

const COUNT = ["", "một", "hai", "ba", "bốn", "năm"];
/** The button that leads to the `n` sentences to say aloud. */
export const aloudLabel = (n: number): string => (n === 1 ? "Đọc to câu này" : `Đọc to ${COUNT[n] ?? n} câu`);

/** What the learner is called, once "My name is ___." is filled in; without the full stop typed after it. */
export function nameIn(own: PackOwn, { gaps = [] }: OwnText): string | null {
  const n = "frames" in own.write ? own.write.frames.findIndex((f) => f.before === "My name is") : -1;
  return (gaps[n] ?? "").replace(/[\s.]+$/, "").trim() || null;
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

const LOOK = "Thấy chỗ nào cần sửa thì sửa luôn. Bài của bạn không cần giống bài mẫu.";

/** What is said of a message the learner wrote, beside the model: `least` words were asked for. */
export function messageNote(text: string, least: number): string {
  const n = wordsIn(text);
  if (n === 0) return "Bạn chưa viết câu nào. Đọc bài mẫu, rồi viết thử nhé.";
  return n < least ? `Bài của bạn mới có ${n}/${least} từ. Đọc bài mẫu, rồi viết thêm cho đủ ý nhé.` : LOOK;
}
