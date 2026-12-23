import type { Course, Lesson } from "@/content/types";
import { FINAL_PER_CHAPTER } from "@/content/review";
import { getCourses, summarizeCourse } from "@/lib/content";
import { dueMistakes, dueWords, NEW_PLACES, reviewPlan } from "@/lib/due";
import { lessonOutcome } from "@/lib/lesson-outcome";
import { courseStanding, lessonsOf, nextStep, studyStep, type StudyStep } from "@/lib/learn-path";
import { isScored, itemWords, seeded, sessionXp, summarize, type Item, type Outcome, type PracticePack } from "@/lib/practice";
import { buildReview, buildSession, sessionsBefore } from "@/lib/practice-build";
import { buildPack } from "@/lib/practice-pack";
import { addDays, applyAddCustomWord, applyCompleteLesson, applyFinishSession, applyToggleTopic, emptyState, lessonKey, todayKey, topicKey, vocabKey, type ProgressState } from "@/lib/progress-core";
import { sessionData } from "@/lib/review-data";
import { reviewFiles } from "@/lib/review-source";
import { percentScore } from "@/lib/scoring";
import { drawFinal } from "@/lib/test-draw";
import { tomorrowOf, type Tomorrow } from "@/lib/tomorrow";

/*
 * Made-up learners who study for months on the site's own code: what the home page puts first, how each session is
 * put together, marked and recorded, and what its end screen promises for the next day. Only the answers are made
 * up, from a forgetting curve: a word is remembered for a while (`half` days to a half chance), longer each time it
 * is recalled, the more so the closer it was to being lost.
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
  /** adds a word of their own every so many days */
  ownEvery?: number;
  /** never right, whatever it knows */
  hopeless?: boolean;
  start?: (courses: Course[]) => ProgressState;
}

export interface Look {
  /** words with a card, and how many of them the learner would recall */
  met: number;
  known: number;
  /** words due that day, and those more than a week late */
  due: number;
  late: number;
  /** words of lessons done in full and words added, never asked */
  taught: number;
  added: number;
  /** mistakes due that day, all those kept, and those put right so far */
  mistakesDue: number;
  mistakes: number;
  fixed: number;
  /** lessons behind the learner, and levels passed */
  lessons: number;
  levels: number;
  /** the words of the topic added that were asked */
  topic: number;
}

export interface Story {
  looks: Record<number, Look>;
  sessions: number;
  reviews: number;
  /** reviews in a row while something is left to study, the longest */
  row: number;
  /** end screens that said what comes the next day, to a learner who came: how many were kept, and words named */
  promises: number;
  kept: number;
  named: number;
  asked: number;
  /** "Lên cấp" shown with no test passed */
  falseLevelUp: number;
  /** sessions with nothing to ask */
  empty: number;
  /** days the learner came */
  days: number;
}

const all = (await getCourses()).filter((c) => c.status === "open");
export const summaries = all.map(summarizeCourse);
const { index, files } = reviewFiles(all);
globalThis.fetch = (async (url: string) => new Response(files.get(url))) as typeof fetch;
const packs = new Map<string, PracticePack>();
const packOf = (c: Course, l: Lesson): PracticePack => {
  const key = lessonKey(c.slug, l.slug);
  if (!packs.has(key)) packs.set(key, buildPack(all.find((x) => x.slug === c.slug)!, l.slug, all)!);
  return packs.get(key)!;
};
const whole = (c: Course) => all.find((x) => x.slug === c.slug)!;

const GUESS = 0.25;
const SLIP = 0.05;
/** Of the exercises a learner would get wrong, how many go right once they were shown the answer. */
const LEARNED = 0.5;

