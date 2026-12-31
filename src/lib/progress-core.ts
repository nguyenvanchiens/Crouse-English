import type { Course, Lesson, LessonPart, Level } from "@/content/types";
import { FINAL_PASS, FINAL_SLUG } from "@/content/review";
import { TAUGHT_BEFORE } from "@/content/twins";
import { askedLessons, isLevel } from "./course-utils";
import { CHANGED_COURSES, courseChanged, PARTS, withLater, withPart, withSkip } from "./part-marks";
import { RACE } from "@/content/race";
import { emptyDaily, questKey, questsFor } from "./quests";
import {
  POINTS,
  award,
  awardSession,
  awardFarm,
  awardWood,
  awardHunt,
  awardOffice,
  awardGame,
  awardVocab,
  buy,
  emptyPoints,
  emptyRewards,
  equip,
  MAX_FREEZES,
  parsePoints,
  parseRewards,
  raceBet,
  racePay,
  casinoBet,
  casinoPay,
  spend,
  type PointsState,
  type Reward,
  type RewardKind,
  type RewardsState,
} from "./points";

export const STORAGE_KEY = "ce:progress:v1";
/** Where the review's own records are kept a second time (see reviewCopy). */
export const REVIEW_KEY = "ce:review:v1";
/** Where the parts of the lessons are kept (see partsCopy). */
export const PARTS_KEY = "ce:parts:v1";

/** A level test taken: the highest level passed, the one to study, and the share of right answers. */
export interface LevelTest {
  level: Level;
  startLevel: Level;
  score: number;
  takenAt: string;
}

export interface LessonRecord { done: boolean; score: number | null; completedAt: string }
export interface Streak { current: number; lastDay: string | null }
export interface ProgressState {
  version: 1;
  learnerName: string | null;
  enrolled: string[];
  lessons: Record<string, LessonRecord>;
  streak: Streak;
  /** level = highest level passed; startLevel = the course level suggested to start with */
  /** the last level test */
  placement: LevelTest | null;
  /** every level test taken, the oldest first: how far the learner has come (see level-tests.ts) */
  levelTests: LevelTest[];
  /** spaced-repetition vocab cards, keyed by vocabKey(); box 0 = just missed */
  srs: Record<string, SrsCard>;
  /** word-bank topics the learner added to their review, keyed by topicKey() */
  topics: string[];
  /** learning points (see lib/points.ts) */
  points: PointsState;
  /** rewards bought with points: cosmetics and streak freezes */
  rewards: RewardsState;
  /** the learner's own vocabulary cards, in the order added; reviewed under customWordKey(word) */
  custom: CustomWord[];
  /** seconds of active study per day (todayKey), for the daily goal and the week report; last STUDY_KEEP_DAYS days */
  study: Record<string, number>;
  /** minutes a day the learner aims for, one of DAILY_GOALS */
  dailyGoal: number;
  /** the longest streak so far (the current one breaks; badges keep this) */
  bestStreak: number;
  /** quick-practice sessions (/luyen) finished, by lessonKey() */
  practiced: Record<string, PracticeRecord>;
  /** today's counts, for the day's quests */
  daily: DailyStats;
  /** the learner has picked a daily goal (asked once, at the end of the first session) */
  goalChosen: boolean;
  /** exercises done wrong, by exerciseKey(): when each is asked again (see MISTAKE_DAYS) */
  mistakes: Record<string, SrsCard>;
  /** review sessions of everything learned (/luyen/on-tap) */
  reviews: ReviewRecord;
  /** the last level test taken in each course, by course slug; the best score is in `lessons` */
  tests: Record<string, TestRecord>;
  /** what the short sessions of each lesson left behind, by lessonKey(): marks only ever added (see lib/part-marks) */
  parts: Record<string, string[]>;
  /** the lessons that were behind the learner when lessons got their short sessions: nothing leads them back into those */
  before: string[];
  /** the sessions of new words from the word bank (/luyen/tu-moi) */
  bunch: BunchRecord;
}

/**
 * Quick practice on one lesson: sessions finished, the best share right the first time, when first (not known of a
 * lesson last practised before that was kept) and last, and whether the lesson is behind the learner (decided when a
 * session ends, see applyFinishSession).
 */
export interface PracticeRecord { n: number; best: number; first?: string; at: string; covered: boolean }
/** Review sessions: how many, the best share right, when last, and how many in a row with no lesson between. */
export interface ReviewRecord { n: number; best: number; at: string; run: number }
/** Sessions of new words: when the last one was, and the topics (topicKey) the learner took out of their review, whose words are not brought on. */
export interface BunchRecord { at: string; off: string[] }
/**
 * A level test taken: when, its score, and the chapters to go over before the next, as the slugs of their reviews;
 * `revised` are those practised since.
 */
export interface TestRecord { at: string; score: number; weak: string[]; revised: string[] }
/** What was done on one day, for its quests. */
export interface DailyStats { day: string; sessions: number; correct: number; perfect: number; combo: number; words: number }

/** the daily goals to choose from, in minutes */
export const DAILY_GOALS = [5, 10, 15, 20, 30, 60, 120] as const;
export const DEFAULT_DAILY_GOAL = 10;
const STUDY_KEEP_DAYS = 120;
export interface CustomWord { word: string; meaning: string; example: string; ipa: string; addedAt: string }
export interface SrsCard { box: number; due: string }
export interface CourseProgress { done: number; total: number; percent: number; nextLesson: Lesson | null }

export function emptyState(): ProgressState {
  return {
    version: 1,
    learnerName: null,
    enrolled: [],
    lessons: {},
    streak: { current: 0, lastDay: null },
    placement: null,
    levelTests: [],
    srs: {},
    topics: [],
    points: emptyPoints(),
    rewards: emptyRewards(),
    custom: [],
    study: {},
    dailyGoal: DEFAULT_DAILY_GOAL,
    bestStreak: 0,
    practiced: {},
    daily: emptyDaily(""),
    goalChosen: false,
    mistakes: {},
    reviews: emptyReviews(),
    tests: {},
    parts: {},
    before: [],
    bunch: { at: "", off: [] },
  };
}

