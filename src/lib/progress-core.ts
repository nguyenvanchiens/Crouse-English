import type { Course, Lesson, Level } from "@/content/types";
import { FINAL_PASS } from "@/content/review";
import { isLevel } from "./course-utils";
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

export interface LessonRecord { done: boolean; score: number | null; completedAt: string }
export interface Streak { current: number; lastDay: string | null }
export interface ProgressState {
  version: 1;
  learnerName: string | null;
  enrolled: string[];
  lessons: Record<string, LessonRecord>;
  streak: Streak;
  /** level = highest level passed; startLevel = the course level suggested to start with */
  placement: { level: Level; startLevel: Level; score: number; takenAt: string } | null;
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
}

/** Quick practice on one lesson: sessions finished, the best share right the first time, when last. */
export interface PracticeRecord { n: number; best: number; at: string }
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
  };
}

/** Lessons whose slug changed: progress saved under the old key carries over to the new one. */
export const RENAMED_LESSONS: Record<string, string> = {
  "tieng-anh-b1/bi-dong-nang-cao": "tieng-anh-b1/bi-dong-moi-thi",
  "tieng-anh-b1/tuong-lai-nang-cao": "tieng-anh-b1/tuong-lai-tiep-dien-hoan-thanh",
  "tieng-anh-b2/dieu-kien-nang-cao": "tieng-anh-b2/dieu-kien-khong-chi-if",
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function parseState(raw: string | null): ProgressState {
  if (!raw) return emptyState();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyState();
  }
  if (!isRecord(data) || data.version !== 1) return emptyState();
  const base = emptyState();
  const streak = data.streak;
  const placement = data.placement;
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
    srs: isRecord(data.srs)
      ? Object.fromEntries(Object.entries(data.srs).filter((e): e is [string, SrsCard] => isSrsCard(e[1])))
      : {},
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
      ? Object.fromEntries(Object.entries(data.practiced).filter((e): e is [string, PracticeRecord] => isPracticeRecord(e[1])))
      : {},
    daily: parseDaily(data.daily),
    goalChosen: data.goalChosen === true,
    streak:
      isRecord(streak) && Number.isInteger(streak.current) && (streak.current as number) >= 0
        ? { current: streak.current as number, lastDay: typeof streak.lastDay === "string" ? streak.lastDay : null }
        : base.streak,
    placement:
      isRecord(placement) &&
      isLevel(typeof placement.level === "string" ? placement.level : null) &&
      typeof placement.score === "number" &&
      isIsoDate(placement.takenAt)
        ? {
            level: placement.level as Level,
            startLevel: isLevel(typeof placement.startLevel === "string" ? placement.startLevel : null)
              ? (placement.startLevel as Level)
              : legacyStartLevel(placement.level as Level),
            score: placement.score,
            takenAt: placement.takenAt,
          }
        : null,
  };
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

