import { writeFileSync } from "node:fs";
import { SHELF } from "@/content/stories/shelf";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { getCourses, summarizeCourse } from "@/lib/content";
import { lessonsOf, REVIEW_HREF, stepHref } from "@/lib/learn-path";
import { bunchText } from "@/lib/bunch-text";
import { BUNCH_HREF, nextStep } from "@/lib/next-step";
import { MARKS_OF, partsOf } from "@/lib/part-marks";
import { addDays, applyAddCustomWord, applyCompleteLesson, applyFinishSession, applyPlacement, applyPutAside, applyStoryRead, STORY_PLACE, emptyState, exerciseKey, lessonKey, parseState, partsCopy, savedState, todayKey, topicKey, vocabKey, type ProgressState, type SrsCard } from "@/lib/progress-core";
import { REVIEW_NOW, reviewText, stepText } from "@/lib/step-text";
import { PATH, storyHref, storyText } from "@/lib/stories";

/*
 * Learners at different points of the course, as their browser has them saved today, and what the home page must
 * put first for each of them: worked out by the site's own rules, for a browser to compare with what it shows.
 * Run by make.mjs, which gives the file to write.
 */

const TODAY = todayKey();
const courses = (await getCourses()).filter((c) => c.status === "open");
const bySlug = (slug: string) => courses.find((c) => c.slug === slug)!;
const A1 = bySlug("tieng-anh-a1");
const A2 = bySlug("tieng-anh-a2");
const IPA = bySlug("phat-am-ipa");

const studied = (c: Course) => lessonsOf(c).filter((l) => !l.final);
const testOf = (c: Course) => lessonsOf(c).find((l) => l.final)!;
const back = (days: number) => new Date(`${addDays(TODAY, -days)}T09:00:00`);
const wordsOf = (c: Course, ls: Lesson[]) => ls.flatMap((l) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => vocabKey(c.slug, w.word)) : [])));
const exercisesOf = (c: Course, ls: Lesson[]) => ls.flatMap((l) => l.steps.flatMap((s) => (s.type === "exercise" ? s.items.map((x) => exerciseKey(c.slug, x.id)) : [])));
const cards = (keys: string[], due: (i: number) => number, box: (i: number) => number): Record<string, SrsCard> =>
  Object.fromEntries(keys.map((k, i) => [k, { box: box(i), due: addDays(TODAY, due(i)) }]));

/** Parts of a lesson gone through as they are meant to be. */
const through = (s: ProgressState, c: Course, l: Lesson, parts: readonly LessonPart[] = partsOf(l)): ProgressState => ({
  ...s,
  parts: { ...s.parts, [lessonKey(c.slug, l.slug)]: parts.flatMap((p) => [p, ...MARKS_OF[p]]) },
});
/** Lessons practised until they were behind the learner, one a day, the last of them `days` days ago: with all their parts, where they have some. */
const behind = (s: ProgressState, c: Course, ls: Lesson[], days = 4): ProgressState => ({
  ...ls.filter((l) => l.parts).reduce((x, l) => through(x, c, l), s),
  enrolled: [...new Set([...s.enrolled, c.slug])],
  practiced: { ...s.practiced, ...Object.fromEntries(ls.map((l, i) => [lessonKey(c.slug, l.slug), { n: 3, best: 90, at: back(days + ls.length - 1 - i).toISOString(), covered: true }])) },
});
/** Its words, none due before tomorrow. */
const resting = (s: ProgressState, c: Course, ls: Lesson[]): ProgressState => ({ ...s, srs: { ...s.srs, ...cards(wordsOf(c, ls), (i) => 1 + (i % 20), (i) => 1 + (i % 4)) } });
const onceMore = (s: ProgressState, c: Course, l: Lesson): ProgressState => ({ ...s, practiced: { ...s.practiced, [lessonKey(c.slug, l.slug)]: { n: 1, best: 80, at: back(1).toISOString(), covered: false } } });
const oneSession = (s: ProgressState, c: Course, days: number): ProgressState =>
  applyFinishSession({ ...s, enrolled: [...s.enrolled, c.slug] }, { course: c.slug, lesson: lessonsOf(c)[0].slug, accuracy: 90, correct: 9, bestCombo: 4, words: [], lessonWords: [], xp: 10 }, back(days));
const tested = (s: ProgressState, c: Course, score: number, days: number, weak: number[] = []): ProgressState =>
  applyCompleteLesson(s, c.slug, testOf(c).slug, score, back(days), "final", { weak: weak.map((m) => c.modules[m].lessons.find((l) => l.review)!.slug) });
