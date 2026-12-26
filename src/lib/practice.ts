import type { AskCard, Exercise, Frame, HelpWord, Lesson, Level, ListenChooseExercise } from "@/content/types";
import type { Sprite } from "@/content/pictures";
import type { Pace } from "./practice-time";
import type { Asked } from "./progress-core";
import type { Stretch } from "./scene";
import { checkChoice, checkCorrection, checkFillBlank, chipText, correctAnswerText, matchSpeech, normalize } from "./scoring";
import type { ClipFile } from "./sound";
import { shuffled, type Rng } from "./test-draw";
import { rightOrder, waysToSay } from "./ways-to-say";

/*
 * "Luyện nhanh": a session of about five minutes, on one lesson or a review of everything learned, the daily habit
 * next to the full lesson. What a session is made of and how its answers are checked and summed up; practice-build.ts
 * puts one together, practice-parts.ts those of a lesson learned part by part. A wrong answer comes back at the end of
 * the session once. Pure functions: the page builds the pack at build time, the session in the browser.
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
  /** an emoji of it (A1's words that can be seen) */
  pic?: string;
  /** a drawing of it, in the emoji's place: only in the sessions of its own lesson, whose words are all on one picture */
  img?: Sprite;
  /** how to say it, for a Vietnamese speaker (the lesson's own words) */
  tip?: string;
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
  /** where it is built from tiles: other right orders of its words, beyond those a rule finds */
  also?: string[];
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
  /** what its short sessions are made of, when it is learned part by part (see lib/parts) */
  parts?: PackParts;
}

/** A stretch of a recording, in seconds. */
export interface Cut extends ClipFile {
  from: number;
  to: number;
}

/** A conversation to listen to. */
export interface Scene {
  title: string;
  /** who and where, in Vietnamese, giving no answer away */
  context: string;
  lines: SceneLine[];
  /** its recording, and when each line starts and ends in it; without it the device reads the lines */
  sound?: ClipFile & { times: [number, number][] };
  /** lines that a new moment of the story starts with */
  joins?: number[];
  /** real people, from a VOA lesson, or `by` whom else (see scene-credit.ts) */
  real?: boolean;
  by?: "nasa";
  /** a picture of the place and the people, giving no answer away */
  picture?: string;
}
export interface SceneLine {
  who: string;
  en: string;
  vi: string;
  /** what is heard but is not a word: "tiếng ho" */
  note?: string;
  /** said by the second person: a device reads it in its second voice */
  b?: true;
}
/** A question about some lines of a scene, answered by ear. `to`: the line after the last of them. */
export interface SceneAsk extends Stretch {
  exercise: Exercise;
}
/** Something said to the learner, with its question; without its recording the device says it. */
export interface Said {
  exercise: ListenChooseExercise;
  sound?: Cut;
}
/** A text to read. */
export interface PackText {
  title: string;
  paragraphs: string[];
  /** each paragraph again, in pieces: those with a meaning can be tapped */
  glossed: GlossPiece[][];
  /** how fast it is read, when that is not a beginner's pace */
  pace?: Pace;
}
/** A piece of a text; `vi`: what it means, `w`: the word it is a form of, when it is written otherwise; `hard`: from the text's own glossary. */
export interface GlossPiece {
  t: string;
  vi?: string;
  w?: string;
  hard?: true;
}
export interface PackRead extends PackText {
  questions: Exercise[];
  /** "True", "False" or "They don't say", as in the exam */
  statement?: Exercise;
}
/** The learner's own sentences: some to finish, or a message to write. */
export interface PackOwn {
  title: string;
  ask: (AskCard & { sound?: Cut })[];
  /** the frames, by their number, that the lesson's very first session already ends with */
  first?: number[];
  write: { frames: Frame[] } | { prompt: string; points: string[]; model: string; minWords: number; help: HelpWord[] };
  check: [string, string];
  /** how fast it is written, when that is not a beginner's pace */
  pace?: Pace;
}
export interface PackParts {
  names: NonNullable<Lesson["parts"]>;
  /** words met just before the text they stand in */
  extra: { talk: PackWord[]; hear: PackWord[]; read: PackWord[] };
  talk: { scene: Scene; asks: SceneAsk[]; replies: Said[] };
  hear?: { scene: Scene; asks: SceneAsk[]; message: Said };
  read: PackRead;
  own: PackOwn;
}

