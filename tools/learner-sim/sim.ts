import type { Lesson, LessonPart } from "@/content/types";
import { FINAL_PER_CHAPTER } from "@/content/review";
import { topicsIn } from "@/lib/bank";
import { bankMet, KNOWN, type Bunch } from "@/lib/bunch";
import { bunchData } from "@/lib/bunch-data";
import { chosen } from "@/lib/bunch-text";
import { getCourses, summarizeCourse } from "@/lib/content";
import { suggestCourseSlug } from "@/lib/course-utils";
import { dueMistakes, dueWords, NEW_PLACES, reviewPlan, spellingOf } from "@/lib/due";
import { lessonOutcome } from "@/lib/lesson-outcome";
import { courseStanding, currentLevel, isCovered, lessonsOf, stepHref, studyStep, type StudyStep } from "@/lib/learn-path";
import { nextStep } from "@/lib/next-step";
import { endedWith, HEARD_AGAIN, piecesToHear } from "@/lib/listen-again";
import { partsOf } from "@/lib/part-marks";
import { partToOpen } from "@/lib/parts";
import { isScored, itemWords, seeded, sessionXp, summarize, type Item, type PracticePack } from "@/lib/practice";
import { buildReview, buildSession, sessionsBefore } from "@/lib/practice-build";
import { buildBunch } from "@/lib/practice-bunch";
import { realAfter } from "@/lib/pack-parts";
import { buildPack } from "@/lib/practice-pack";
import { buildPart } from "@/lib/practice-parts";
import { sessionSeconds } from "@/lib/practice-time";
import {
  addDays,
  applyAddCustomWord,
  applyCompleteLesson,
  applyFinishSession,
  applyLeaveMarks,
  applyPutAside,
  applySkipRest,
  applyStoryRead,
  applyToggleTopic,
  dayNumber,
  emptyState,
  lessonKey,
  STORY_PLACE,
  todayKey,
  topicKey,
  vocabKey,
  type ProgressState,
} from "@/lib/progress-core";
import { storyLine, type ShelfCard } from "@/lib/stories";
import { sessionData, type SessionData } from "@/lib/review-data";
import { reviewFiles } from "@/lib/review-source";
import { percentScore } from "@/lib/scoring";
import { drawFinal, remember } from "@/lib/test-draw";
import { tomorrowOf, type Tomorrow } from "@/lib/tomorrow";
import { mindOf, type Learner, type Place } from "./learner";
import { watchOf } from "./watch";

/*
 * Made-up learners who study for months on the site's own code: what the home page puts first, which part of a lesson
 * it opens, how each session is put together, marked, timed and recorded, and what its end screen promises for the
 * next day. Only what they do and answer is made up (see learner.ts).
 */

export interface Look {
  /** words with a card, and how many of them the learner would recall */
  met: number;
  known: number;
  /** words due that day, and those more than a week late */
  due: number;
  late: number;
  /** words of lessons done in full never asked; words never taught: those added, and those that lessons gone through have left */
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

/** What a session was: a part of a lesson, a lesson as a whole, a chapter gone over, new words of the word bank, or a review of everything learned. */
export type SessionKind = LessonPart | "lesson" | "chapter" | "bunch" | "review";
/** The seconds a session takes: as it is put together, and with the questions that came back. */
export type Took = [planned: number, played: number];

/** How far a learner had come when the test of their level was first offered. */
export interface AtTest {
  day: number;
  /** the days they came, the sessions, and the reviews among them */
  days: number;
  sessions: number;
  reviews: number;
  /** of the level's words by topic, those met */
  bank: string;
  took: Took[];
  /** how many words the lessons asked of this learner teach, and which of them they were never taught */
  words: number;
  left: string[];
}

export interface Story {
  looks: Record<number, Look>;
  /** sessions finished, the reviews among them, and the days the learner came */
  sessions: number;
  reviews: number;
  days: number;
  /** reviews in a row while something is left to study, the longest */
  row: number;
  /** end screens that said what comes the next day, to a learner who came: how many were kept, and words named */
  promises: number;
  kept: number;
  named: number;
  asked: number;
  took: Partial<Record<SessionKind, Took[]>>;
  /** how many words were asked so many days after their day */
  waited: Record<number, number>;
  /** null: it never was */
  test: AtTest | null;
  /** promises broken: which, on what day, and how it was seen */
  broken: { what: string; day: number; how: string }[];
}

const all = (await getCourses()).filter((c) => c.status === "open");
const summaries = all.map(summarizeCourse);
const { index, files } = reviewFiles(all);
globalThis.fetch = (async (url: string) => new Response(files.get(url))) as typeof fetch;
const whole = (slug: string) => all.find((c) => c.slug === slug)!;
const outline = (slug: string) => summaries.find((c) => c.slug === slug)!;
const packs = new Map<string, PracticePack>();
const packOf = (course: string, lesson: string): PracticePack => {
  const key = lessonKey(course, lesson);
  if (!packs.has(key)) packs.set(key, buildPack(whole(course), lesson, all)!);
  return packs.get(key)!;
};
/** The words that some lessons teach, as they are spelled: their own, and those of the course's bank besides. */
const wordsOf = (lessons: readonly Lesson[]): string[] => [
  ...new Set(lessons.flatMap((l) => [...l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word) : [])), ...(l.extras ?? [])]).map((w) => w.toLowerCase())),
];