export async function live(learner: Learner, seed: number, days: number, looksAt: readonly number[]): Promise<Story> {
  const { sessions, extra = false, skips = false, full = () => false, inFull = false, away = () => false, right = 0.85, half = 1.3, gain = 2.1, topicOn = -1, ownEvery = 0, hopeless = false } = learner;
  const rng = seeded(seed);
  const memory = new Map<string, { half: number; at: number }>();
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
  const askLine = (again = false) => !hopeless && rng() < (again ? right + (1 - right) * LEARNED : right);
  const answer = (items: readonly Item[], day: number): Outcome[] =>
    items.flatMap((item): Outcome[] => {
      if (item.kind === "teach") study(item.key, day);
      if (!isScored(item)) return [];
      if (item.kind === "pairs") {
        const missed = item.pairs.filter((p) => !askWord(p.key, day)).map((p) => p.key);
        return [{ item, ok: missed.length === 0, retry: false, missed }];
      }
      return [{ item, ok: "word" in item ? askWord(item.key, day) : askLine(item.kind === "exercise" && item.key in state.mistakes), retry: false }];
    });

  let state = learner.start?.(summaries) ?? emptyState();
  for (const k of Object.keys(state.srs)) memory.set(k, { half: half * 2, at: -25 });
  const seen = new Map<string, string[]>();
  const story: Story = { looks: {}, sessions: 0, reviews: 0, row: 0, promises: 0, kept: 0, named: 0, asked: 0, falseLevelUp: 0, empty: 0, days: 0 };
  const topicCourse = summaries.find((c) => c.slug === "tieng-anh-a1")!;
  const topic = topicCourse.wordBank![0];
  /** what an end screen said, the lesson it came after (null after a review), and the day it speaks of */
  let promise: { day: number; told: Tomorrow; from: PracticePack | null } | null = null;
  /** Counts an end screen: kept, or what came otherwise. */
  const judge = (day: number, told: Tomorrow, otherwise: (string | false)[]) => {
    const broken = otherwise.filter((x) => x !== false);
    story.promises++;
    if (broken.length === 0) story.kept++;
    else if (process.env.WHY) console.log(`day ${day}`, JSON.stringify(told), broken.join("; "));
  };
  let row = 0;
  let fixed = 0;
  let passed = false;

  const record = (course: string | null, lesson: string | null, items: Item[], day: number, now: Date, own: string[], gone: string[]) => {
    const s = summarize(answer(items, day));
    const before = Object.keys(state.mistakes);
    if (course && lesson) seen.set(lessonKey(course, lesson), [...(seen.get(lessonKey(course, lesson)) ?? []), ...s.exerciseIds]);
    state = applyFinishSession(
      state,
      { course, lesson, accuracy: s.accuracy, correct: s.firstTry, bestCombo: s.bestCombo, words: s.words, exercises: [...s.exercises, ...gone.map((key) => ({ key, ok: true }))], lessonWords: own, xp: sessionXp(s) },
      now,
    );
    fixed += before.filter((k) => !(k in state.mistakes) && s.exercises.some((x) => x.key === k && x.ok)).length;
    story.sessions++;
  };
  const doInFull = (step: Extract<StudyStep, { kind: "lesson" }>, day: number, now: Date) => {
    const c = whole(step.course);
    const lesson = lessonsOf(c).find((l) => l.slug === step.lesson.slug)!;
    const answers = Object.fromEntries(lesson.steps.flatMap((s) => (s.type === "exercise" ? s.items : [])).map((x) => [x.id, askLine()]));
    for (const s of lesson.steps) if (s.type === "vocab") for (const w of s.words) study(vocabKey(c.slug, w.word), day);
    state = applyCompleteLesson(state, c.slug, lesson.slug, Math.round(right * 100), now, lesson.review ? "review" : "lesson", lessonOutcome(c, lesson, answers));
    row = 0;
  };
  const takeTest = (step: Extract<StudyStep, { kind: "test" }>, now: Date) => {
    const c = whole(step.course);
    const test = lessonsOf(c).find((l) => l.final)!;
    const bank = test.steps.flatMap((s) => (s.type === "exercise" ? s.items : []));
    const chapters = c.modules.filter((m) => !m.lessons.some((l) => l.final)).length;
    const answers = Object.fromEntries(drawFinal(bank, chapters, FINAL_PER_CHAPTER, [], rng).map((d) => [d.id, askLine()]));
    const score = percentScore(Object.values(answers).filter(Boolean).length, Object.keys(answers).length);
    state = applyCompleteLesson(state, c.slug, test.slug, score, now, "final", lessonOutcome(c, test, answers));
    row = 0;
  };

  for (let day = 0; day < days; day++) {
    const now = new Date(2027, 0, 1 + day, 20);
    const today = todayKey(now);
    // what was promised the day before is kept all the same
    const addsWord = ownEvery > 0 && day % ownEvery === ownEvery - 1;
    const adds = addsWord || day === topicOn;
    if (day === topicOn) state = applyToggleTopic(state, topicKey(topicCourse.slug, topic.id));
    if (addsWord) state = applyAddCustomWord(state, { word: `zz${"abcdefghijklmnopqrstuvwxyz"[Math.floor(day / 26)]}${"abcdefghijklmnopqrstuvwxyz"[day % 26]}`, meaning: `nghĩa ${day}`, example: "", ipa: "" }, now);
    if (!away(day)) {
      story.days++;
      if (full(day)) {
        const step = studyStep(summaries, state);
        if (step?.kind === "test") takeTest(step, now);
        else if (step?.kind === "lesson") doInFull(step, day, now);
        promise = null; // the day began with something else than the end screen spoke of
      }
      const times = typeof sessions === "number" ? sessions : sessions(day);
      for (let n = 0; ; n++) {
        const next = nextStep(summaries, state, today)!;
        if (n >= times && !(extra && next.reviewFirst)) break;
        if (skips && next.reviewFirst) {
          passed = !passed;
          if (passed) {
            next.reviewFirst = false;
            promise = null;
          }
        }
        if (next.study.kind === "lesson" && next.study.levelUp && !summaries.some((c) => courseStanding(c, state).passed)) story.falseLevelUp++;
        if (!next.reviewFirst && next.study.kind === "test") {
          if (promise && n === 0 && promise.day === day) judge(day, promise.told, [promise.told.kind !== "test" && "the test came"]);
          takeTest(next.study, now);
          promise = null;
          continue;
        }
        if (inFull && !next.reviewFirst && next.study.kind === "lesson") {
          doInFull(next.study, day, now);
          promise = null;
          continue;
        }
        const review = next.reviewFirst || next.study.kind === "done";
        const step = review || next.study.kind === "done" ? null : next.study;
        const pack = step ? packOf(step.course, step.lesson) : null;
        const data = await sessionData(index, state, today, pack ?? undefined);
        const old = { srs: state.srs, today, tts: true, rng, book: data.book, mistakes: data.mistakes, ...data.waiting(state) };
        const items = pack
          ? buildSession(pack, { ...old, stt: true, seen: seen.get(lessonKey(pack.course, pack.lesson)) ?? [], sessions: sessionsBefore(state, pack.course, pack.lesson) })
          : buildReview(old);
        if (items.length === 0) {
          story.empty++;
          break;
        }
        if (promise && n === 0 && promise.day === day) {
          const { told, from } = promise;
          const asked = new Set(items.filter(isScored).flatMap((x) => (x.kind === "pairs" ? x.pairs.map((p) => p.word.w) : "word" in x ? [x.word.w] : [])));
          const cards = items.flatMap((x) => (x.kind === "teach" ? [x] : []));
          story.named += told.again.length + told.fresh.length;
          story.asked += [...told.again, ...told.fresh].filter((w) => asked.has(w)).length;
          const { taught, added } = data.waiting(state);
          const queue = dueWords(state.srs, today, (k) => data.book.get(k) !== undefined);
          const learned = new Set([...queue, ...taught.map((x) => x.key)]);
          const old = new Set(items.filter(isScored).flatMap(itemWords).filter((k) => learned.has(k))).size;
          const mistakes = items.filter((x) => x.kind === "exercise" && x.from !== undefined).length;
          const theirs = cards.filter((x) => added.some((a) => a.key === x.key)).length;
          // what the learner added this morning may take places in a review; nothing else changed overnight
          const plan = reviewPlan({ words: queue.length, mistakes: dueMistakes(state.mistakes, today).length, taught: taught.length, added: added.length });
          const most = told.again.length + told.more;
          const least = most - (adds ? NEW_PLACES * (plan.added - told.added) : 0);
          judge(day, told, [
            told.kind !== (review ? "review" : "lesson") && `a ${review ? "review" : "lesson"} came`,
            ...told.again.map((w) => !asked.has(w) && `"${w}" not asked`),
            ...told.fresh.map((w) => !cards.some((x) => x.word.w === w) && `"${w}" not taught`),
            review && (old < least || old > most) && `${old} old words asked`,
            review && mistakes !== told.mistakes && `${mistakes} mistakes asked`,
            // of another lesson only the title is said
            told.next === null && (theirs < told.added || (!adds && theirs > told.added)) && `${theirs} of the learner's own words taught`,
            pack !== null && (told.next === null ? pack !== from : pack.title !== told.next) && `the lesson was "${pack.title}"`,
          ]);
        }
        const own = pack && !pack.review ? pack.words.map((w) => vocabKey(pack.course, w.w)) : [];
        record(pack?.course ?? null, pack?.lesson ?? null, items, day, now, own, data.gone);
        row = review && next.study.kind !== "done" ? row + 1 : 0;
        story.reviews += review ? 1 : 0;
        story.row = Math.max(story.row, row);
        const told = tomorrowOf({ state, book: data.book, study: studyStep(summaries, state), pack, today, waiting: data.waiting(state), missing: data.missing });
        promise = told && { day: day + 1, told, from: pack };
      }
    }
    if (looksAt.includes(day + 1)) {
      const waiting = (await sessionData(index, state, today)).waiting(state);
      const weekAgo = addDays(today, -7);
      story.looks[day + 1] = {
        met: Object.keys(state.srs).length,
        known: Math.round(Object.keys(state.srs).reduce((n, k) => n + recall(k, day + 1), 0)),
        due: Object.values(state.srs).filter((c) => c.due <= addDays(today, 1)).length,
        mistakesDue: Object.values(state.mistakes).filter((c) => c.due <= addDays(today, 1)).length,
        late: Object.values(state.srs).filter((c) => c.due < weekAgo).length,
        taught: waiting.taught.length,
        added: waiting.added.length,
        mistakes: Object.keys(state.mistakes).length,
        fixed,
        lessons: summaries.reduce((n, c) => n + courseStanding(c, state).covered, 0),
        levels: summaries.filter((c) => courseStanding(c, state).passed).length,
        topic: topic.words.filter((w) => state.srs[vocabKey(topicCourse.slug, w.word)]).length,
      };
    }
  }
  return story;
}