const inFull = (s: ProgressState, c: Course, ls: Lesson[], days: number): ProgressState =>
  ls.reduce((x, l) => applyCompleteLesson(x, c.slug, l.slug, 90, back(days), l.review ? "review" : "lesson"), s);
/** Four days in a row, until yesterday. */
const steady = (s: ProgressState): ProgressState => ({ ...s, streak: { current: 4, lastDay: addDays(TODAY, -1) }, bestStreak: 6, points: { ...s.points, earned: 240 } });

/** Some parts of a lesson done, the last yesterday. */
const partly = (s: ProgressState, c: Course, l: Lesson, parts: readonly LessonPart[]): ProgressState => {
  const x = through(s, c, l, parts);
  return { ...x, practiced: { ...x.practiced, [lessonKey(c.slug, l.slug)]: { n: parts.length, best: 90, at: back(1).toISOString(), covered: parts.length > 1 } } };
};

/** The stories and the exam practice put aside: what comes first is a lesson, a review or a test, as those who look at them expect. */
const noStories = (s: ProgressState): ProgressState => ({ ...s, parts: { ...s.parts, ...Object.fromEntries(PATH.map((x) => [lessonKey(STORY_PLACE, x.slug), ["later"]])) } });

const a1 = studied(A1);
/** the lessons of its first chapter, then their review */
const chapter = a1.findIndex((l) => l.review);
const wholeA1 = resting(behind(emptyState(), A1, a1), A1, a1);
const passed = steady(tested(wholeA1, A1, 85, 1));

/** Saved by the site as it was before lessons had parts: nothing of them is kept. */
const BEFORE_PARTS = "from before lessons had parts";
/** New words from the word bank were just learned: none come first. */
const metWords = (s: ProgressState): ProgressState => ({ ...s, bunch: { ...s.bunch, at: new Date().toISOString() } });
/** those a story comes first for, and what comes of it */
const storyNext = metWords(steady(resting(behind(emptyState(), A1, a1.slice(0, a1.findIndex((l, i) => a1.slice(0, i + 1).filter((x) => !x.review).length === SHELF[0].after) + 1)), A1, a1.slice(0, SHELF[0].after))));
/** the same for the first set of exam practice that is heard: its lesson done, and all that comes before it on the way */
const a2 = studied(A2);
const firstSet = PATH.find((x) => x.level === "A2" && "minutes" in x && x.skill === "listen")!;
const setNext = ((): ProgressState => {
  const done = a2.slice(0, a2.findIndex((_, i) => a2.slice(0, i + 1).filter((x) => !x.review).length === firstSet.after) + 1);
  const s = metWords(steady(resting(behind(behind(emptyState(), A1, a1, 60), A2, done), A2, done)));
  return { ...tested(s, A1, 85, 40), parts: { ...s.parts, ...Object.fromEntries(PATH.slice(0, PATH.indexOf(firstSet)).map((x) => [lessonKey(STORY_PLACE, x.slug), ["read"]])) } };
})();
const READERS: Record<string, ProgressState> = {
  "a set next": setNext,
  "a story next": storyNext,
  "measured twice": noStories(applyPlacement(applyPlacement(storyNext, "A1", "A1", 31, back(75)), "A2", "A2", 46, back(35))),
  "a story read": applyStoryRead(storyNext, SHELF[0].slug, back(0)),
};