type LessonStep = Extract<StudyStep, { kind: "lesson" | "chapter" }>;
type TestStep = Extract<StudyStep, { kind: "test" }>;
/** A step with a practice page: neither a test nor the end of the last level. */
const lessonIn = (step: StudyStep): LessonStep | null => (step.kind === "lesson" || step.kind === "chapter" ? step : null);

/** The practice page that a button leads to, opened the way the page reads its address (see partOf in practice-session.tsx). */
function openAt(step: LessonStep, state: ProgressState): Place & { pack: PracticePack } {
  const { pathname, searchParams } = new URL(stepHref(step), "https://site");
  const [course, lesson] = pathname.split("/").slice(-2);
  const pack = packOf(course, lesson);
  if (!pack.parts) return { pack, part: null };
  const named = partsOf({ parts: pack.parts.names }).find((p) => p === searchParams.get("phan"));
  return { pack, part: named ?? partToOpen(state, outline(course), lessonsOf(outline(course)).find((l) => l.slug === lesson)!) };
}

/** A session as it stands on its first screen. */
interface Opened {
  place: Place;
  items: Item[];
  data: SessionData;
  /** of new words: which, and those of them the learner said they know */
  bunch?: { from: Bunch; topics: string[]; known: string[] };
}
/** What an end screen said, the lesson it came after (null after a review), and the day it speaks of. */
interface Promised {
  day: number;
  told: Tomorrow;
  from: PracticePack | null;
}

/** For who wants to know more of a life than its story tells (see whole.ts). */
export interface Told {
  /** every session, as it was played */
  session?: (kind: SessionKind, course: string | null, lesson: string | null, screens: readonly Item[], day: number) => void;
  /** a test taken, passed or not */
  test?: (course: string, score: number, day: number, state: ProgressState, recall: (key: string) => number) => void;
  /** a lesson done in full */
  full?: (course: string, lesson: Lesson, day: number) => void;
  /** a story of the site read, with all that is done with it */
  read?: (story: ShelfCard, day: number) => void;
  /** a day is over; `true` ends the story there */
  evening?: (day: number, study: StudyStep["kind"], state: ProgressState, recall: (key: string) => number) => boolean;
}

