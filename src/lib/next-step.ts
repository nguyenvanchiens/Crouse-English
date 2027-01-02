import type { Course } from "@/content/types";
import { banksOf, topicsIn } from "./bank";
import { bunchOf, type Bunch } from "./bunch";
import { dueMistakes, dueWords, lateOf, needsReview, reviewPlan, waitingFor, type ReviewPlan } from "./due";
import { currentLevel, lessonsOf, REVIEW_HREF, stepHref, studyStep, type StudyStep } from "./learn-path";
import { customWordKey, topicKey, vocabKey, type ProgressState } from "./progress-core";
import { storyBefore, type ShelfCard } from "./stories";
import { neverAsked, type CourseSpelling } from "./word-book";

/*
 * The one thing to do next: the review of what fades, new words, or the learner's step on the path (learn-path.ts).
 */

/**
 * Whether a card's key leads to a word in the learner's review: one that a lesson teaches, a word-bank topic's while it
 * is added, or their own. Takes the courses with their words' spelling (summarizeCourse).
 */
export function knownWords(courses: Course[], state: ProgressState): (key: string) => boolean {
  const keys = new Set(state.custom.map((c) => customWordKey(c.word)));
  for (const c of courses) {
    for (const l of lessonsOf(c)) {
      for (const s of l.steps) if (s.type === "vocab") for (const w of s.words) keys.add(vocabKey(c.slug, w.word));
      for (const w of l.extras ?? []) keys.add(vocabKey(c.slug, w));
    }
    for (const t of topicsIn(c)) if (state.topics.includes(topicKey(c.slug, t.id))) for (const w of t.words) keys.add(vocabKey(c.slug, w));
  }
  return (key) => keys.has(key);
}

/** The words a course teaches, as they are written. */
const spellings = (c: Course): CourseSpelling => ({
  lessons: Object.fromEntries(lessonsOf(c).map((l) => [l.slug, l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word) : []))])),
  extras: Object.fromEntries(lessonsOf(c).flatMap((l) => (l.extras ? [[l.slug, l.extras]] : []))),
});

/** The course's topics, to look through or to learn from; the pronunciation course has none of its own. */
export const topicsHref = (c: Course): string => (topicsIn(c).length ? `/tu-vung/${c.slug}` : "/tu-vung");

export interface NextStep {
  /** enough waits to be asked for a review to come before the study step */
  reviewFirst: boolean;
  /** what a review would ask today, and what it would leave waiting: the one count of what waits */
  review: ReviewPlan;
  study: StudyStep;
  /** the new words to come (see bunch.ts), and whether they come before the study step; null when every one was met */
  bunch: Bunch | null;
  /** a story, or exam practice, before the study step (see stories.ts); null when none is due, or something else comes first: a level's test waits for no story */
  story: ShelfCard | null;
}

/** What to do next: the old things when enough of them wait (see needsReview), then new words or the lesson, the test or the next level. */
export function nextStep(courses: Course[], state: ProgressState, today: string): NextStep | null {
  const study = studyStep(courses, state);
  if (!study) return null;
  const { taught, added } = neverAsked(state, Object.fromEntries(courses.map((c) => [c.slug, spellings(c)])), currentLevel(courses, state)?.slug);
  const due = dueWords(state.srs, today, knownWords(courses, state));
  const load = {
    words: due.length,
    mistakes: dueMistakes(state.mistakes, today).length,
    taught: taught.length,
    added: added.length,
  };
  const waiting = waitingFor(load);
  const reviewFirst = needsReview(waiting, state.reviews.run, lateOf(state, due, load.taught, today));
  const bunch = bunchOf({ courses, state, study, reviewFirst, waiting, banks: banksOf(courses) });
  return { reviewFirst, review: reviewPlan(load), study, bunch, story: reviewFirst || bunch?.now ? null : storyBefore(study, state, today, waiting) };
}

/** The page of one topic. */
export const topicHref = (course: string, topic: string): string => `/tu-vung/${course}/${topic}`;

/** A session of new words: those that come next, or those of a topic. */
export const BUNCH_HREF = "/luyen/tu-moi";
export const bunchHref = (course: string, topic: string) => `${BUNCH_HREF}?khoa=${course}&chu-de=${topic}`;

/**
 * Where "Luyện nhanh" and the calendar's reminder lead: what comes first, but a review instead of a whole test
 * unasked, or of a lesson or new words the device may not have (`online`: whether there is a network). A story
 * is for the home page to ask for: it takes longer than a quick session.
 */
export const practiceStart = (n: NextStep, online = true): string => (n.reviewFirst || n.study.kind === "test" || !online ? REVIEW_HREF : n.bunch?.now ? BUNCH_HREF : stepHref(n.study));
