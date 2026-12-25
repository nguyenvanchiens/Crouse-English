import type { LessonPart } from "@/content/types";
import { apartFrom, newPlaces, newWords } from "./due";
import type { PackWord, PracticePack } from "./practice";
import { cardOf, vocabKey, type SrsCard } from "./progress-core";
import type { KeyedWord } from "./word-book";

/** The new words of a session, by where they come from: the order they are taught in. */
export interface FreshWords {
  /** the lesson's own */
  own: KeyedWord[];
  /** of the text that follows */
  extra: KeyedWord[];
  /** waiting to be met: the learner's own, and those that lessons gone through have left */
  added: KeyedWord[];
}

/** What the queue holds on the day of a session. */
export interface Queue {
  srs: Record<string, SrsCard>;
  due: readonly KeyedWord[];
  taught: readonly KeyedWord[];
  added: readonly KeyedWord[];
}

/** The words of the text a part is about; those of the one before it that are still to be met after them. */
const wordsOfText = (pack: PracticePack, part: LessonPart | null): PackWord[] => {
  const { hear = [], read = [] } = pack.parts?.extra ?? {};
  return part === "hear" ? hear : part === "read" ? [...read, ...hear] : [];
};

/**
 * Which new words a session of a lesson teaches: the one rule for the session (practice-build, practice-parts) and for
 * "Mai có gì?", which names them the day before. The lesson's own come first; then, in a part, those of its text. One
 * place is kept for a word waiting to be met where there are three or more, but in a part that teaches for its text.
 */
export function freshWords(pack: PracticePack, part: LessonPart | null, { srs, due, taught, added }: Queue): FreshWords {
  const unmet = (words: readonly PackWord[]) => words.map((word): KeyedWord => ({ key: vocabKey(pack.course, word.w), word })).filter((x) => cardOf(srs, x.key) === undefined);
  const old = [...due, ...taught];
  const own = newWords(unmet(pack.words), old);
  const extra = newWords(apartFrom(unmet(wordsOfText(pack, part)), own), old);
  // a word written like a new one of the lesson waits for another day, and any of them in a chapter's practice
  const theirs = pack.review ? [] : apartFrom(added, [...own, ...extra]);
  const places = newPlaces(part, due.length);
  const kept = (part === null || part === "words") && places > 2 && theirs.length > 0 ? 1 : 0;
  const a = own.slice(0, places - kept);
  const b = extra.slice(0, places - kept - a.length);
  return { own: a, extra: b, added: theirs.slice(0, places - a.length - b.length) };
}