export async function live(learner: Learner, seed: number, days: number, looksAt: readonly number[], told: Told = {}): Promise<Story> {
  const { sessions, extra = false, skips = false, full = () => false, inFull = false, away = () => false, right = 0.85, topicOn = -1, knows = 0, ownEvery = 0, later = 0, leaves = 0, wanders = 0, start = emptyState, since = 25, level = "A1" } = learner;
  const theirs = outline(suggestCourseSlug(level));
  const rng = seeded(seed);
  const mind = mindOf(learner, rng);
  let state = start(summaries);
  mind.knew(state.srs, since);

  let day = 0;
  let now = new Date(0);
  let today = "";
  const story: Story = { looks: {}, sessions: 0, reviews: 0, days: 0, row: 0, promises: 0, kept: 0, named: 0, asked: 0, took: {}, waited: {}, test: null, broken: [] };
  const fail = (what: string, how: string) => void story.broken.push({ what, day: day + 1, how });
  const watch = watchOf(state, fail);
  // one the sessions of new words come to last: adding a topic already in would take it out
  const topic = topicsIn(theirs).at(-1)!;
  /** exercises and test questions met, by lesson, the oldest first */
  const seen = new Map<string, string[]>();
  const met = (lesson: string, ids: string[]) => void seen.set(lesson, remember(seen.get(lesson) ?? [], ids));
  let promise: Promised | null = null;
  let row = 0;
  let fixed = 0;
  let passed = false;

  const waitingNow = async () => (await sessionData(index, state, today, undefined, currentLevel(summaries, state)?.slug ?? null)).waiting(state);

  /** Puts a session together as practice-session.tsx does. */
  const opened = async (place: Place): Promise<Opened> => {
    const { pack, part } = place;
    const data = await sessionData(index, state, today, pack ?? undefined, currentLevel(summaries, state)?.slug ?? null);
    const old = { srs: state.srs, today, tts: true, rng, book: data.book, mistakes: data.mistakes, missing: data.missing, ...data.waiting(state) };
    const pieces = !pack || pack.review ? piecesToHear(state, data.pieces, seen.get(HEARD_AGAIN) ?? []) : [];
    if (!pack) return { place, data, items: buildReview({ ...old, pieces }) };
    const ctx = { ...old, pieces, stt: true, seen: seen.get(lessonKey(pack.course, pack.lesson)) ?? [], sessions: sessionsBefore(state, pack.course, pack.lesson) };
    return { place, data, items: part && part !== "words" ? buildPart(pack, part, ctx) : buildSession(pack, { ...ctx, words: part === "words" }) };
  };

  /** Puts a session of new words together as bunch-session.tsx does. */
  const openedBunch = async (): Promise<Opened | null> => {
    const data = await bunchData(index, state, today, summaries);
    if (!data?.bunch) return null;
    const from = data.bunch;
    const known: string[] = [];
    for (const x of from.words) if (known.length < KNOWN && chosen(from.words, known).some((p) => p?.key === x.key) && knows > 0 && rng() < knows) known.push(x.key);
    for (const k of known) mind.known(k, day);
    const fresh = chosen(from.words, known).flatMap((x) => (x ? [x.key] : []));
    const keyed = (keys: string[]) => keys.map((key) => ({ key, word: data.book.get(key)! }));
    if ([...fresh, ...known].some((k) => !data.book.get(k)?.ex)) fail("a new word without its example", [...fresh, ...known].join(", "));
    const items = buildBunch({ fresh: keyed(fresh), known: keyed(known) }, { srs: state.srs, today, tts: true, rng, book: data.book, mistakes: data.mistakes, missing: data.missing, ...data.waiting(state) });
    const topics = [...new Set(from.words.filter((x) => fresh.includes(x.key) || known.includes(x.key)).map((x) => topicKey(x.course, x.topic)))];
    return { place: { pack: null, part: null }, data, items, bunch: { from, topics, known } };
  };

  /** Plays a session to its end and records it as practice-session.tsx does; what the part left. */
  const finish = ({ place, items, data, bunch }: Opened): string[] => {
    const { pack, part } = place;
    for (const k of new Set(items.flatMap(itemWords))) {
      const card = state.srs[k];
      if (!card || card.due > today) continue;
      const late = dayNumber(today) - dayNumber(card.due);
      story.waited[late] = (story.waited[late] ?? 0) + 1;
    }
    const { screens, outcomes, marks } = mind.play(items, place, day, state.mistakes);
    const kind: SessionKind = bunch ? "bunch" : (part ?? (pack ? (pack.review ? "chapter" : "lesson") : "review"));
    told.session?.(kind, pack?.course ?? null, pack?.lesson ?? null, screens, day);
    (story.took[kind] ??= []).push([Math.round(sessionSeconds(items)), Math.round(sessionSeconds(screens))]);
    const s = summarize(outcomes);
    const before = state;
    state = applyFinishSession(
      state,
      {
        course: pack?.course ?? null,
        lesson: pack?.lesson ?? null,
        accuracy: s.accuracy,
        correct: outcomes.filter((o) => o.ok).length,
        bestCombo: s.bestCombo,
        words: s.words,
        exercises: [...s.exercises, ...data.gone.map((key) => ({ key, ok: true }))],
        lessonWords: pack && !pack.review ? pack.words.map((w) => vocabKey(pack.course, w.w)) : [],
        ...(part ? { part, marks } : {}),
        ...(bunch ? { bunch: { topics: bunch.topics, known: bunch.known } } : {}),
        xp: sessionXp(s),
      },
      now,
    );
    fixed += Object.keys(before.mistakes).filter((k) => !(k in state.mistakes) && s.exercises.some((x) => x.key === k && x.ok)).length;
    story.sessions++;
    const ended = endedWith(items);
    met(HEARD_AGAIN, s.exerciseIds.filter((x) => ended.includes(x)));
    if (!pack) {
      if (!bunch) story.reviews++;
      return marks;
    }
    met(lessonKey(pack.course, pack.lesson), s.exerciseIds.filter((x) => !ended.includes(x)));
    const course = outline(pack.course);
    if (courseStanding(course, state).covered < courseStanding(course, before).covered) fail("fewer lessons behind the learner than before", pack.title);
    return marks;
  };

  const doInFull = (step: LessonStep) => {
    const course = whole(step.course.slug);
    const lesson = lessonsOf(course).find((l) => l.slug === step.lesson.slug)!;
    const answers = Object.fromEntries(lesson.steps.flatMap((s) => (s.type === "exercise" ? s.items : [])).map((x) => [x.id, mind.askLine()]));
    for (const s of lesson.steps) if (s.type === "vocab") for (const w of s.words) mind.study(vocabKey(course.slug, w.word), day);
    state = applyCompleteLesson(state, course.slug, lesson.slug, Math.round(right * 100), now, lesson.review ? "review" : "lesson", lessonOutcome(course, lesson, answers));
    if (lesson.parts) state = applyLeaveMarks(state, course.slug, lesson.slug, ["heard:talk", ...(lesson.parts.hear || realAfter(course, lesson) ? ["hear", "heard:hear"] : [])]);
    told.full?.(course.slug, lesson, day);
    watch.close(step.course, step.lesson);
    row = 0;
  };

  const takeTest = (step: TestStep) => {
    watch.test(step.course);
    if (step.course.slug === theirs.slug && !story.test) {
      // two courses may teach one spelling: learned in either, it is known
      const known = new Set(mind.met().map(spellingOf));
      const words = wordsOf(watch.asked(theirs));
      story.test = { day: day + 1, days: story.days, sessions: story.sessions, reviews: story.reviews, bank: `${bankMet(theirs, topicsIn(theirs), state).met}/${bankMet(theirs, topicsIn(theirs), state).total}`, took: Object.values(story.took).flat(), words: words.length, left: words.filter((w) => !known.has(w)) };
    }
    const course = whole(step.course.slug);
    const test = lessonsOf(course).find((l) => l.final)!;
    const bank = test.steps.flatMap((s) => (s.type === "exercise" ? s.items : []));
    const chapters = course.modules.filter((m) => !m.lessons.some((l) => l.final)).length;
    const key = lessonKey(course.slug, test.slug);
    const drawn = drawFinal(bank, chapters, FINAL_PER_CHAPTER, seen.get(key) ?? [], rng).map((d) => d.id);
    met(key, drawn);
    const answers = Object.fromEntries(drawn.map((id) => [id, mind.askLine()]));
    const score = percentScore(Object.values(answers).filter(Boolean).length, drawn.length);
    state = applyCompleteLesson(state, course.slug, test.slug, score, now, "final", lessonOutcome(course, test, answers));
    told.test?.(course.slug, score ?? 0, day, state, (k) => mind.recall(k, day));
    row = 0;
  };

  /** What the end screen says of the next day. */
  const promised = ({ place, data }: Opened): Promised | null => {
    const study = studyStep(summaries, state);
    const ahead = (reviewFirst: boolean, waiting: number) => (study ? data.ahead(summaries, { state, study, reviewFirst, waiting }) : null);
    const told = tomorrowOf({ state, book: data.book, study, pack: place.pack, today, waiting: data.waiting(state), missing: data.missing, ahead });
    return told && { day: day + 1, told, from: place.pack };
  };
  /** Counts an end screen: kept, or what came otherwise. */
  const judge = (told: Tomorrow, otherwise: (string | false)[]) => {
    const broken = otherwise.filter((x) => x !== false);
    story.promises++;
    if (broken.length === 0) story.kept++;
    else fail("an end screen promised something else than the next day brought", `${broken.join("; ")}; it said ${JSON.stringify(told)}`);
  };
  /**
   * Holds what an end screen said against what the day opens on, and the lesson that comes then or after its review
   * (`study`). `adds`: the learner added words this morning; what was promised the day before is kept all the same.
   */
  const judgeSession = ({ told, from }: Promised, { place, items, data }: Opened, study: StudyStep, adds: boolean) => {
    const review = place.pack === null;
    const asked = new Set(items.filter(isScored).flatMap((x) => (x.kind === "pairs" ? x.pairs.map((p) => p.word.w) : "word" in x ? [x.word.w] : [])));
    const cards = items.flatMap((x) => (x.kind === "teach" ? [x] : []));
    story.named += told.again.length + told.fresh.length;
    story.asked += [...told.again, ...told.fresh].filter((w) => asked.has(w)).length;
    const { taught, added } = data.waiting(state);
    const queue = dueWords(state.srs, today, (k) => data.book.get(k) !== undefined);
    const learned = new Set([...queue, ...taught.map((x) => x.key)]);
    const old = new Set(items.filter(isScored).flatMap(itemWords).filter((k) => learned.has(k))).size;
    const mistakes = items.filter((x) => x.kind === "exercise" && x.from !== undefined).length;
    const own = cards.filter((x) => added.some((a) => a.key === x.key)).length;
    // what the learner added this morning may take places in a review; nothing else changed overnight
    const plan = reviewPlan({ words: queue.length, mistakes: dueMistakes(state.mistakes, today).length, taught: taught.length, added: added.length });
    const most = told.again.length + told.more;
    const least = most - (adds ? NEW_PLACES * (plan.added - told.added) : 0);
    const lesson = lessonIn(study);
    const { pack = null, part = null } = lesson ? openAt(lesson, state) : {};
    const text = part && part !== "words" ? (pack!.parts!.names[part] ?? null) : null;
    const said = told.next;
    judge(told, [
      told.kind !== (review ? "review" : "lesson") && `a ${review ? "review" : "lesson"} came`,
      ...told.again.map((w) => !asked.has(w) && `"${w}" not asked`),
      ...told.fresh.map((w) => !cards.some((x) => x.word.w === w) && `"${w}" not taught`),
      review && (old < least || old > most) && `${old} old words asked`,
      review && mistakes !== told.mistakes && `${mistakes} mistakes asked`,
      // of another lesson only the title is said, and the part
      (told.kind === "review" || !said || said.same) && (own < told.added || (!adds && own > told.added)) && `${own} of the learner's own words taught`,
      // nothing said of a lesson: after a review none is left, else it is the one just practised, as a whole
      !said && (told.kind === "review" ? pack !== null : pack !== from || part !== null) && `the lesson was "${pack?.title}", ${part}`,
      said !== null && (pack?.title !== said.title || (pack === from) !== said.same) && `the lesson was "${pack?.title}"`,
      said !== null && (part !== said.part || text !== said.text) && `the part was ${part}, "${text}"`,
    ]);
  };

  /** The same for a day that opens on new words: how many, of which topic, and the first of them. */
  const judgeBunch = ({ told }: Promised, { from }: { from: Bunch }) => {
    const words = from.words.slice(0, 8).map((x) => x.w);
    judge(told, [
      told.kind !== "bunch" && "new words came",
      told.bunch !== null && told.bunch.count !== words.length && `${words.length} new words`,
      told.bunch !== null && told.bunch.topic !== from.topic.title && `they were of "${from.topic.title}"`,
      ...(told.bunch?.words ?? []).map((w, i) => words[i] !== w && `"${w}" was not new word ${i + 1}`),
    ]);
  };

  for (; day < days; day++) {
    now = new Date(2027, 0, 1 + day, 20);
    today = todayKey(now);
    const addsWord = ownEvery > 0 && day % ownEvery === ownEvery - 1;
    const adds = addsWord || day === topicOn;
    if (day === topicOn && state.topics.includes(topicKey(theirs.slug, topic.id))) fail("the topic to add was in already", topic.title);
    if (day === topicOn) state = applyToggleTopic(state, topicKey(theirs.slug, topic.id));
    if (addsWord) state = applyAddCustomWord(state, { word: `zz${"abcdefghijklmnopqrstuvwxyz"[Math.floor(day / 26)]}${"abcdefghijklmnopqrstuvwxyz"[day % 26]}`, meaning: `nghĩa ${day}`, example: "", ipa: "" }, now);
    if (!away(day)) {
      story.days++;
      if (full(day)) {
        const step = studyStep(summaries, state);
        if (step?.kind === "test") takeTest(step);
        else if (step?.kind === "lesson") doInFull(step);
        promise = null; // the day began with something else than the end screen spoke of
      }
      const times = typeof sessions === "number" ? sessions : sessions(day);
      for (let n = 0; ; ) {
        const next = nextStep(summaries, state, today)!;
        if (n >= times && !(extra && next.reviewFirst)) break;
        const { study } = next;
        let { reviewFirst } = next;
        const said: Promised | null = promise?.day === day ? promise : null;
        promise = null;
        if (skips && reviewFirst) {
          passed = !passed;
          reviewFirst = !passed;
        }
        const goesPast = next.reviewFirst && !reviewFirst;
        if (study.kind === "lesson" && study.levelUp && !summaries.some((c) => courseStanding(c, state).passed)) fail("a level up without a test passed", study.course.title);

        if (!reviewFirst && study.kind === "test") {
          if (said && !goesPast) judge(said.told, [said.told.kind !== "test" && "the test came"]);
          takeTest(study);
          n++;
          continue;
        }
        // who goes past the review goes by the link under it, which leads to the lesson
        if (!next.reviewFirst && next.bunch?.now) {
          const session = await openedBunch();
          if (!session) {
            fail("new words offered that did not come", next.bunch.topic.title);
            break;
          }
          if (said && !adds) judgeBunch(said, session.bunch!);
          finish(session);
          row = 0;
          n++;
          promise = promised(session);
          continue;
        }
        if (!next.reviewFirst && next.story) {
          if (said && !adds) judge(said.told, [said.told.kind !== "story" && "a story came", said.told.story !== storyLine(next.story) && `it was "${next.story.vi}"`]);
          told.read?.(next.story, day);
          state = applyLeaveMarks(applyStoryRead(state, next.story.slug, now), STORY_PLACE, next.story.slug, ["asked", "point", "told"]);
          row = 0;
          n++;
          continue;
        }
        const step = reviewFirst ? null : lessonIn(study);
        if (inFull && step?.kind === "lesson") {
          doInFull(step);
          n++;
          continue;
        }
        let session = await opened(step ? openAt(step, state) : { pack: null, part: null });
        if (session.items.length === 0) {
          fail("a session with nothing to ask", step ? `${step.lesson.title}, ${session.place.part}` : "a review");
          break;
        }
        if (said && !goesPast) judgeSession(said, session, study, adds);

        const { part, owed = false } = step?.kind === "lesson" ? step : {};
        if (step && part) {
          const { course, lesson } = step;
          // "Để sau" stands beside the last part only
          if (part === "own" && rng() < later) {
            watch.led(step);
            watch.putAside(course, lesson, part, owed);
            state = applyPutAside(state, course.slug, lesson.slug, part);
            continue;
          }
          // "Bỏ qua phần còn lại" once the lesson is behind them
          if (!owed && isCovered(state, course, lesson) && rng() < leaves) {
            watch.close(course, lesson);
            state = applySkipRest(state, course.slug, lesson.slug);
            continue;
          }
          const others = !owed && rng() < wanders ? watch.unplayed(course, lesson).filter((p) => p !== part) : [];
          if (others.length > 0) session = await opened({ pack: session.place.pack, part: others[Math.floor(rng() * others.length)] });
        }
        if (step && (!part || session.place.part === part)) watch.led(step);

        const marks = finish(session);
        const { place } = session;
        if (step) watch.did(step.course, step.lesson, place.part, marks, owed);
        row = step === null && study.kind !== "done" ? row + 1 : 0;
        story.row = Math.max(story.row, row);
        n++;
        promise = promised(session);
      }
    }
    if (told.evening?.(day, studyStep(summaries, state)!.kind, state, (k) => mind.recall(k, day + 1))) break;
    if (looksAt.includes(day + 1)) {
      const waiting = await waitingNow();
      const tomorrow = addDays(today, 1);
      const weekAgo = addDays(today, -7);
      const count = (cards: ProgressState["srs"], due: (day: string) => boolean) => Object.values(cards).filter((c) => due(c.due)).length;
      story.looks[day + 1] = {
        met: Object.keys(state.srs).length,
        known: Math.round(Object.keys(state.srs).reduce((n, k) => n + mind.recall(k, day + 1), 0)),
        due: count(state.srs, (d) => d <= tomorrow),
        late: count(state.srs, (d) => d < weekAgo),
        taught: waiting.taught.length,
        added: waiting.added.length,
        mistakesDue: count(state.mistakes, (d) => d <= tomorrow),
        mistakes: Object.keys(state.mistakes).length,
        fixed,
        lessons: summaries.reduce((n, c) => n + courseStanding(c, state).covered, 0),
        levels: summaries.filter((c) => courseStanding(c, state).passed).length,
        topic: topic.words.filter((w) => state.srs[vocabKey(theirs.slug, w)]).length,
      };
    }
  }
  return story;
}