/** An exercise done wrong and asked again on its day: the key it is filed under, and the lesson it comes from. */
export interface Mistake {
  key: string;
  exercise: Exercise;
  from: string;
  /** said in a British voice (the pronunciation course) */
  gb?: boolean;
  /** the recording of what is heard */
  sound?: Cut;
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
  /** what its example means, and the example without the word (see gapOf): pick the word */
  | { id: string; kind: "gap"; word: PackWord; key: string; prompt: string; options: string[]; answer: number; old?: boolean }
  /** words and meanings to match */
  | { id: string; kind: "pairs"; pairs: { key: string; word: PackWord }[] }
  /** the meaning (and the sound): type the word */
  | { id: string; kind: "spell"; word: PackWord; key: string; old?: boolean }
  /** the meaning: build the English sentence from tiles, a few of them wrong */
  | { id: string; kind: "build"; sentence: PackSentence; tiles: string[] }
  /**
   * one of the lesson's own exercises, or one done wrong before in the lesson called `from`. Something said to the
   * learner (`of`), with its recording, can be read instead (`read`)
   */
  | { id: string; kind: "exercise"; exercise: Exercise; key: string; from?: string; gb?: boolean; of?: "reply" | "message"; sound?: Cut; read?: boolean }
  /** a sentence to say aloud */
  | { id: string; kind: "speak"; sentence: PackSentence }
  /**
   * a question about some lines of a conversation, answered by ear. `again`: they were heard for the question before;
   * `read`: they are written out, after a mistake or for who cannot listen. `lesson`: the title of the lesson they are
   * from, at the end of a review
   */
  | ({ id: string; kind: "scene"; scene: Scene; again?: boolean; read?: boolean; lesson?: string } & SceneAsk)
  /** the whole conversation, heard with its lines in writing */
  | { id: string; kind: "lines"; scene: Scene }
  /** the text to read */
  | { id: string; kind: "text"; text: PackText }
  /** a question about it: it can be opened again */
  | { id: string; kind: "reading"; text: PackText; exercise: Exercise }
  /** a cue card: the learner asks, and is answered */
  | { id: string; kind: "ask"; card: PackOwn["ask"][number] }
  /** a sentence about oneself to finish, the `n`th; `only`: at the end of a lesson's first session, these frames and no more */
  | { id: string; kind: "frame"; n: number; frame: Frame; own: PackOwn; only?: number[] }
  /** a message to write */
  | { id: string; kind: "compose"; own: PackOwn }
  /** what was written, beside the model */
  | { id: string; kind: "compare"; own: PackOwn }
  /** what was written, said aloud; `only` as with a frame */
  | { id: string; kind: "tell"; own: PackOwn; only?: number[] };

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
/** The words of a sentence said aloud that were not made out. */
export const notHeard = ({ heard = [] }: Graded): string[] => heard.filter((h) => !h.matched).map((h) => h.word.replace(/[.,!?;:]+$/, ""));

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

/** Where a word was taken out of its example. */
export const GAP = "___";

/**
 * A word's example with the word taken out: null unless the word stands in it once, just as it is written, and the
 * example's meaning is there to be shown with it and does not name the word itself ("nhạc jazz").
 */
export function gapOf({ w, ex, exVi }: PackWord): string | null {
  if (!ex || !exVi || ` ${normalize(exVi)} `.includes(` ${normalize(w)} `)) return null;
  const parts = ex.split(new RegExp(`(?<![A-Za-z'’-])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z'’-])`));
  return parts.length === 2 ? parts.join(GAP) : null;
}

/** The English an item is about, read aloud when it opens (listening) or once it is checked. */
export function itemAudio(item: Item): string | null {
  switch (item.kind) {
    case "teach":
    case "listen":
    case "hear":
      return item.word.w;
    case "exercise":
      return item.exercise.kind === "listen-choose" && !item.read ? item.exercise.audioText : null;
    default:
      return null;
  }
}

/** The recordings that some screens need, each once: fetched as the session opens. */
export function clipsIn(items: readonly Item[]): ClipFile[] {
  const files = items.flatMap((x) => {
    const file = x.kind === "scene" || x.kind === "lines" ? x.scene.sound : x.kind === "exercise" ? x.sound : x.kind === "ask" ? x.card.sound : undefined;
    return file ? [{ src: file.src, bytes: file.bytes }] : [];
  });
  return files.filter((f, i) => files.findIndex((x) => x.src === f.src) === i);
}

/** The pictures with the drawings of its words, each once: on their way before the first word with one is shown. */
export function drawingsIn(items: readonly Item[]): string[] {
  return [...new Set(items.flatMap((x) => ((x.kind === "teach" || x.kind === "recall") && x.word.img ? [x.word.img.src] : [])))];
}

/** Whether every line of a scene is among those heard to their end. */
export function heardWhole(scene: Scene, heard: Iterable<number>): boolean {
  const lines = new Set(heard);
  return scene.lines.every((_, i) => lines.has(i));
}

/**
 * The same question without its sound, for who cannot listen right now: the word is seen instead, or its meaning; what
 * people say is read. Null for an exercise that is nothing without it; any other item is itself.
 */
export function silent(item: Item): Item | null {
  if (item.kind === "hear") return { ...item, kind: "meaning" };
  if (item.kind === "listen") return { ...item, kind: "recall" };
  if (item.kind === "scene") return item.read ? item : { ...item, read: true };
  if (item.kind !== "exercise" || item.exercise.kind !== "listen-choose") return item;
  return item.of === undefined ? null : item.read ? item : { ...item, read: true };
}

/** Whether what people say is read in this session, because its learner cannot listen; a question that comes back is read in any case. */
export const readsInstead = (queue: readonly Item[]): boolean => queue.some((x) => "read" in x && x.read === true && !isRetry(x));

/**
 * The voice an item is read in: British for what the pronunciation course taught, asked in any session, and for the
 * sentences of a `british` lesson. Each word on a board of pairs has its own.
 */
export function itemVoice(item: Item, british: boolean): "GB" | "US" {
  const gb = "word" in item ? item.word.gb : item.kind === "exercise" ? item.gb : british;
  return gb ? "GB" : "US";
}

/** What is read, heard, said or written without a right answer. */
const UNSCORED: ReadonlySet<ItemKind> = new Set(["teach", "tip", "lines", "text", "ask", "frame", "compose", "compare", "tell"]);
/** Whether an item is answered (and counted). */
export const isScored = (item: Item): boolean => !UNSCORED.has(item.kind);

/** The English sentence an exercise is about, where it has one. */
export const sentenceOf = (x: Exercise): string | undefined => x.meaning?.en ?? (x.kind === "listen-choose" ? x.audioText : x.kind === "reorder" ? x.words.join(" ") : undefined);

function gradeExercise(x: Exercise, a: Answer): Graded {
  let ok = false;
  if ((x.kind === "multiple-choice" || x.kind === "listen-choose") && a.kind === "choice") ok = checkChoice(x.answer, a.index);
  else if (x.kind === "fill-blank" && a.kind === "text") ok = checkFillBlank(x.answers, a.value);
  else if (x.kind === "correct" && a.kind === "text") ok = checkCorrection(x.answers, a.value);
  else if (x.kind === "reorder" && a.kind === "tiles") ok = rightOrder(x, a.words);
  return { ok, answer: correctAnswerText(x), meaning: x.meaning?.vi, explain: x.explain, say: sentenceOf(x) };
}

/** A tip on how a word sounds or is spelled; the others are about its use. */
const ON_SOUND = /\/[^/\s][^/]*\/|(^|[^\p{L}])(âm|đọc|nhấn|nuốt|chữ|viết|vần|lưỡi|môi|miệng)(?!\p{L})/iu;

/** Why a word was heard or spelled wrong: how it is said. */
const byTip = ({ tip }: PackWord): Pick<Graded, "explain"> => (tip && ON_SOUND.test(tip) ? { explain: `Mẹo: ${tip}` } : {});

/** Checks an answer. */
export function grade(item: Item, a: Answer): Graded {
  switch (item.kind) {
    case "teach":
      return { ok: true, answer: item.word.w };
    case "meaning":
    case "recall":
    case "listen":
    case "hear": {
      const ok = a.kind === "choice" && checkChoice(item.answer, a.index);
      const w = item.word;
      const byMeaning = item.kind === "meaning" || item.kind === "hear";
      const byEar = item.kind === "listen" || item.kind === "hear";
      return { ok, answer: byMeaning ? w.vi : w.w, meaning: byMeaning ? undefined : w.vi, say: w.w, ...(byEar ? byTip(w) : {}) };
    }
    case "gap": {
      const w = item.word;
      return { ok: a.kind === "choice" && checkChoice(item.answer, a.index), answer: w.w, meaning: w.vi, say: w.ex };
    }
    case "pairs":
      return {
        ok: a.kind === "pairs" && a.missed.length === 0,
        answer: "",
        missed: item.pairs.filter((p) => a.kind !== "pairs" || a.missed.includes(p.key)).map((p) => p.word),
      };
    case "spell": {
      const ok = a.kind === "text" && checkFillBlank([item.word.w], a.value);
      return { ok, answer: item.word.w, meaning: item.word.vi, say: item.word.w, ...byTip(item.word) };
    }
    case "build": {
      const ok = a.kind === "tiles" && checkCorrection([...waysToSay(item.sentence.en), ...(item.sentence.also ?? [])], a.words.join(" "));
      return { ok, answer: item.sentence.en, meaning: item.sentence.vi, say: item.sentence.en };
    }
    case "speak": {
      const m = matchSpeech(item.sentence.en, a.kind === "speech" ? a.heard : "");
      return { ok: m.percent >= SPEAK_PASS, answer: item.sentence.en, meaning: item.sentence.vi, heard: m.words };
    }
    case "exercise": {
      const g = gradeExercise(item.exercise, a);
      // what was said to the learner is not read again: a reply is followed by the right answer, a message by nothing
      if (item.of === "reply" && "options" in item.exercise) return { ...g, say: item.exercise.options[item.exercise.answer] };
      return item.of === "message" ? { ...g, say: undefined } : g;
    }
    // nothing is read aloud over a conversation, nor over a text
    case "scene":
    case "reading":
      return { ...gradeExercise(item.exercise, a), say: undefined };
    default:
      return { ok: true, answer: "" };
  }
}

const AGAIN = "-again";
/** Whether an item is asked a second time, after a mistake. */
export const isRetry = (item: Item): boolean => item.id.endsWith(AGAIN);
/** The question an item asks, the same for its first and second time: one step of the progress bar. */
export const questionId = (item: Item): string => (isRetry(item) ? item.id.slice(0, -AGAIN.length) : item.id);

/** Whether a question that comes back is asked right away: what was heard is still fresh, and is read this time. */
export const returnsAtOnce = (again: Item): boolean => again.kind === "scene";

/**
 * What a wrong answer brings back at the end of the session (or right away, see withAgain): the same question, its
 * options in a new order. A board of pairs brings back only the words mixed up on it, each on its own; a sentence said
 * aloud nothing.
 */
export function retriesOf(item: Item, a: Answer, rng: Rng): Item[] {
  const id = item.id + AGAIN;
  if (!isScored(item) || item.kind === "speak") return [];
  switch (item.kind) {
    case "scene":
      return [{ ...item, id, read: true }];
    case "meaning":
    case "recall":
    case "listen":
    case "hear":
    case "gap": {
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

/**
 * The queue of a session with what the answer to its `index`th item brings back (see retriesOf): right after it, or at
 * the end. The learner's own sentences, where a lesson's first session closes with them, stay the last thing it asks.
 */
export function withAgain(queue: readonly Item[], index: number, again: readonly Item[]): Item[] {
  const own = queue.findIndex((x) => "only" in x && x.only !== undefined);
  const at = again.some(returnsAtOnce) ? index + 1 : own > index ? own : queue.length;
  return [...queue.slice(0, at), ...again, ...queue.slice(at)];
}

/** The words an item asks, for the spaced review. */
export function itemWords(item: Item): string[] {
  switch (item.kind) {
    case "meaning":
    case "recall":
    case "listen":
    case "hear":
    case "gap":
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
  /** the lesson's own exercises and questions met in this session */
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
    exerciseIds: [...new Set(first.flatMap(({ item }) => ((item.kind === "exercise" && item.from === undefined) || item.kind === "scene" || item.kind === "reading" ? [item.exercise.id] : [])))],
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