const learners: Record<string, ProgressState | null> = {
  newcomer: null,
  "a word of their own": applyAddCustomWord(emptyState(), { word: "invoice", meaning: "hóa đơn", example: "", ipa: "" }, back(1)),
  "words due": steady({
    ...behind(emptyState(), A1, a1.slice(0, 6)),
    srs: cards(wordsOf(A1, a1.slice(0, 6)), (i) => (i < 20 ? -(i % 4) : 2 + (i % 9)), (i) => i % 5),
    mistakes: cards(exercisesOf(A1, a1.slice(0, 3)).slice(4, 7), () => 0, (i) => i % 2),
  }),
  "an old heap": (() => {
    // as saved before a lesson could need more than two sessions: nothing says that it is behind the learner
    const { mistakes, reviews, tests, ...rest } = steady({ ...behind(emptyState(), A1, a1), srs: cards(wordsOf(A1, a1), (i) => -(i % 40), (i) => i % 4) });
    void [mistakes, reviews, tests];
    return { ...rest, practiced: Object.fromEntries(Object.entries(rest.practiced).map(([k, { best, at }]) => [k, { n: 2, best, at }])) } as unknown as ProgressState;
  })(),
  "a lesson begun": steady(onceMore({ ...behind(emptyState(), A1, a1.slice(0, 2)), srs: cards(wordsOf(A1, a1.slice(0, 3)).slice(0, 19), (i) => (i < 7 ? 0 : 1 + (i % 9)), (i) => i % 4) }, A1, a1[2])),
  "first part done": steady(partly(resting(emptyState(), A1, a1.slice(0, 1)), A1, a1[0], ["words"])),
  "a part next": steady(partly(resting(behind(emptyState(), A1, a1.slice(0, chapter + 1)), A1, a1.slice(0, chapter + 2)), A1, a1[chapter + 1], ["words", "talk"])),
  "own words next": steady(partly(resting(behind(emptyState(), A1, a1.slice(0, chapter + 1)), A1, a1.slice(0, chapter + 2)), A1, a1[chapter + 1], ["words", "talk", "hear", "read"])),
  "a part left over": steady(applyPutAside(partly(resting(behind(emptyState(), A1, a1.slice(0, chapter)), A1, a1.slice(0, chapter)), A1, a1[2], ["words", "talk", "hear", "read"]), A1.slug, a1[2].slug, "own")),
  "a chapter's review begun": steady(onceMore(resting(behind(emptyState(), A1, a1.slice(0, chapter)), A1, a1.slice(0, chapter)), A1, a1[chapter])),
  [BEFORE_PARTS]: steady(resting(behind(emptyState(), A1, a1.slice(0, 5)), A1, a1.slice(0, 5))),
  "only mistakes due": steady({ ...resting(behind(emptyState(), A1, a1.slice(0, 3)), A1, a1.slice(0, 3)), mistakes: cards(exercisesOf(A1, a1.slice(0, 3)).slice(4, 7), () => 0, (i) => i % 2) }),
  "full lessons only": {
    ...a1.slice(0, 4).reduce(
      (s, l, i) => applyCompleteLesson(s, A1.slug, l.slug, 80, back(5 - i), l.review ? "review" : "lesson", { exercises: exercisesOf(A1, [l]).map((key, k) => ({ key, ok: k % 5 !== 1 })) }),
      emptyState(),
    ),
    topics: [topicKey(A1.slug, A1.wordBank![0].id)],
  },
  "at the test": steady(wholeA1),
  "test failed": steady(tested(wholeA1, A1, 55, 1, [1, 2])),
  "test passed": passed,
  "passed, three lessons short of the certificate": inFull(passed, A1, a1.slice(0, -3), 2),
  "certificate, test passed": inFull(passed, A1, a1, 2),
  "test failed, gone on to A2": steady(oneSession(tested(behind(emptyState(), A1, a1, 8), A1, 55, 6, [1, 2]), A2, 1)),
  "A2's test failed, A1 never tested": steady(tested(behind(behind(emptyState(), A1, a1, 40), A2, studied(A2)), A2, 55, 1, [1])),
  "sounds first": steady(oneSession(emptyState(), IPA, 1)),
  "sounds after A2": steady(oneSession(oneSession(emptyState(), A2, 5), IPA, 1)),
  "through the sounds": steady(behind(emptyState(), IPA, studied(IPA))),
  ...Object.fromEntries(["b1", "b2", "c1"].map((level) => [`on ${level.toUpperCase()}`, steady(oneSession(emptyState(), bySlug(`tieng-anh-${level}`), 1))])),
};

/** What the home page's main card says and where its button leads; null for who has not begun. */
function cardOf(saved: string | null, parts: string | null) {
  const state = parseState(saved, null, parts);
  if (Object.keys(state.practiced).length + Object.keys(state.lessons).length === 0) return null;
  const next = nextStep(courses.map(summarizeCourse), state, TODAY)!;
  if (next.reviewFirst) return { title: reviewText(next.review).title, button: REVIEW_NOW, href: REVIEW_HREF };
  if (next.bunch?.now) return { title: bunchText(next.bunch).title, button: bunchText(next.bunch).action, href: BUNCH_HREF };
  if (next.story) return { title: storyText(next.story).title, button: storyText(next.story).action, href: storyHref(next.story.slug) };
  const { title, action } = stepText(next.study);
  return { title, button: action, href: stepHref(next.study) };
}

const all = { ...Object.fromEntries(Object.entries(learners).map(([name, s]) => [name, s && noStories(s)])), ...READERS };
const given = Object.entries(all).map(([name, state]) => {
  const saved = state && JSON.stringify(savedState(state));
  const parts = state && name !== BEFORE_PARTS ? JSON.stringify(partsCopy(state)) : null;
  return [name, { saved, parts, card: cardOf(saved, parts) }];
});
writeFileSync(process.argv[2], JSON.stringify(Object.fromEntries(given)));
