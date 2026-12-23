import type { Exercise, Level } from "@/content/types";
import { lessonKey, vocabKey, type ProgressState, type SrsCard } from "./progress-core";
import { checkChoice, checkCorrection, checkFillBlank, checkReorder, chipText, correctAnswerText, matchSpeech, normalize } from "./scoring";
import { freshFirst, shuffled, type Rng } from "./test-draw";

/*
 * "Luyện nhanh": a three-minute session built from one lesson, the daily habit next to the full lesson. New
 * words are taught on a card and asked back at once, then mixed: meaning, listening, pairs, a sentence built
 * from tiles, the lesson's own exercises, a word spelled, a sentence said aloud. A wrong answer comes back at
 * the end of the session once. Pure functions: the page builds the pack at build time, the session in the browser.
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
  /** words of the course's earlier lessons: spaced review, and wrong options */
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

export type Item =
  /** a new word: seen and heard before it is asked */
  | { id: string; kind: "teach"; word: PackWord; key: string }
  /** the lesson's grammar point: read before the first exercise */
  | { id: string; kind: "tip"; tip: PackTip }
  /** the English word: pick its meaning */
  | { id: string; kind: "meaning"; word: PackWord; key: string; options: string[]; answer: number }
  /** the meaning: pick the English word */
  | { id: string; kind: "recall"; word: PackWord; key: string; options: string[]; answer: number }
  /** the word is heard: pick how it is written */
  | { id: string; kind: "listen"; word: PackWord; key: string; options: string[]; answer: number }
  /** words and meanings to match */
  | { id: string; kind: "pairs"; pairs: { key: string; en: string; vi: string }[] }
  /** the meaning (and the sound): type the word */
  | { id: string; kind: "spell"; word: PackWord; key: string }
  /** the meaning: build the English sentence from tiles, a few of them wrong */
  | { id: string; kind: "build"; sentence: PackSentence; tiles: string[] }
  /** one of the lesson's own exercises */
  | { id: string; kind: "exercise"; exercise: Exercise }
  /** a sentence to say aloud */
  | { id: string; kind: "speak"; sentence: PackSentence };

export type ItemKind = Item["kind"];

export type Answer =
  | { kind: "choice"; index: number }
  | { kind: "text"; value: string }
  | { kind: "tiles"; words: string[] }
  | { kind: "speech"; heard: string }
  /** a pairs item is played out on the screen: how many wrong matches it took */
  | { kind: "pairs"; mistakes: number };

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
}

/** New words taught in one session, at most: four is about what short memory holds. */
export const NEW_PER_SESSION = 4;
/** Words asked in one session. */
export const FOCUS_WORDS = 4;
/** Words of earlier lessons brought back when due. */
export const REVIEW_WORDS = 2;
/** Exercises in the first session of a lesson: one fewer than later, for the grammar point read before them. */
export const FIRST_EXERCISES = 3;
/** A spoken sentence passes with this share of its words heard. */
export const SPEAK_PASS = 70;

export interface SessionContext {
  srs: Record<string, SrsCard>;
  today: string;
  /** exercise ids met in earlier sessions of this lesson, oldest first */
  seen: readonly string[];
  /** the device can read aloud / hear speech */
  tts: boolean;
  stt: boolean;
  /** sessions of this lesson before this one (see sessionsBefore) */
  sessions: number;
  rng: Rng;
}

/** How often a lesson was practised before; done in full, its grammar has been read too. */
export const sessionsBefore = (state: ProgressState, course: string, lesson: string): number => {
  const key = lessonKey(course, lesson);
  return Math.max(state.practiced[key]?.n ?? 0, state.lessons[key]?.done ? 1 : 0);
};

/** An exercise answered by picking or ordering what is on the screen; the others are typed from memory. */
const isPicked = (x: Exercise) => x.kind === "multiple-choice" || x.kind === "listen-choose" || x.kind === "reorder";

const wordsOf = (s: string) => s.trim().split(/\s+/).filter(Boolean);

/**
 * Whether a sentence makes a fair tile puzzle: one sentence (a capital in the middle would give its start
 * away), plain words, 3 to 8 of them, no spelt-out letters or numbers.
 */