function isPracticeRecord(v: unknown): v is PracticeRecord {
  return isRecord(v) && Number.isInteger(v.n) && (v.n as number) > 0 && typeof v.best === "number" && v.best >= 0 && v.best <= 100 && isIsoDate(v.at);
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

function dayNumber(key: string): number {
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
  let points = award(next.points, `day:${today}`, POINTS.firstOfDay, "Ngày học mới", now);
  for (const [days, amount] of Object.entries(POINTS.streak)) {
    if (next.streak.current >= Number(days)) points = award(points, `streak:${days}`, amount, `Chuỗi ${days} ngày học liên tiếp`, now);
  }
  return { ...next, points, bestStreak: Math.max(next.bestStreak, next.streak.current) };
}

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

/** At most this many never-seen words join a day's review, so a finished course doesn't flood it. */
export const NEW_PER_DAY = 15;
/** The most words in one day's review. */
export const SESSION_MAX = 30;

/**
 * How many words today's review holds, as the review page builds it (lib/review-queue): every met word whose
 * day has come, then at most NEW_PER_DAY never-seen ones, at most SESSION_MAX in all. Met: in a lesson done in
 * full or met in a quick practice (it has its card), in an added topic, or the learner's own.
 */
export function dueWordCount(courses: Course[], state: ProgressState, today: string): number {
  const met = new Set<string>(state.custom.map((c) => customWordKey(c.word)));
  for (const c of courses) {
    for (const l of c.modules.flatMap((m) => m.lessons)) {
      const done = state.lessons[lessonKey(c.slug, l.slug)]?.done === true;
      for (const s of l.steps) {
        if (s.type !== "vocab") continue;
        for (const w of s.words) {
          const key = vocabKey(c.slug, w.word);
          if (done || state.srs[key] !== undefined) met.add(key);
        }
      }
    }
    for (const t of c.wordBank ?? []) if (state.topics.includes(topicKey(c.slug, t.id))) for (const w of t.words) met.add(vocabKey(c.slug, w.word));
  }
  let due = 0;
  let fresh = 0;
  for (const key of met) {
    const card = state.srs[key];
    if (!card) fresh++;
    else if (isDue(card, today)) due++;
  }
  return Math.min(due + Math.min(fresh, NEW_PER_DAY), SESSION_MAX);
}

/** Words the learner has remembered at least twice in a row in the review (box 2 and up). */
export const wordsRemembered = (state: ProgressState): number => Object.values(state.srs).filter((c) => c.box >= 2).length;

export function lessonKey(courseSlug: string, lessonSlug: string): string {
  return `${courseSlug}/${lessonSlug}`;
}

export function courseProgress(course: Course, state: ProgressState): CourseProgress {
  const lessons = course.modules.flatMap((m) => m.lessons);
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

export function lastCompletedAt(course: Course, state: ProgressState): string | null {
  let latest: string | null = null;
  for (const m of course.modules) {
    for (const l of m.lessons) {
      const rec = state.lessons[lessonKey(course.slug, l.slug)];
      if (rec?.done && (latest === null || rec.completedAt > latest)) latest = rec.completedAt;
    }
  }
  return latest;
}

export function applyEnroll(state: ProgressState, courseSlug: string): ProgressState {
  if (state.enrolled.includes(courseSlug)) return state;
  return { ...state, enrolled: [...state.enrolled, courseSlug] };
}

export function applyCompleteLesson(
  state: ProgressState,
  courseSlug: string,
  lessonSlug: string,
  score: number | null,
  now: Date,
  kind: "lesson" | "review" | "final" = "lesson",
): ProgressState {
  const key = lessonKey(courseSlug, lessonSlug);
  const prev = state.lessons[key];
  const best =
    score === null ? (prev?.score ?? null) : prev?.score != null ? Math.max(prev.score, score) : score;
  const next = recordActivity(
    {
      ...applyEnroll(state, courseSlug),
      lessons: {
        ...state.lessons,
        [key]: { done: true, score: best, completedAt: prev?.done ? prev.completedAt : now.toISOString() },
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

export function applyPlacement(
  state: ProgressState,
  level: Level,
  startLevel: Level,
  score: number,
  now: Date,
): ProgressState {
  return {
    ...state,
    placement: { level, startLevel, score, takenAt: now.toISOString() },
    points: award(state.points, "placement", POINTS.placement, "Làm bài kiểm tra trình độ", now),
  };
}

// ---- spaced repetition (Leitner boxes) for vocabulary ----

/** Days until the next review after a correct answer, by the box the card moves into. */
export const SRS_INTERVALS = [1, 2, 4, 7, 15, 30];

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

/**
 * A word met in a quick-practice session: right moves it to the next box when it is due (or new), and leaves
 * it alone when it is not due yet, so two sessions in a day do not skip a box; wrong sends it back to the first.
 */
export function practiceCard(srs: Record<string, SrsCard>, key: string, ok: boolean, today: string): Record<string, SrsCard> {
  const prev = srs[key];
  if (!ok) return { ...srs, [key]: { box: 0, due: addDays(today, 1) } };
  if (prev && prev.due > today) return srs;
  const box = Math.min((prev?.box ?? 0) + 1, SRS_INTERVALS.length);
  return { ...srs, [key]: { box, due: addDays(today, SRS_INTERVALS[box - 1]) } };
}

/** What a finished quick-practice session reports. */
export interface SessionInput {
  course: string;
  lesson: string;
  /** percent right the first time */
  accuracy: number;
  /** right answers, second tries included */
  correct: number;
  bestCombo: number;
  words: { key: string; ok: boolean }[];
  xp: number;
}

/**
 * A finished quick-practice session: a day of study (the streak), the lesson's practice record, its words'
 * spaced review, today's counts and quests, and its points (capped a day). Puts the course in "my courses".
 */
export function applyFinishSession(state: ProgressState, s: SessionInput, now: Date): ProgressState {
  const today = todayKey(now);
  const key = lessonKey(s.course, s.lesson);
  const prev = state.practiced[key];
  const next = recordActivity(applyEnroll(state, s.course), now);
  let srs = next.srs;
  for (const w of s.words) srs = practiceCard(srs, w.key, w.ok, today);
  const d = dailyOf(next, today);
  const remembered = s.words.filter((w) => w.ok).length;
  const { points } = awardSession(next.points, s.xp, today, now);
  return applyQuestAwards(
    {
      ...next,
      srs,
      points,
      practiced: { ...next.practiced, [key]: { n: (prev?.n ?? 0) + 1, best: Math.max(prev?.best ?? 0, Math.round(s.accuracy)), at: now.toISOString() } },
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

/** Adds (or removes) a word-bank topic from the learner's review. */
export function applyToggleTopic(state: ProgressState, key: string): ProgressState {
  const topics = state.topics.includes(key) ? state.topics.filter((t) => t !== key) : [...state.topics, key];
  return { ...state, topics };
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
