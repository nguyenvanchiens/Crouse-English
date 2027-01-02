import { BUNCH, type Bunch } from "./bunch";
import { asksAnything, dueMistakes, dueWords, lateOf, NAMED, needsReview, reviewPlan, sureOf, waitingFor } from "./due";
import type { StudyStep } from "./learn-path";
import { freshWords } from "./new-words";
import { comingOf, type Coming } from "./part-text";
import type { PracticePack } from "./practice";
import { addDays, type ProgressState } from "./progress-core";
import { storyBefore, storyLine } from "./stories";
import type { KeyedWord, Waiting, WordBook } from "./word-book";

/**
 * What a learner comes back to. Every word named here is asked, whatever they add to their own words before then: it
 * is read from the queue the sessions ask from.
 */
export interface Tomorrow {
  /** what opens the day: a review of old words, new ones from the word bank, a story, a lesson, or the level's test */
  kind: "review" | "bunch" | "story" | "lesson" | "test";
  /** the first words learned before that are asked */
  again: string[];
  /** how many more of them a review asks; a lesson's session has no fixed number */
  more: number;
  /** exercises done wrong that a review asks; a lesson's session may have no place for one, so it names none */
  mistakes: number;
  /** the lesson's new words it is sure to teach */
  fresh: string[];
  /** how many words of the learner's own it teaches; which ones, they may still change */
  added: number;
  /** the lesson studied next, which opens the day or follows its review; null when it is a whole lesson just practised that opens it, or none is left */
  next: Coming | null;
  /** new words from the word bank, which open the day or follow its review: how many, of which topic, and the first of them */
  bunch: { count: number; topic: string; words: string[] } | null;
  /** the story or the exam practice that opens the day, in a line (storyLine) */
  story?: string;
}

/** A word the learner may still add before then: written like no other. */
const ANY_WORD: KeyedWord = { key: "/", word: { w: "", ipa: "", vi: "" } };

interface AfterSession {
  /** the progress once the session is recorded */
  state: ProgressState;
  book: WordBook;
  /** the learner's next step, reviews aside */
  study: StudyStep | null;
  /** the lesson just practised; null after a review */
  pack: PracticePack | null;
  today: string;
  /** words still never asked */
  waiting: Waiting;
  /** something due did not load: what comes first is not known */
  missing: boolean;
  /** the new words to come, for so much waiting (see SessionData.ahead) */
  ahead: (reviewFirst: boolean, waiting: number) => Bunch | null;
}

/** Tomorrow, as things stand when a session ends; null when nothing waits, or when it cannot be told. */
export function tomorrowOf({ state, book, study, pack, today, waiting, missing, ahead }: AfterSession): Tomorrow | null {
  if (missing) return null;
  const day = addDays(today, 1);
  const words = dueWords(state.srs, day, (k) => book.get(k) !== undefined).map((key): KeyedWord => ({ key, word: book.get(key)! }));
  const { taught, added } = waiting;
  const named = (xs: KeyedWord[]) => xs.map((x) => x.word.w);
  const part = study?.kind === "lesson" ? (study.part ?? null) : null;
  const next: Coming | null =
    study?.kind === "lesson" || study?.kind === "chapter"
      ? comingOf(study.lesson, part, pack !== null && pack.course === study.course.slug && pack.lesson === study.lesson.slug)
      : null;
  const load = { words: words.length, mistakes: dueMistakes(state.mistakes, day).length, taught: taught.length, added: added.length };
  const waits = waitingFor(load);
  const reviewFirst = needsReview(waits, state.reviews.run, lateOf(state, words.map((x) => x.key), load.taught, day));
  const coming = ahead(reviewFirst, waits);
  const bunch = coming?.now ? { count: Math.min(BUNCH, coming.words.length), topic: coming.topic.title, words: coming.words.slice(0, NAMED).map((x) => x.w) } : null;
  if (!reviewFirst && bunch) return { kind: "bunch", again: [], more: 0, mistakes: 0, fresh: [], added: 0, next: null, bunch };
  const story = !reviewFirst && study ? storyBefore(study, state, day, waits) : null;
  if (story) return { kind: "story", again: [], more: 0, mistakes: 0, fresh: [], added: 0, next: null, bunch, story: storyLine(story) };
  if (reviewFirst || !study || study.kind === "done") {
    const plan = reviewPlan(load);
    if (!asksAnything(plan)) return null;
    const again = named([...words, ...taught.slice(0, plan.taught)].slice(0, NAMED));
    return { kind: "review", again, more: plan.words + plan.taught - again.length, mistakes: plan.mistakes, fresh: [], added: plan.added, next, bunch };
  }
  // the test asks none of them
  if (study.kind === "test") return { kind: "test", again: [], more: 0, mistakes: 0, fresh: [], added: 0, next: null, bunch };

  // another lesson's new words are not known here: its title stands for them
  if (pack === null || !next?.same) return { kind: "lesson", again: named(sureOf(words, taught)), more: 0, mistakes: 0, fresh: [], added: 0, next, bunch };
  /** What the session teaches, with these words of the learner's own waiting. */
  const teach = (theirs: KeyedWord[]) => freshWords(pack, next.part, { srs: state.srs, due: words, taught, added: theirs });
  const most = teach([]);
  // an old word written like one it may teach is not named: it waits then
  const mayTeach = [...most.own, ...most.extra];
  const again = named(sureOf(words, taught, mayTeach));
  // the place a word added before then would take is not promised to one of the lesson's
  const sure = teach(added.length > 0 ? added : [ANY_WORD]);
  const fresh = [...sure.own, ...sure.extra].map((x) => x.word.w);
  const taken = teach(added).added.length;
  const opens = next.part ? next : null;
  return !opens && again.length + fresh.length + taken === 0 ? null : { kind: "lesson", again, more: 0, mistakes: 0, fresh, added: taken, next: opens, bunch };
}
