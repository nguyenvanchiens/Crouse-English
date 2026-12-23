import type { Exercise, Level } from "@/content/types";
import type { Asked } from "./progress-core";
import { checkChoice, checkCorrection, checkFillBlank, checkReorder, chipText, correctAnswerText, matchSpeech, normalize } from "./scoring";
import { shuffled, type Rng } from "./test-draw";

/*
 * "Luyện nhanh": a three-minute session, on one lesson or a review of everything learned, the daily habit next to
 * the full lesson. What a session is made of and how its answers are checked and summed up; practice-build.ts puts
 * one together. A wrong answer comes back at the end of the session once. Pure functions: the page builds the pack
 * at build time, the session in the browser.
 */

/** A word as a session needs it: spelling, IPA, meaning, an example sentence and what it means. */
export interface PackWord {
  w: string;
  ipa: string;
  vi: string;
  ex?: string;
  exVi?: string;
  /** syllables and the stressed one, to show how it is said (the lesson's own words) */
  syl?: string[];
  st?: number;
  /** a picture of it (A1's words that can be seen) */
  pic?: string;
  /** said in a British voice (the pronunciation course) */
  gb?: boolean;
}
/** The lesson's grammar point in a few lines, from its lecture: read before its exercises are asked. */
export interface PackTip {
  title: string;
  /** the lecture's key points; may contain **bold** */
  points: string[];
  example?: PackSentence;
  /** a mistake Vietnamese learners often make, and the right way */
  mistake?: { wrong: string; right: string };
}
/** An English sentence and its Vietnamese meaning. */
export interface PackSentence {
  en: string;
  vi: string;
}
/** What one lesson gives to its sessions, built at build time from the lesson (see practice-pack.ts). */
export interface PracticePack {
  course: string;
  courseTitle: string;
  level: Level;
  lesson: string;
  title: string;
  /** minutes of the full lesson */
  minutes: number;
  /** a chapter review: its words are the chapter's */
  review: boolean;
  /** the pronunciation course: read in a British voice */
  british: boolean;
  /** the lesson's own words */
  words: PackWord[];
  /** words of the course's earlier lessons, for a device that cannot load the rest (see word-book.ts) */
  earlier: PackWord[];
  /** short sentences with their meaning, to build from tiles */
  sentences: PackSentence[];
  /** words (lower-cased) that keep their capital at the start of those sentences: names, places, languages */
  names?: string[];
  /** sentences to say aloud */
  speak: PackSentence[];
  /** the lesson's exercises, with their meanings */
  exercises: Exercise[];
  /** the grammar point the exercises ask about (a chapter review has none) */
  tip?: PackTip;
  /** the lesson after this one in the course */
  next: { slug: string; title: string } | null;
}

/** An exercise done wrong and asked again on its day: the key it is filed under, and the lesson it comes from. */
export interface Mistake {
  key: string;
  exercise: Exercise;
  from: string;
  /** said in a British voice (the pronunciation course) */
  gb?: boolean;
}

/** `old`: a word learned before, due again. */
export type Item =
  /** a new word: seen and heard before it is asked */
  | { id: string; kind: "teach"; word: PackWord; key: string }
  /** the lesson's grammar point: read before the first exercise */
  | { id: string; kind: "tip"; tip: PackTip }
  /** the English word: pick its meaning */
  | { id: string; kind: "meaning"; word: PackWord; key: string; options: string[]; answer: number; old?: boolean }
  /** the meaning: pick the English word */
  | { id: string; kind: "recall"; word: PackWord; key: string; options: string[]; answer: number; old?: boolean }
  /** the word is heard: pick how it is written */
  | { id: string; kind: "listen"; word: PackWord; key: string; options: string[]; answer: number; old?: boolean }
  /** the word is heard: pick its meaning */
  | { id: string; kind: "hear"; word: PackWord; key: string; options: string[]; answer: number; old?: boolean }
  /** words and meanings to match */
  | { id: string; kind: "pairs"; pairs: { key: string; word: PackWord }[] }
  /** the meaning (and the sound): type the word */
  | { id: string; kind: "spell"; word: PackWord; key: string; old?: boolean }
  /** the meaning: build the English sentence from tiles, a few of them wrong */
  | { id: string; kind: "build"; sentence: PackSentence; tiles: string[] }
  /** one of the lesson's own exercises, or one done wrong before in the lesson called `from` */
  | { id: string; kind: "exercise"; exercise: Exercise; key: string; from?: string; gb?: boolean }
  /** a sentence to say aloud */
  | { id: string; kind: "speak"; sentence: PackSentence };

export type ItemKind = Item["kind"];

export type Answer =
  | { kind: "choice"; index: number }
  | { kind: "text"; value: string }
  | { kind: "tiles"; words: string[] }
  | { kind: "speech"; heard: string }
  /** a pairs item is played out on the screen: the keys of the words mixed up on the way */
  | { kind: "pairs"; missed: string[] };