export function buildable(en: string): boolean {
  const n = wordsOf(en).length;
  return n >= 3 && n <= 8 && /^[A-Za-z' ,.?!’]+$/.test(en) && !/[.?!]\s+\S/.test(en.trim()) && !/\b[A-Z]-[A-Z]\b/.test(en);
}

/** Tiles of a sentence: its words as chips (no edge punctuation, first word not capitalised). */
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
function choice(right: string, wrong: string[], rng: Rng): { options: string[]; answer: number } {
  const options = shuffled([right, ...wrong], rng);
  return { options, answer: options.indexOf(right) };
}

/**
 * A session for one lesson: new words taught and asked, words due brought back, the lesson's exercises
 * (ones not met before first), a sentence to build, a word to spell and a sentence to say. Never empty for
 * a lesson with words or exercises.
 *
 * The first session of a lesson teaches before it tests: its grammar point comes before the exercises, which
 * are then only picked or put in order. Typing them from memory starts with the second session.
 */
export function buildSession(pack: PracticePack, ctx: SessionContext): Item[] {
  const { rng } = ctx;
  let n = 0;
  const id = (k: string) => `${k}-${n++}`;
  const keyOf = (w: PackWord) => vocabKey(pack.course, w.w);
  const card = (w: PackWord) => ctx.srs[keyOf(w)];
  const isNew = (w: PackWord) => card(w) === undefined;
  const isDue = (w: PackWord) => {
    const c = card(w);
    return c !== undefined && c.due <= ctx.today;
  };

  // words asked: new ones first in the lesson's order, then those due, then the least known
  const fresh = pack.words.filter(isNew).slice(0, NEW_PER_SESSION);
  const known = shuffled(pack.words.filter((w) => !isNew(w)), rng).sort(
    (a, b) => Number(isDue(b)) - Number(isDue(a)) || (card(a)?.box ?? 0) - (card(b)?.box ?? 0),
  );
  const focus = [...fresh, ...known].slice(0, FOCUS_WORDS);
  const review = shuffled(pack.earlier.filter(isDue), rng).slice(0, REVIEW_WORDS);

  const meanings = [...pack.words, ...pack.earlier].map((w) => w.vi);
  const spellings = [...pack.words, ...pack.earlier].map((w) => w.w);
  const sameLessonFirst = (all: string[], own: string[]) => [...own, ...all.filter((x) => !own.includes(x))];
  const ownMeanings = pack.words.map((w) => w.vi);
  const ownSpellings = pack.words.map((w) => w.w);

  const quiz = (kind: "meaning" | "recall" | "listen", w: PackWord): Item => {
    if (kind === "meaning") {
      const wrong = distractors(w.vi, sameLessonFirst(meanings, ownMeanings).slice(0, 12), 3, rng);
      return { id: id("meaning"), kind, word: w, key: keyOf(w), ...choice(w.vi, wrong, rng) };
    }
    const wrong = distractors(w.w, sameLessonFirst(spellings, ownSpellings).slice(0, 12), 3, rng);
    return { id: id(kind), kind, word: w, key: keyOf(w), ...choice(w.w, wrong, rng) };
  };

  const items: Item[] = [];
  const order: ("meaning" | "recall" | "listen")[] = ctx.tts ? ["meaning", "recall", "listen", "recall"] : ["meaning", "recall", "meaning", "recall"];
  focus.forEach((w, i) => {
    if (isNew(w)) items.push({ id: id("teach"), kind: "teach", word: w, key: keyOf(w) });
    items.push(quiz(order[i % order.length], w));
    if (i === 1 && review[0]) items.push(quiz(ctx.tts ? "listen" : "meaning", review[0]));
  });
  if (review[1]) items.push(quiz("recall", review[1]));

  const pairWords = [...new Map([...focus, ...review, ...shuffled(pack.words, rng)].map((w) => [normalize(w.vi), w])).values()]
    .filter((w, i, all) => all.findIndex((x) => normalize(x.w) === normalize(w.w)) === i)
    .slice(0, 5);
  if (pairWords.length >= 3) items.push({ id: id("pairs"), kind: "pairs", pairs: pairWords.map((w) => ({ key: keyOf(w), en: w.w, vi: w.vi })) });

  // the lesson's exercises: unseen first; listening only with a voice; at most one sentence to correct
  const first = ctx.sessions === 0 && !pack.review;
  const heard = pack.exercises.filter((x) => ctx.tts || x.kind !== "listen-choose");
  const picked = first ? heard.filter(isPicked) : [];
  const usable = picked.length > 0 ? picked : heard;
  const want = first ? FIRST_EXERCISES : Math.max(2, Math.min(4, 9 - items.filter((x) => x.kind !== "teach").length));
  const exercises: Exercise[] = [];
  for (const x of freshFirst(usable, ctx.seen, rng)) {
    if (exercises.length === want) break;
    if (x.kind === "correct" && exercises.some((e) => e.kind === "correct")) continue;
    exercises.push(x);
  }

  // a sentence to build: one using a word of the session if there is one
  const focusRe = focus.map((w) => new RegExp(`\\b${w.w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"));
  const candidates = shuffled(pack.sentences.filter((s) => buildable(s.en)), rng);
  const sentence = candidates.find((s) => focusRe.some((re) => re.test(s.en))) ?? candidates[0];
  let build: Item | null = null;
  if (sentence) {
    const names = new Set(pack.names ?? []);
    const tiles = sentenceTiles(sentence.en, names);
    const own = new Set(tiles.map((t) => t.toLowerCase()));
    // wrong tiles: never a first word (a name there is lower-cased like any other) nor one with a capital
    const extra = distractors(
      "",
      pack.sentences.flatMap((s) => sentenceTiles(s.en, names).slice(1)).filter((t) => !own.has(t.toLowerCase()) && !/^[A-Z]/.test(t)),
      Math.min(3, Math.max(2, 10 - tiles.length)),
      rng,
    );
    build = { id: id("build"), kind: "build", sentence, tiles: shuffled([...tiles, ...extra], rng) };
  }

  const spellWord = focus.find((w) => !isNew(w) && /^[a-z'-]{2,12}$/i.test(w.w)) ?? focus.find((w) => /^[a-z'-]{2,10}$/i.test(w.w));
  const speakLine = ctx.stt && pack.speak.length > 0 ? pack.speak[Math.floor(rng() * pack.speak.length)] : null;

  if (first && pack.tip && exercises.length > 0) items.push({ id: id("tip"), kind: "tip", tip: pack.tip });
  if (exercises[0]) items.push({ id: id("exercise"), kind: "exercise", exercise: exercises[0] });
  if (build) items.push(build);
  if (exercises[1]) items.push({ id: id("exercise"), kind: "exercise", exercise: exercises[1] });
  if (spellWord) items.push({ id: id("spell"), kind: "spell", word: spellWord, key: keyOf(spellWord) });
  for (const x of exercises.slice(2)) items.push({ id: id("exercise"), kind: "exercise", exercise: x });
  if (speakLine) items.push({ id: id("speak"), kind: "speak", sentence: speakLine });
  return items;
}

/** The English an item is about, read aloud when it opens (listening) or once it is checked. */
export function itemAudio(item: Item): string | null {
  switch (item.kind) {
    case "teach":
    case "listen":
      return item.word.w;
    case "exercise":
      return item.exercise.kind === "listen-choose" ? item.exercise.audioText : null;
    default:
      return null;
  }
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
    case "listen": {
      const ok = a.kind === "choice" && checkChoice(item.answer, a.index);
      const w = item.word;
      return { ok, answer: item.kind === "meaning" ? w.vi : w.w, meaning: item.kind === "meaning" ? undefined : w.vi, say: w.w };
    }
    case "pairs":
      return { ok: a.kind === "pairs" && a.mistakes === 0, answer: "" };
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

/** A wrong item, asked again at the end of the session: a new id, its options in a new order. */
export function retryOf(item: Item, rng: Rng): Item {
  const id = `${item.id}-again`;
  switch (item.kind) {
    case "meaning":
    case "recall":
    case "listen": {
      const right = item.options[item.answer];
      return { ...item, id, ...choice(right, item.options.filter((_, i) => i !== item.answer), rng) };
    }
    case "build":
      return { ...item, id, tiles: shuffled(item.tiles, rng) };
    default:
      return { ...item, id };
  }
}

/** The words an item asks, for the spaced review. */
export function itemWords(item: Item): string[] {
  switch (item.kind) {
    case "meaning":
    case "recall":
    case "listen":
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
  words: { key: string; ok: boolean }[];
  /** the lesson's exercises met in this session */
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
  for (const o of first) for (const k of itemWords(o.item)) words.set(k, (words.get(k) ?? true) && o.ok);
  return {
    scored: first.length,
    firstTry,
    accuracy: first.length === 0 ? 100 : Math.round((firstTry / first.length) * 100),
    bestCombo,
    words: [...words].map(([key, ok]) => ({ key, ok })),
    exerciseIds: [...new Set(first.flatMap((o) => (o.item.kind === "exercise" ? [o.item.exercise.id] : [])))],
  };
}

/** Points for a finished session: ten, five more without a mistake. */
export const sessionXp = (s: SessionSummary): number => 10 + (s.scored > 0 && s.firstTry === s.scored ? 5 : 0);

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