const emptyReviews = (): ReviewRecord => ({ n: 0, best: 0, at: "", run: 0 });

/** Lessons whose slug changed: progress saved under the old key carries over to the new one. */
export const RENAMED_LESSONS: Record<string, string> = {
  "tieng-anh-b1/bi-dong-nang-cao": "tieng-anh-b1/bi-dong-moi-thi",
  "tieng-anh-b1/tuong-lai-nang-cao": "tieng-anh-b1/tuong-lai-tiep-dien-hoan-thanh",
  "tieng-anh-b2/dieu-kien-nang-cao": "tieng-anh-b2/dieu-kien-khong-chi-if",
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function savedRecord(raw: string | null): Record<string, unknown> | null {
  try {
    const data: unknown = raw === null ? null : JSON.parse(raw);
    return isRecord(data) ? data : null;
  } catch {
    return null;
  }
}

/**
 * The mistakes, the reviews and the tests, kept apart as well: a page opened before the site knew of them (a tab left
 * open, the copy an installed app shows offline) saves the progress without them.
 */
export const reviewCopy = ({ mistakes, reviews, tests }: ProgressState): Pick<ProgressState, "mistakes" | "reviews" | "tests"> => ({ mistakes, reviews, tests });

/**
 * The parts of the lessons, kept apart only: such a page would save the progress without them, and they would be gone;
 * with the courses that had changed by then. `savedState` is the progress as it is saved, without them.
 */
export const partsCopy = ({ parts, before }: ProgressState): { marks: ProgressState["parts"]; before: string[]; courses: string[] } => ({ marks: parts, before, courses: [...CHANGED_COURSES] });
export function savedState(state: ProgressState): Omit<ProgressState, "parts" | "before"> {
  const saved: Partial<ProgressState> = { ...state };
  delete saved.parts;
  delete saved.before;
  return saved as Omit<ProgressState, "parts" | "before">;
}

/** The lessons behind a learner who comes from before a course changed: done in full, practised enough, a test passed. */
const behind = ({ lessons, practiced }: ProgressState): string[] => [
  ...new Set([
    ...Object.entries(lessons).flatMap(([k, l]) => (l.done && (!k.endsWith(`/${FINAL_SLUG}`) || (l.score ?? 0) >= FINAL_PASS) ? [k] : [])),
    ...Object.entries(practiced).flatMap(([k, p]) => (p.covered ? [k] : [])),
  ]),
];

/**
 * The progress saved; `copy` is what was kept of the review, used when the progress was saved without it, and `parts`
 * what was kept of the lessons' parts: without it this learner comes from before there were any, and in a course whose
 * change it does not name, from before that change: but not in a lesson with parts gone through, which a page opened
 * before the change has saved again.
 */
export function parseState(raw: string | null, copy: string | null = null, parts: string | null = null): ProgressState {
  const state = parseMain(raw, copy);
  const kept = savedRecord(parts);
  if (kept === null) return { ...state, before: behind(state) };
  // the first of them did not say so
  const known = kept.courses === undefined ? CHANGED_COURSES.slice(0, 1) : strings(kept.courses);
  const later = CHANGED_COURSES.filter((c) => !known.includes(c));
  const marks = isRecord(kept.marks) ? Object.fromEntries(Object.entries(kept.marks).map(([k, v]) => [k, strings(v)])) : {};
  const from = behind(state).filter((k) => !marks[k]?.length && later.some((c) => k.startsWith(`${courseChanged(c)}/`)));
  return { ...state, parts: marks, before: [...new Set([...strings(kept.before), ...from])] };
}

function parseMain(raw: string | null, copy: string | null): ProgressState {
  const data = savedRecord(raw);
  if (data?.version !== 1) return emptyState();
  const review = data.mistakes === undefined ? (savedRecord(copy) ?? {}) : data;
  const base = emptyState();
  const streak = data.streak;
  const placement = parseLevelTest(data.placement);
  const levelTests = (Array.isArray(data.levelTests) ? data.levelTests : []).flatMap((t) => parseLevelTest(t) ?? []);
  return {
    version: 1,
    learnerName: typeof data.learnerName === "string" ? data.learnerName : null,
    enrolled: Array.isArray(data.enrolled) ? data.enrolled.filter((s): s is string => typeof s === "string") : [],
    lessons: isRecord(data.lessons)
      ? Object.fromEntries(
          Object.entries(data.lessons)
            .filter((e): e is [string, LessonRecord] => isLessonRecord(e[1]))
            .map(([k, v]) => [RENAMED_LESSONS[k] ?? k, v]),
        )
      : {},
    srs: parseCards(data.srs),
    topics: Array.isArray(data.topics) ? [...new Set(data.topics.filter((t): t is string => typeof t === "string"))] : [],
    points: parsePoints(data.points),
    rewards: parseRewards(data.rewards),
    custom: parseCustomWords(data.custom),
    study: isRecord(data.study)
      ? Object.fromEntries(
          Object.entries(data.study).filter((e): e is [string, number] => /^\d{4}-\d{2}-\d{2}$/.test(e[0]) && typeof e[1] === "number" && e[1] >= 0),
        )
      : {},
    dailyGoal: (DAILY_GOALS as readonly unknown[]).includes(data.dailyGoal) ? (data.dailyGoal as number) : DEFAULT_DAILY_GOAL,
    bestStreak: Number.isInteger(data.bestStreak) && (data.bestStreak as number) >= 0 ? (data.bestStreak as number) : 0,
    practiced: isRecord(data.practiced)
      ? Object.fromEntries(Object.entries(data.practiced).flatMap(([k, v]) => (isPracticeRecord(v) ? [[k, parsePractice(v)]] : [])))
      : {},
    daily: parseDaily(data.daily),
    goalChosen: data.goalChosen === true,
    mistakes: parseCards(review.mistakes),
    reviews: parseReviews(review.reviews),
    tests: isRecord(review.tests)
      ? Object.fromEntries(Object.entries(review.tests).flatMap(([k, v]) => (isTestRecord(v) ? [[k, { at: v.at, score: v.score, weak: strings(v.weak), revised: strings(v.revised) }]] : [])))
      : {},
    parts: {},
    before: [],
    bunch: isRecord(data.bunch) ? { at: isIsoDate(data.bunch.at) ? data.bunch.at : "", off: strings(data.bunch.off) } : base.bunch,
    streak:
      isRecord(streak) && Number.isInteger(streak.current) && (streak.current as number) >= 0
        ? { current: streak.current as number, lastDay: typeof streak.lastDay === "string" ? streak.lastDay : null }
        : base.streak,
    placement,
    // only the last one was kept once
    levelTests: levelTests.length === 0 && placement ? [placement] : levelTests,
  };
}

function parseLevelTest(t: unknown): LevelTest | null {
  if (!isRecord(t) || !isLevel(typeof t.level === "string" ? t.level : null) || typeof t.score !== "number" || !isIsoDate(t.takenAt)) return null;
  const level = t.level as Level;
  return { level, startLevel: isLevel(typeof t.startLevel === "string" ? t.startLevel : null) ? (t.startLevel as Level) : legacyStartLevel(level), score: t.score, takenAt: t.takenAt };
}

const LEVEL_ORDER: Level[] = ["A1", "A2", "B1", "B2", "C1"];

/** Before startLevel existed, `level` meant "highest level passed" (A1 also for "none"). */
function legacyStartLevel(level: Level): Level {
  if (level === "A1") return "A1";
  return LEVEL_ORDER[Math.min(LEVEL_ORDER.indexOf(level) + 1, LEVEL_ORDER.length - 1)];
}

function isIsoDate(v: unknown): v is string {
  return typeof v === "string" && !Number.isNaN(Date.parse(v));
}

type SavedPractice = Omit<PracticeRecord, "first" | "covered"> & { first?: unknown; covered?: unknown };

function isPracticeRecord(v: unknown): v is SavedPractice {
  return isRecord(v) && Number.isInteger(v.n) && (v.n as number) > 0 && typeof v.best === "number" && v.best >= 0 && v.best <= 100 && isIsoDate(v.at);
}

/** Before `covered` was kept, two sessions put a lesson behind the learner: those stay there. */
function parsePractice(v: SavedPractice): PracticeRecord {
  return { n: v.n, best: v.best, ...(isIsoDate(v.first) ? { first: v.first } : {}), at: v.at, covered: v.covered === undefined ? v.n >= COVER_AFTER : v.covered === true };
}

function parseReviews(v: unknown): ReviewRecord {
  const count = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;
  if (!isRecord(v) || !count(v.n) || v.n === 0 || !isIsoDate(v.at)) return emptyReviews();
  return { n: v.n, best: typeof v.best === "number" ? Math.max(0, Math.min(100, v.best)) : 0, at: v.at, run: count(v.run) ? v.run : 0 };
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function isTestRecord(v: unknown): v is TestRecord {
  return isRecord(v) && isIsoDate(v.at) && typeof v.score === "number" && Array.isArray(v.weak);
}

function parseCards(v: unknown): Record<string, SrsCard> {
  return isRecord(v) ? Object.fromEntries(Object.entries(v).filter((e): e is [string, SrsCard] => isSrsCard(e[1]))) : {};
}

function parseDaily(v: unknown): DailyStats {
  if (!isRecord(v) || typeof v.day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v.day)) return emptyDaily("");
  const n = (x: unknown) => (Number.isInteger(x) && (x as number) >= 0 ? (x as number) : 0);
  return { day: v.day, sessions: n(v.sessions), correct: n(v.correct), perfect: n(v.perfect), combo: n(v.combo), words: n(v.words) };
}

function isSrsCard(v: unknown): v is SrsCard {
  return (
    isRecord(v) &&
    Number.isInteger(v.box) &&
    (v.box as number) >= 0 &&
    typeof v.due === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.due)
  );
}

