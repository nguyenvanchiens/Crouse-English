import type { Drawn } from "./test-draw";

/** Where the learner is in a run of questions; kept by the lesson so leaving the step does not reset it. */
export interface ExerciseProgress {
  i: number;
  correct: number;
  score: number | null;
  /** result of item `i` if it was already checked; keeps a wrong answer from being retried by leaving */
  answered?: boolean | null;
  /** how each item went the first time, by its id, whatever is redone since: what the review goes by (not in an old draft) */
  answers?: Record<string, boolean>;
}

/**
 * A kept place in a run that has `total` questions now. The lesson may have been edited since: a place beyond its
 * questions, or a score over another number of them, gives way to the first question. How each went stays known.
 */
export function savedPlace(saved: ExerciseProgress | undefined, total: number): ExerciseProgress | undefined {
  if (!saved) return undefined;
  const { i, score, answers } = saved;
  if (Number.isInteger(i) && i >= 0 && i < total && (score === null || i === total - 1)) return saved;
  return { i: 0, correct: 0, score: null, ...(answers ? { answers } : {}) };
}

/** How far the learner is in a conversation learned by ear, beside its questions. */
export interface TalkDraft {
  /** its lines are shown */
  shown?: boolean;
  /** their place in the replies */
  replies?: ExerciseProgress;
  /** the real people: their lines are shown; the place in the questions about them */
  hearShown?: boolean;
  hear?: ExerciseProgress;
}

/**
 * Where the learner is inside one lesson (step, answers, draft text), saved so that a reload
 * or a closed tab does not throw the lesson away. Cleared when the lesson is finished.
 */
export interface LessonDraft<E = unknown, T = unknown> {
  stepIndex: number;
  completed: boolean[];
  /** correct/total of every scored step, by step index */
  results: Record<number, { correct: number; total: number }>;
  exerciseProgress: Record<number, E>;
  taskProgress: Record<number, T>;
  /** the final test drawn for this attempt, kept so a reload shows the same questions */
  drawn?: Drawn[];
  talk?: TalkDraft;
}

const key = (courseSlug: string, lessonSlug: string) => `ce:lesson:v1:${courseSlug}/${lessonSlug}`;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function parseDraft<E, T>(raw: string | null, stepCount: number): LessonDraft<E, T> | null {
  if (!raw) return null;
  try {
    const d: unknown = JSON.parse(raw);
    if (
      !isRecord(d) ||
      !Number.isInteger(d.stepIndex) ||
      !Array.isArray(d.completed) ||
      d.completed.length !== stepCount ||
      !d.completed.every((x) => typeof x === "boolean") ||
      (d.stepIndex as number) < 0 ||
      (d.stepIndex as number) >= stepCount
    ) {
      return null;
    }
    return {
      stepIndex: d.stepIndex as number,
      completed: d.completed as boolean[],
      results: isRecord(d.results) ? (d.results as LessonDraft["results"]) : {},
      exerciseProgress: isRecord(d.exerciseProgress) ? (d.exerciseProgress as Record<number, E>) : {},
      taskProgress: isRecord(d.taskProgress) ? (d.taskProgress as Record<number, T>) : {},
      ...(Array.isArray(d.drawn) && d.drawn.every((x) => isRecord(x) && typeof x.id === "string") ? { drawn: d.drawn as Drawn[] } : {}),
      ...(isRecord(d.talk) ? { talk: d.talk as TalkDraft } : {}),
    };
  } catch {
    return null;
  }
}

export function loadDraft<E, T>(courseSlug: string, lessonSlug: string, stepCount: number): LessonDraft<E, T> | null {
  if (typeof window === "undefined") return null;
  try {
    return parseDraft<E, T>(window.localStorage.getItem(key(courseSlug, lessonSlug)), stepCount);
  } catch {
    return null;
  }
}

export function saveDraft(courseSlug: string, lessonSlug: string, draft: LessonDraft) {
  try {
    window.localStorage.setItem(key(courseSlug, lessonSlug), JSON.stringify(draft));
  } catch {
    // storage unavailable or full: the lesson still works, it just won't survive a reload
  }
}

export function clearDraft(courseSlug: string, lessonSlug: string) {
  try {
    window.localStorage.removeItem(key(courseSlug, lessonSlug));
  } catch {
    // nothing to clear
  }
}

/** Where a lesson in progress stands (step n of total), read without its steps: the home page has only its outline. */
export function draftStep(courseSlug: string, lessonSlug: string): { step: number; total: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const d: unknown = JSON.parse(window.localStorage.getItem(key(courseSlug, lessonSlug)) ?? "null");
    if (!isRecord(d) || !Number.isInteger(d.stepIndex) || !Array.isArray(d.completed) || d.completed.length < 2) return null;
    const step = d.stepIndex as number;
    return step >= 0 && step < d.completed.length ? { step: step + 1, total: d.completed.length } : null;
  } catch {
    return null;
  }
}