export interface Graded {
  ok: boolean;
  /** the right answer, shown when the learner was wrong */
  answer: string;
  /** what it means, in Vietnamese */
  meaning?: string;
  /** why, from the exercise */
  explain?: string;
  /** English read aloud once checked */
  say?: string;
  /** speech: the words heard right */
  heard?: { word: string; matched: boolean }[];
  /** pairs: the words mixed up */
  missed?: PackWord[];
}

/** A spoken sentence passes with this share of its words heard. */
export const SPEAK_PASS = 70;

const wordsOf = (s: string) => s.trim().split(/\s+/).filter(Boolean);

/**
 * Whether a sentence makes a fair tile puzzle: one sentence (a capital in the middle would give its start
 * away), plain words, 3 to 8 of them, no spelt-out letters or numbers.
 */
export function buildable(en: string): boolean {
  const n = wordsOf(en).length;
  return n >= 3 && n <= 8 && /^[A-Za-z' ,.?!’]+$/.test(en) && !/[.?!]\s+\S/.test(en.trim()) && !/\b[A-Z]-[A-Z]\b/.test(en);
}

/**
 * A sentence's tiles: its words without punctuation, the first one lower-cased so the start isn't given away,
 * unless it keeps its capital anywhere (a name in `names`, "I", OK).
 */
export const sentenceTiles = (en: string, names: ReadonlySet<string> = new Set()): string[] =>
  wordsOf(en)
    .map((w, i) => {
      const bare = chipText(w);
      return chipText(w, i === 0 && !names.has(bare.toLowerCase().replace(/['’]s$/, "")) && !/^[A-Z]{2,}$/.test(bare));
    })
    .filter(Boolean);

/** Up to `n` wrong options for `right`, from `pool`, none reading the same as the right one or each other. */
export function distractors(right: string, pool: readonly string[], n: number, rng: Rng): string[] {
  const seen = new Set([normalize(right)]);
  const out: string[] = [];
  for (const x of shuffled(pool, rng)) {
    const k = normalize(x);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(x);
    if (out.length === n) break;
  }
  return out;
}

/** The options shown (right one among the wrong, shuffled) and where the right one is. */
export function choice(right: string, wrong: string[], rng: Rng): { options: string[]; answer: number } {
  const options = shuffled([right, ...wrong], rng);
  return { options, answer: options.indexOf(right) };
}

/** The English an item is about, read aloud when it opens (listening) or once it is checked. */
export function itemAudio(item: Item): string | null {
  switch (item.kind) {
    case "teach":
    case "listen":
    case "hear":
      return item.word.w;
    case "exercise":
      return item.exercise.kind === "listen-choose" ? item.exercise.audioText : null;
    default:
      return null;
  }
}

/**
 * The same question without its sound, for who cannot listen right now: the word is seen instead, or its meaning.
 * Null for an exercise that is nothing without it; any other item is itself.
 */
export function silent(item: Item): Item | null {
  if (item.kind === "hear") return { ...item, kind: "meaning" };
  if (item.kind === "listen") return { ...item, kind: "recall" };
  return item.kind === "exercise" && item.exercise.kind === "listen-choose" ? null : item;
}

/**
 * The voice an item is read in: British for what the pronunciation course taught, asked in any session, and for the
 * sentences of a `british` lesson. Each word on a board of pairs has its own.
 */
export function itemVoice(item: Item, british: boolean): "GB" | "US" {
  const gb = "word" in item ? item.word.gb : item.kind === "exercise" ? item.gb : british;
  return gb ? "GB" : "US";
}

/** Whether an item is answered (and counted): every kind but the cards to read. */
export const isScored = (item: Item): boolean => item.kind !== "teach" && item.kind !== "tip";

/** Checks an answer. */
export function grade(item: Item, a: Answer): Graded {
  switch (item.kind) {
    case "teach":
      return { ok: true, answer: item.word.w };
    case "tip":
      return { ok: true, answer: "" };
    case "meaning":
    case "recall":
    case "listen":
    case "hear": {
      const ok = a.kind === "choice" && checkChoice(item.answer, a.index);
      const w = item.word;
      const byMeaning = item.kind === "meaning" || item.kind === "hear";
      return { ok, answer: byMeaning ? w.vi : w.w, meaning: byMeaning ? undefined : w.vi, say: w.w };
    }
    case "pairs":
      return {
        ok: a.kind === "pairs" && a.missed.length === 0,
        answer: "",
        missed: item.pairs.filter((p) => a.kind !== "pairs" || a.missed.includes(p.key)).map((p) => p.word),
      };
    case "spell": {
      const ok = a.kind === "text" && checkFillBlank([item.word.w], a.value);
      return { ok, answer: item.word.w, meaning: item.word.vi, say: item.word.w };
    }
    case "build": {
      const ok = a.kind === "tiles" && checkCorrection([item.sentence.en], a.words.join(" "));
      return { ok, answer: item.sentence.en, meaning: item.sentence.vi, say: item.sentence.en };
    }
    case "speak": {
      const m = matchSpeech(item.sentence.en, a.kind === "speech" ? a.heard : "");
      return { ok: m.percent >= SPEAK_PASS, answer: item.sentence.en, meaning: item.sentence.vi, heard: m.words };
    }
    case "exercise": {
      const x = item.exercise;
      let ok = false;
      if ((x.kind === "multiple-choice" || x.kind === "listen-choose") && a.kind === "choice") ok = checkChoice(x.answer, a.index);
      else if (x.kind === "fill-blank" && a.kind === "text") ok = checkFillBlank(x.answers, a.value);
      else if (x.kind === "correct" && a.kind === "text") ok = checkCorrection(x.answers, a.value);
      else if (x.kind === "reorder" && a.kind === "tiles") ok = checkReorder(x.words, a.words);
      const say = x.meaning?.en ?? (x.kind === "listen-choose" ? x.audioText : x.kind === "reorder" ? x.words.join(" ") : undefined);
      return { ok, answer: correctAnswerText(x), meaning: x.meaning?.vi, explain: x.explain, say };
    }
  }
}

const AGAIN = "-again";
/** Whether an item is asked a second time, after a mistake. */
export const isRetry = (item: Item): boolean => item.id.endsWith(AGAIN);
/** The question an item asks, the same for its first and second time: one step of the progress bar. */
export const questionId = (item: Item): string => (isRetry(item) ? item.id.slice(0, -AGAIN.length) : item.id);

/**
 * What a wrong answer brings back at the end of the session: the same question, its options in a new order. A
 * board of pairs brings back only the words mixed up on it, each on its own; a sentence said aloud nothing.
 */
export function retriesOf(item: Item, a: Answer, rng: Rng): Item[] {
  const id = item.id + AGAIN;
  switch (item.kind) {
    case "teach":
    case "tip":
    case "speak":
      return [];
    case "meaning":
    case "recall":
    case "listen":
    case "hear": {
      const right = item.options[item.answer];
      return [{ ...item, id, ...choice(right, item.options.filter((_, i) => i !== item.answer), rng) }];
    }
    case "pairs": {
      const missed = a.kind === "pairs" ? a.missed : [];
      const meanings = item.pairs.map((p) => p.word.vi);
      return item.pairs
        .filter((p) => missed.includes(p.key))
        .map((p, i) => ({ id: `${item.id}-${i}${AGAIN}`, kind: "meaning", word: p.word, key: p.key, ...choice(p.word.vi, distractors(p.word.vi, meanings, 3, rng), rng) }));
    }
    case "build":
      return [{ ...item, id, tiles: shuffled(item.tiles, rng) }];
    default:
      return [{ ...item, id }];
  }
}

/** The words an item asks, for the spaced review. */
export function itemWords(item: Item): string[] {
  switch (item.kind) {
    case "meaning":
    case "recall":
    case "listen":
    case "hear":
    case "spell":
      return [item.key];
    case "pairs":
      return item.pairs.map((p) => p.key);
    default:
      return [];
  }
}

/** One answer in a session: the item, and whether it was right the first time it was asked. */
export interface Outcome {
  item: Item;
  ok: boolean;
  /** an item asked again after a mistake */
  retry: boolean;
  /** pairs: the keys of the words mixed up */
  missed?: string[];
}

export interface SessionSummary {
  /** items asked (not counting a second try) */
  scored: number;
  /** right the first time */
  firstTry: number;
  /** percent right the first time */
  accuracy: number;
  /** the longest run of right answers */
  bestCombo: number;
  /** each word asked: remembered when every item on it was right the first time */
  words: Asked[];
  /** each exercise asked, by the key it is filed under when wrong */
  exercises: Asked[];
  /** the lesson's own exercises met in this session */
  exerciseIds: string[];
}

export function summarize(outcomes: readonly Outcome[]): SessionSummary {
  const first = outcomes.filter((o) => !o.retry && isScored(o.item));
  const firstTry = first.filter((o) => o.ok).length;
  let combo = 0;
  let bestCombo = 0;
  for (const o of outcomes) {
    if (!isScored(o.item)) continue;
    combo = o.ok ? combo + 1 : 0;
    bestCombo = Math.max(bestCombo, combo);
  }
  const words = new Map<string, boolean>();
  for (const o of first) {
    for (const k of itemWords(o.item)) {
      // one slip on a board of pairs counts against the word mixed up, not the four beside it
      const ok = o.missed ? !o.missed.includes(k) : o.ok;
      words.set(k, (words.get(k) ?? true) && ok);
    }
  }
  return {
    scored: first.length,
    firstTry,
    accuracy: first.length === 0 ? 100 : Math.round((firstTry / first.length) * 100),
    bestCombo,
    words: [...words].map(([key, ok]) => ({ key, ok })),
    exercises: first.flatMap((o) => (o.item.kind === "exercise" ? [{ key: o.item.key, ok: o.ok }] : [])),
    exerciseIds: [...new Set(first.flatMap((o) => (o.item.kind === "exercise" && o.item.from === undefined ? [o.item.exercise.id] : [])))],
  };
}

/** Points for a finished session, and those added when nothing was wrong. */
export const SESSION_XP = { done: 10, perfect: 5 } as const;
export const sessionXp = (s: SessionSummary): number => SESSION_XP.done + (s.scored > 0 && s.firstTry === s.scored ? SESSION_XP.perfect : 0);

/** A small seeded random generator (mulberry32), so a session can be rebuilt the same in tests. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