function isLessonRecord(v: unknown): v is LessonRecord {
  return (
    isRecord(v) &&
    typeof v.done === "boolean" &&
    (v.score === null || typeof v.score === "number") &&
    isIsoDate(v.completedAt)
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

export function todayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** A day's number, one more than the day before it. */
export function dayNumber(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

export function nextStreak(streak: Streak, today: string): Streak {
  if (streak.lastDay === null) return { current: 1, lastDay: today };
  const diff = dayNumber(today) - dayNumber(streak.lastDay);
  // one day back is a time-zone change; further back means the stored day is bogus
  if (diff === 0 || diff === -1) return streak;
  if (diff === 1) return { current: streak.current + 1, lastDay: today };
  return { current: 1, lastDay: today };
}

/** The streak to show today; with a streak freeze in hand, one missed day does not break it yet. */
export function displayStreak(streak: Streak, today: string, freezes = 0): number {
  if (streak.lastDay === null) return 0;
  const diff = dayNumber(today) - dayNumber(streak.lastDay);
  if (diff === 2 && freezes > 0) return streak.current;
  return diff >= -1 && diff <= 1 ? streak.current : 0;
}

/**
 * Records activity today: advances the streak (spending a streak freeze if exactly one day
 * was missed), then pays the first-of-day and streak-milestone points.
 */
function recordActivity(state: ProgressState, now: Date): ProgressState {
  const today = todayKey(now);
  const last = state.streak.lastDay;
  const missedOne = last !== null && dayNumber(today) - dayNumber(last) === 2;
  let next: ProgressState;
  if (missedOne && state.rewards.freezes > 0) {
    next = {
      ...state,
      streak: { current: state.streak.current + 1, lastDay: today },
      rewards: { ...state.rewards, freezes: state.rewards.freezes - 1 },
      points: { ...state.points, log: [{ at: now.toISOString(), amount: 0, reason: "Dùng thẻ đóng băng chuỗi: chuỗi ngày học được giữ" }, ...state.points.log].slice(0, 50) },
    };
  } else {
    next = { ...state, streak: nextStreak(state.streak, today) };
  }
  let points = award(next.points, `${DAY_KEY}${today}`, POINTS.firstOfDay, "Ngày học mới", now);
  for (const [days, amount] of Object.entries(POINTS.streak)) {
    if (next.streak.current >= Number(days)) points = award(points, `streak:${days}`, amount, `Chuỗi ${days} ngày học liên tiếp`, now);
  }
  return { ...next, points, bestStreak: Math.max(next.bestStreak, next.streak.current) };
}

const DAY_KEY = "day:";
/** The days with study on them, oldest first: each left a key when it was counted (see recordActivity), and none is ever thinned out. */
export const studyDays = (state: ProgressState): string[] =>
  state.points.awarded.flatMap((k) => (k.startsWith(DAY_KEY) ? [k.slice(DAY_KEY.length)] : [])).sort();

/** How many days somebody has studied: no fewer than their longest chain, which may be older than those keys. */
export const daysStudied = (state: ProgressState): number => Math.max(studyDays(state).length, state.bestStreak);

/** Seconds of study on a day. */
export const studySeconds = (state: ProgressState, day: string): number => state.study[day] ?? 0;

/** The `n` days up to and including `today`, oldest first. */
export function lastDays(today: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
}

/**
 * Adds active study time (the timer on lessons, games and reviews reports it in small slices). Reaching the
 * daily goal also counts as a day of study for the streak, as finishing a lesson does.
 */
export function applyStudyTime(state: ProgressState, seconds: number, now: Date): ProgressState {
  const add = Math.max(0, Math.min(Math.round(seconds), 300));
  if (add === 0) return state;
  const today = todayKey(now);
  const before = studySeconds(state, today);
  const after = before + add;
  const oldest = addDays(today, -STUDY_KEEP_DAYS);
  const study = Object.fromEntries([...Object.entries(state.study).filter(([d]) => d > oldest), [today, after]]);
  const next = { ...state, study };
  const goal = state.dailyGoal * 60;
  return before < goal && after >= goal ? applyQuestAwards(recordActivity(next, now), now) : next;
}

export function applyDailyGoal(state: ProgressState, minutes: number): ProgressState {
  return (DAILY_GOALS as readonly number[]).includes(minutes) ? { ...state, dailyGoal: minutes, goalChosen: true } : state;
}

/**
 * The goal to offer when it is asked for: five minutes, as the home page promises, to a learner still on the
 * default; the one already set otherwise, up to the twenty minutes the question offers.
 */
export const suggestedGoal = (state: ProgressState): number => (state.dailyGoal === DEFAULT_DAILY_GOAL ? 5 : Math.min(state.dailyGoal, 20));

/** Today's counts (fresh ones on a new day). */
export const dailyOf = (state: ProgressState, today: string): DailyStats => (state.daily.day === today ? state.daily : emptyDaily(today));

/** Pays each of today's quests that is done and not paid yet. */
export function applyQuestAwards(state: ProgressState, now: Date): ProgressState {
  const today = todayKey(now);
  let points = state.points;
  for (const q of questsFor(today, dailyOf(state, today), studySeconds(state, today) / 60, state.dailyGoal)) {
    if (q.progress >= q.target) points = award(points, questKey(today, q.id), q.reward, `Nhiệm vụ: ${q.title}`, now);
  }
  return points === state.points ? state : { ...state, points };
}

/** Words the learner has remembered at least twice in a row in the review (box 2 and up). */
export const wordsRemembered = (state: ProgressState): number => Object.values(state.srs).filter((c) => c.box >= 2).length;

export function lessonKey(courseSlug: string, lessonSlug: string): string {
  return `${courseSlug}/${lessonSlug}`;
}

export function courseProgress(course: Course, state: ProgressState): CourseProgress {
  const lessons = askedLessons(course, state.before);
  const isDone = (l: Lesson) => state.lessons[lessonKey(course.slug, l.slug)]?.done === true;
  const done = lessons.filter(isDone).length;
  const total = lessons.length;
  return {
    done,
    total,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    nextLesson: lessons.find((l) => !isDone(l)) ?? null,
  };
}

export type CertificateStatus =
  | { status: "incomplete" }
  | { status: "final-failed"; finalScore: number }
  | { status: "earned"; finalScore?: number };


/** The certificate needs every lesson done and, if the course has a final test, a pass on it. */
export function certificateStatus(course: Course, state: ProgressState): CertificateStatus {
  const cp = courseProgress(course, state);
  if (cp.done < cp.total) return { status: "incomplete" };
  const final = course.modules.flatMap((m) => m.lessons).find((l) => l.final);
  if (!final) return { status: "earned" };
  const score = state.lessons[lessonKey(course.slug, final.slug)]?.score ?? 0;
  return score >= FINAL_PASS ? { status: "earned", finalScore: score } : { status: "final-failed", finalScore: score };
}

/** When the last of a course's lessons was done in full; one added since then does not move the day. */
export function lastCompletedAt(course: Course, state: ProgressState): string | null {
  let latest: string | null = null;
  for (const l of askedLessons(course, state.before)) {
    const rec = state.lessons[lessonKey(course.slug, l.slug)];
    if (rec?.done && (latest === null || rec.completedAt > latest)) latest = rec.completedAt;
  }
  return latest;
}

export function applyEnroll(state: ProgressState, courseSlug: string): ProgressState {
  if (state.enrolled.includes(courseSlug)) return state;
  return { ...state, enrolled: [...state.enrolled, courseSlug] };
}

/** What a finished lesson leaves for the review. */
export interface LessonOutcome {
  /** its exercises, by exerciseKey(), right or wrong the first time */
  exercises?: Asked[];
  /** a level test: the chapters to go over again, as the slugs of their reviews */
  weak?: string[];
}

/** A chapter that went badly in a level test is ticked off once its review is practised, or done again in full. */
function tickChapter(tests: Record<string, TestRecord>, courseSlug: string, lessonSlug: string): Record<string, TestRecord> {
  const t = tests[courseSlug];
  if (!t || !t.weak.includes(lessonSlug) || t.revised.includes(lessonSlug)) return tests;
  return { ...tests, [courseSlug]: { ...t, revised: [...t.revised, lessonSlug] } };
}

export function applyCompleteLesson(
  state: ProgressState,
  courseSlug: string,
  lessonSlug: string,
  score: number | null,
  now: Date,
  kind: "lesson" | "review" | "final" = "lesson",
  outcome: LessonOutcome = {},
): ProgressState {
  const key = lessonKey(courseSlug, lessonSlug);
  const prev = state.lessons[key];
  const best =
    score === null ? (prev?.score ?? null) : prev?.score != null ? Math.max(prev.score, score) : score;
  // a level test counts from the day it is first passed, whatever came before
  const passes = kind === "final" && (best ?? 0) >= FINAL_PASS && (prev?.score ?? 0) < FINAL_PASS;
  // its words get no day of their own here: the sessions ask them for the first time, a few at once (see neverAsked)
  let mistakes = state.mistakes;
  let filed = 0;
  for (const x of kind === "final" ? [] : (outcome.exercises ?? [])) {
    if (!x.ok && !(x.key in mistakes) && filed++ >= MISTAKES_A_LESSON) continue;
    mistakes = mistakeCard(mistakes, x.key, x.ok, todayKey(now));
  }
  const next = recordActivity(
    {
      ...applyEnroll(state, courseSlug),
      mistakes,
      reviews: { ...state.reviews, run: 0 },
      tests:
        kind === "final"
          ? { ...state.tests, [courseSlug]: { at: now.toISOString(), score: score ?? 0, weak: outcome.weak ?? [], revised: [] } }
          : tickChapter(state.tests, courseSlug, lessonSlug),
      lessons: {
        ...state.lessons,
        [key]: { done: true, score: best, completedAt: prev?.done && !passes ? prev.completedAt : now.toISOString() },
      },
    },
    now,
  );
  let points = next.points;
  if (kind === "review") points = award(points, `lesson:${key}`, POINTS.review, "Xong bài ôn tập chương", now);
  else if (kind === "lesson") points = award(points, `lesson:${key}`, POINTS.lesson, "Xong một bài học", now);
  if (best !== null && best >= 80) points = award(points, `s80:${key}`, POINTS.score80, "Đạt từ 80% trở lên", now);
  if (best === 100) points = award(points, `s100:${key}`, POINTS.score100, "Đạt điểm tuyệt đối", now);
  if (kind === "final" && best !== null && best >= FINAL_PASS) {
    points = award(points, `final:${courseSlug}`, POINTS.finalPass, "Vượt qua bài kiểm tra cuối khóa", now);
  }
  return { ...next, points };
}

export function applyLearnerName(state: ProgressState, name: string): ProgressState {
  const trimmed = name.trim();
  return { ...state, learnerName: trimmed === "" ? null : trimmed };
}

/** So many level tests are kept. */
const LEVEL_TESTS = 40;

export function applyPlacement(
  state: ProgressState,
  level: Level,
  startLevel: Level,
  score: number,
  now: Date,
): ProgressState {
  const placement: LevelTest = { level, startLevel, score, takenAt: now.toISOString() };
  return {
    ...state,
    placement,
    levelTests: [...state.levelTests, placement].slice(-LEVEL_TESTS),
    points: award(state.points, "placement", POINTS.placement, "Làm bài kiểm tra trình độ", now),
  };
}

// ---- spaced repetition (Leitner boxes) for vocabulary ----

/**
 * Days until the next review after a correct answer, by the box the card moves into: each a little more
 * than twice the one before, less than Anki's 2.5. With the word bank on the way there are 5,600 words to keep: made-up
 * learners (tools/learner-sim/whole.ts) meet them all in 442 hours like this and in 521 with 1, 2, 4, 7, 15, 30, 60, 120,
 * and would recall 97 in 100 of them against 99.
 */
export const SRS_INTERVALS = [1, 3, 7, 16, 35, 80, 180, 365];

/** Days until an exercise done wrong is asked again: after the mistake, then after a right answer. */
export const MISTAKE_DAYS = [2, 7];
/** New mistakes a full lesson files, at most, its first ones: its fourteen exercises turn around the same few points. */
export const MISTAKES_A_LESSON = 3;

export function vocabKey(courseSlug: string, word: string): string {
  return `${courseSlug}/${word.toLowerCase()}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return todayKey(new Date(y, m - 1, d + n));
}

/** A card never reviewed is due; otherwise it is due once its day has come. */
export function isDue(card: SrsCard | undefined, today: string): boolean {
  return card === undefined || card.due <= today;
}

export function applyReviewWord(state: ProgressState, key: string, remembered: boolean, now: Date): ProgressState {
  const today = todayKey(now);
  const prev = state.srs[key];
  const box = remembered ? Math.min((prev?.box ?? 0) + 1, SRS_INTERVALS.length) : 0;
  const due = addDays(today, remembered ? SRS_INTERVALS[box - 1] : 1);
  const next = recordActivity({ ...state, srs: { ...state.srs, [key]: { box, due } } }, now);
  if (!remembered) return next;
  const d = dailyOf(next, today);
  return applyQuestAwards({ ...next, points: awardVocab(next.points, today, now), daily: { ...d, words: d.words + 1 } }, now);
}

/** The key a word has at the level below that teaches it too. */
const TWIN = new Map(Object.entries(TAUGHT_BEFORE).flatMap(([course, before]) => Object.entries(before).flatMap(([level, words]) => words.map((w) => [vocabKey(course, w), vocabKey(level, w)] as const))));
/** A word's card; of one that a level below teaches too, the card it got there until it has its own. */
export const cardOf = (srs: Record<string, SrsCard>, key: string): SrsCard | undefined => srs[key] ?? srs[TWIN.get(key) ?? key];

/**
 * A word met in a quick-practice session: right moves it to the next box when it is due (or new), and leaves
 * it alone when it is not due yet, so two sessions in a day do not skip a box; wrong sends it back to the first.
 */
export function practiceCard(srs: Record<string, SrsCard>, key: string, ok: boolean, today: string): Record<string, SrsCard> {
  const prev = cardOf(srs, key);
  if (!ok) return { ...srs, [key]: { box: 0, due: addDays(today, 1) } };
  if (prev && prev.due > today) return srs;
  const box = Math.min((prev?.box ?? 0) + 1, SRS_INTERVALS.length);
  return { ...srs, [key]: { box, due: addDays(today, SRS_INTERVALS[box - 1]) } };
}

/** The key an exercise is filed under when it is done wrong; its copy in a chapter review ("…-r") is the same one. */
export const exerciseKey = (courseSlug: string, exerciseId: string): string => `${courseSlug}/${exerciseId.replace(/-r$/, "")}`;

/**
 * An exercise answered: wrong files it (or starts it again) for MISTAKE_DAYS[0] days on; right, once its day has
 * come, moves it on, and after the last of MISTAKE_DAYS lets it go. A right answer before its day changes nothing.
 */
export function mistakeCard(mistakes: Record<string, SrsCard>, key: string, ok: boolean, today: string): Record<string, SrsCard> {
  if (!ok) return { ...mistakes, [key]: { box: 0, due: addDays(today, MISTAKE_DAYS[0]) } };
  const prev = mistakes[key];
  if (!prev || prev.due > today) return mistakes;
  const box = prev.box + 1;
  if (box < MISTAKE_DAYS.length) return { ...mistakes, [key]: { box, due: addDays(today, MISTAKE_DAYS[box]) } };
  const rest = { ...mistakes };
  delete rest[key];
  return rest;
}

/** Something asked, by its key, and whether it was right the first time. */
export interface Asked { key: string; ok: boolean }

/** What a finished quick-practice session reports. */
export interface SessionInput {
  /** the lesson practised; both null for a review of everything learned */
  course: string | null;
  lesson: string | null;
  /** percent right the first time */
  accuracy: number;
  /** right answers, second tries included */
  correct: number;
  bestCombo: number;
  words: Asked[];
  /** exercises asked, by exerciseKey() */
  exercises?: Asked[];
  /** every word the lesson teaches: it is behind the learner only once all have been met */
  lessonWords?: string[];
  /** the part of the lesson this was, and what it left (see lib/part-marks) */
  part?: LessonPart;
  marks?: readonly string[];
  /** of a session of new words: the topics (topicKey) they are from, and the words (their keys) the learner said they know */
  bunch?: { topics: readonly string[]; known: readonly string[] };
  xp: number;
}
/** A word the learner knew before it was taught, and then got right: asked again after SRS_INTERVALS[3] days, 16. */
const KNOWN_BOX = 4;

/** A lesson is behind the learner after this many sessions, its words all met and one session this good… */
export const COVER_AFTER = 2;
export const COVER_BEST = 60;
/** …or after this many whatever they were like: practice is never a wall. */
export const COVER_ANYWAY = 4;

/**
 * A finished quick-practice session, on a lesson, on new words or a review: a day of study (the streak), its words and
 * exercises filed for their next day, today's counts and quests, and its points (capped a day). A lesson's
 * also keeps the lesson's practice record and puts the course in "my courses".
 */
export function applyFinishSession(state: ProgressState, s: SessionInput, now: Date): ProgressState {
  const today = todayKey(now);
  const next = recordActivity(s.course === null ? state : applyEnroll(state, s.course), now);
  let srs = next.srs;
  for (const w of s.words) {
    const known = w.ok && s.bunch?.known.includes(w.key) && cardOf(srs, w.key) === undefined;
    srs = known ? { ...srs, [w.key]: { box: KNOWN_BOX, due: addDays(today, SRS_INTERVALS[KNOWN_BOX - 1]) } } : practiceCard(srs, w.key, w.ok, today);
  }
  let mistakes = next.mistakes;
  for (const x of s.exercises ?? []) mistakes = mistakeCard(mistakes, x.key, x.ok, today);
  let { practiced, reviews, tests, parts, topics, bunch } = next;
  if (s.course !== null && s.lesson !== null) {
    const key = lessonKey(s.course, s.lesson);
    if (s.part) parts = { ...parts, [key]: withPart(marksOf(next, key), s.part, s.marks) };
    const prev = practiced[key];
    const n = (prev?.n ?? 0) + 1;
    const best = Math.max(prev?.best ?? 0, Math.round(s.accuracy));
    const met = (s.lessonWords ?? []).every((k) => cardOf(srs, k) !== undefined);
    const covered = prev?.covered === true || n >= COVER_ANYWAY || (n >= COVER_AFTER && best >= COVER_BEST && met);
    practiced = { ...practiced, [key]: { n, best, first: prev?.first ?? prev?.at ?? now.toISOString(), at: now.toISOString(), covered } };
    reviews = { ...reviews, run: 0 };
    tests = tickChapter(tests, s.course, s.lesson);
  } else if (s.bunch) {
    const from = s.bunch.topics;
    topics = [...new Set([...topics, ...from])];
    bunch = { at: now.toISOString(), off: bunch.off.filter((t) => !from.includes(t)) };
    reviews = { ...reviews, run: 0 };
  } else {
    reviews = { n: reviews.n + 1, best: Math.max(reviews.best, Math.round(s.accuracy)), at: now.toISOString(), run: reviews.run + 1 };
  }
  const d = dailyOf(next, today);
  const remembered = s.words.filter((w) => w.ok).length;
  const { points } = awardSession(next.points, s.xp, today, now);
  return applyQuestAwards(
    {
      ...next,
      srs,
      mistakes,
      points,
      practiced,
      reviews,
      tests,
      parts,
      topics,
      bunch,
      daily: {
        day: today,
        sessions: d.sessions + 1,
        correct: d.correct + s.correct,
        perfect: d.perfect + (s.accuracy >= 100 ? 1 : 0),
        combo: Math.max(d.combo, s.bestCombo),
        words: d.words + remembered,
      },
    },
    now,
  );
}

/**
 * What a lesson's short sessions have left (see lib/part-marks). A lesson practised with no part to show for it was
 * practised as a whole, before it had any: its words were asked.
 */
export function marksOf(state: Pick<ProgressState, "parts" | "practiced">, key: string): readonly string[] {
  const marks = state.parts[key] ?? [];
  return state.practiced[key] && !PARTS.some((p) => marks.includes(p)) ? ["words", ...marks] : marks;
}

/** A part of a lesson put aside, and the rest of a lesson left. */
export function applyPutAside(state: ProgressState, courseSlug: string, lessonSlug: string, part: LessonPart): ProgressState {
  const key = lessonKey(courseSlug, lessonSlug);
  return { ...state, parts: { ...state.parts, [key]: withLater(marksOf(state, key), part) } };
}
export function applySkipRest(state: ProgressState, courseSlug: string, lessonSlug: string): ProgressState {
  const key = lessonKey(courseSlug, lessonSlug);
  return { ...state, parts: { ...state.parts, [key]: withSkip(marksOf(state, key)) } };
}
/** What the full lesson leaves of its listening (see lib/part-marks): marks only, it is no session of its own. */
export function applyLeaveMarks(state: ProgressState, courseSlug: string, lessonSlug: string, marks: readonly string[]): ProgressState {
  const key = lessonKey(courseSlug, lessonSlug);
  const had = marksOf(state, key);
  return marks.every((m) => had.includes(m)) ? state : { ...state, parts: { ...state.parts, [key]: [...new Set([...had, ...marks])] } };
}

/** The stories' marks stand among those of the lessons, as if they were a course (see lib/stories). */
export const STORY_PLACE = "truyen";
/** A story read to its end, once: a session of the day like any other, but it pays no points of its own. */
export function applyStoryRead(state: ProgressState, slug: string, now: Date): ProgressState {
  if (state.parts[lessonKey(STORY_PLACE, slug)]?.includes("read")) return state;
  const today = todayKey(now);
  const next = applyLeaveMarks(recordActivity(state, now), STORY_PLACE, slug, ["read", `day:${today}`]);
  const d = dailyOf(next, today);
  return applyQuestAwards({ ...next, daily: { ...d, day: today, sessions: d.sessions + 1 } }, now);
}
/** A story put aside: it is not offered again, nor another one today. */
export const applyStoryLater = (state: ProgressState, slug: string, now: Date): ProgressState => applyLeaveMarks(state, STORY_PLACE, slug, ["later", `day:${todayKey(now)}`]);

/** A finished game round: counts as a day of study and pays its XP as points (capped a day). */
export function applyGameRound(state: ProgressState, xp: number, now: Date): ProgressState {
  return applyGameRoundPaid(state, xp, now).state;
}

/** applyGameRound, with the points actually paid after the daily cap. */
export function applyGameRoundPaid(state: ProgressState, xp: number, now: Date): { state: ProgressState; paid: number } {
  const next = recordActivity(state, now);
  const { points, paid } = awardGame(next.points, xp, todayKey(now), now);
  return { state: { ...next, points }, paid };
}

/** Points spent at the farm; unchanged when the balance is too low. Not study, so the streak is left alone. */
export function applyFarmSpend(state: ProgressState, amount: number, now: Date): ProgressState {
  const points = spend(state.points, amount, "Chi tiêu ở nông trại", now);
  return points === state.points ? state : { ...state, points };
}

/** A delivered farm order's pay, capped a day; returns the points actually paid. */
/** whether the day's study goal has been met (the farm's and the wood's caps are higher then) */
export const goalMet = (state: ProgressState, now: Date = new Date()): boolean => studySeconds(state, todayKey(now)) >= state.dailyGoal * 60;
/** the points the farm may pay a day, and the wood: more on a day of study */
export const farmCapOf = (state: ProgressState, now: Date = new Date()): number => POINTS.farmDailyCap * (goalMet(state, now) ? POINTS.studyBoost : 1);
export const woodCapOf = (state: ProgressState, now: Date = new Date()): number => POINTS.woodDailyCap * (goalMet(state, now) ? POINTS.studyBoost : 1);

export function applyFarmEarn(state: ProgressState, amount: number, now: Date, reason?: string): { state: ProgressState; paid: number } {
  const { points, paid } = awardFarm(state.points, amount, todayKey(now), now, reason, farmCapOf(state, now));
  return { state: paid ? { ...state, points } : state, paid };
}

export const huntCapOf = (state: ProgressState, now: Date = new Date()): number => POINTS.huntDailyCap * (goalMet(state, now) ? POINTS.studyBoost : 1);
/** coins from a monster hunted in the lands, up to the hunt's daily cap */
export function applyHuntEarn(state: ProgressState, amount: number, now: Date): { state: ProgressState; paid: number } {
  const { points, paid } = awardHunt(state.points, amount, todayKey(now), now, huntCapOf(state, now));
  return { state: paid ? { ...state, points } : state, paid };
}
export function applyWoodEarn(state: ProgressState, amount: number, now: Date): { state: ProgressState; paid: number } {
  const { points, paid } = awardWood(state.points, amount, todayKey(now), now, woodCapOf(state, now));
  return { state: paid ? { ...state, points } : state, paid };
}

/** a work message answered at the office: its points, up to the office's daily cap */
export function applyOfficeEarn(state: ProgressState, amount: number, now: Date): { state: ProgressState; paid: number } {
  const { points, paid } = awardOffice(state.points, amount, todayKey(now), now);
  return { state: paid ? { ...state, points } : state, paid };
}

/** what the race track lets the learner win a day, net: more on a day of study, as the farm's pay */
export const raceCapOf = (state: ProgressState, now: Date = new Date()): number => RACE.winCap * (goalMet(state, now) ? POINTS.studyBoost : 1);

/** A bet at the race track: its stake spent; unchanged when the balance is too low. Not study: the streak stays. */
export function applyRaceBet(state: ProgressState, stake: number, now: Date): ProgressState {
  const points = raceBet(state.points, stake, todayKey(now), now);
  return points === state.points ? state : { ...state, points };
}

/** A winning bet paid back at the race track. */
export function applyRacePay(state: ProgressState, amount: number, now: Date): ProgressState {
  const points = racePay(state.points, amount, todayKey(now), now);
  return points === state.points ? state : { ...state, points };
}

/** what the casino lets the learner win a day, net: more on a day of study. It has no loss limit. */

/** A bet at the casino: its stake spent; unchanged when the balance is too low. Not study: the streak stays. */
export function applyCasinoBet(state: ProgressState, stake: number, now: Date): ProgressState {
  const points = casinoBet(state.points, stake, todayKey(now), now);
  return points === state.points ? state : { ...state, points };
}

/** A win paid at the casino. */
export function applyCasinoPay(state: ProgressState, amount: number, now: Date): ProgressState {
  const points = casinoPay(state.points, amount, todayKey(now), now);
  return points === state.points ? state : { ...state, points };
}

/** A right answer in English in a game: a day of study, as a game round is (the streak, the day's first points). */
export const applyPractice = (state: ProgressState, now: Date): ProgressState => recordActivity(state, now);

/** A one-off reward from the farm (a milestone), under its own key: paid once, outside the daily caps. */
export function applyFarmPrize(state: ProgressState, key: string, amount: number, reason: string, now: Date): ProgressState {
  const points = award(state.points, key, amount, reason, now);
  return points === state.points ? state : { ...state, points };
}

/** A streak freeze given as a reward; unchanged when the learner already holds the most. */
export function applyGiftFreeze(state: ProgressState): ProgressState {
  return state.rewards.freezes >= MAX_FREEZES ? state : { ...state, rewards: { ...state.rewards, freezes: state.rewards.freezes + 1 } };
}

/** The farm's one-off welcome gift. */
export function applyFarmWelcome(state: ProgressState, amount: number, now: Date): ProgressState {
  const points = award(state.points, "farm:welcome", amount, "Quà khai trương nông trại", now);
  return points === state.points ? state : { ...state, points };
}

export function applyBuyReward(state: ProgressState, reward: Reward, now: Date): ProgressState {
  const { points, rewards } = buy(state.points, state.rewards, reward, now);
  return points === state.points ? state : { ...state, points, rewards };
}

export function applyEquipReward(state: ProgressState, kind: Exclude<RewardKind, "freeze">, id: string | null): ProgressState {
  return { ...state, rewards: equip(state.rewards, kind, id) };
}

export function topicKey(courseSlug: string, topicId: string): string {
  return `${courseSlug}/${topicId}`;
}

/** Adds (or removes) a word-bank topic from the learner's review; one removed is not brought on again by the way through the courses. */
export function applyToggleTopic(state: ProgressState, key: string): ProgressState {
  const on = state.topics.includes(key);
  const off = state.bunch.off.filter((t) => t !== key);
  return { ...state, topics: on ? state.topics.filter((t) => t !== key) : [...state.topics, key], bunch: { ...state.bunch, off: on ? [...off, key] : off } };
}

// ---- the learner's own vocabulary cards ----

/** The pseudo-course the learner's own words are filed under in `srs`. */
export const CUSTOM_COURSE = "tu-cua-toi";

/** Longest accepted text per field, and the most own words kept. */
export const CUSTOM_LIMITS = { word: 60, meaning: 160, example: 240, ipa: 60, count: 2000 } as const;

export interface CustomWordInput { word: string; meaning: string; example?: string; ipa?: string }

/** Collapses runs of whitespace, trims and cuts to `max` characters. */
function cleanText(v: unknown, max: number): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max).trim() : "";
}

/** The form a word is compared and keyed in: cleaned and lower-cased. */
export function customWordId(word: string): string {
  return cleanText(word, CUSTOM_LIMITS.word).toLowerCase();
}

/** The spaced-repetition key of one of the learner's own words. */
export function customWordKey(word: string): string {
  return vocabKey(CUSTOM_COURSE, customWordId(word));
}

function parseCustomWords(v: unknown): CustomWord[] {
  if (!Array.isArray(v)) return [];
  const seen = new Set<string>();
  const out: CustomWord[] = [];
  for (const e of v) {
    if (out.length >= CUSTOM_LIMITS.count) break;
    if (!isRecord(e) || !isIsoDate(e.addedAt)) continue;
    const word = cleanText(e.word, CUSTOM_LIMITS.word);
    const meaning = cleanText(e.meaning, CUSTOM_LIMITS.meaning);
    const id = word.toLowerCase();
    if (!word || !meaning || seen.has(id)) continue;
    seen.add(id);
    out.push({
      word,
      meaning,
      example: cleanText(e.example, CUSTOM_LIMITS.example),
      ipa: cleanText(e.ipa, CUSTOM_LIMITS.ipa),
      addedAt: e.addedAt,
    });
  }
  return out;
}

export type CustomWordError = "word" | "meaning" | "full";

/** Why a word can't be added, or null when it can. Updating a word already in the list is never "full". */
export function checkCustomWord(state: ProgressState, input: CustomWordInput): CustomWordError | null {
  const id = customWordId(input.word);
  if (!id) return "word";
  if (!cleanText(input.meaning, CUSTOM_LIMITS.meaning)) return "meaning";
  if (state.custom.length >= CUSTOM_LIMITS.count && !state.custom.some((c) => c.word.toLowerCase() === id)) return "full";
  return null;
}

/**
 * Adds one of the learner's own words. A word already in the list (ignoring case and extra spaces)
 * is updated in place and keeps its place and review history (blank example/IPA keep the saved ones);
 * an invalid word leaves the state unchanged.
 */
export function applyAddCustomWord(state: ProgressState, input: CustomWordInput, now: Date): ProgressState {
  if (checkCustomWord(state, input) !== null) return state;
  const word = cleanText(input.word, CUSTOM_LIMITS.word);
  const fields = {
    word,
    meaning: cleanText(input.meaning, CUSTOM_LIMITS.meaning),
    example: cleanText(input.example, CUSTOM_LIMITS.example),
    ipa: cleanText(input.ipa, CUSTOM_LIMITS.ipa),
  };
  const id = word.toLowerCase();
  const at = state.custom.findIndex((c) => c.word.toLowerCase() === id);
  const custom =
    at === -1
      ? [...state.custom, { ...fields, addedAt: now.toISOString() }]
      : state.custom.map((c, i) =>
          // a blank optional field keeps what was saved before
          i === at ? { ...fields, example: fields.example || c.example, ipa: fields.ipa || c.ipa, addedAt: c.addedAt } : c,
        );
  return { ...state, custom };
}

/** Removes one of the learner's own words together with its review card. */
export function applyRemoveCustomWord(state: ProgressState, word: string): ProgressState {
  const id = customWordId(word);
  const key = customWordKey(word);
  if (!state.custom.some((c) => c.word.toLowerCase() === id) && !(key in state.srs)) return state;
  const srs = { ...state.srs };
  delete srs[key];
  return { ...state, custom: state.custom.filter((c) => c.word.toLowerCase() !== id), srs };
}
