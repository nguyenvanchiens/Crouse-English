import type { LessonPart } from "@/content/types";
import type { Answer, Graded, Item, Outcome } from "./practice";

/*
 * A quick practice left in the middle, kept for the rest of the day: a call, a stop on the bus, a closed page do not
 * throw its answers away. Only the last one is kept, and only until it is finished.
 */

const KEY = "ce:session:v1";
/** Changed with the shape of what is stored: an older one is not opened. */
const VERSION = 1;

/** Where a session stands. */
export interface SessionNow {
  queue: Item[];
  index: number;
  answer: Answer | null;
  graded: Graded | null;
  outcomes: Outcome[];
  resolved: number;
  combo: number;
  /** spent on it so far */
  seconds: number;
  /** what its part leaves (see lib/part-marks), and the lines of its conversation heard to their end */
  marks: string[];
  heard: number[];
  /** a session of new words: what it teaches (see lib/bunch) */
  bunch?: BunchPick;
}

/** The new words of a session, as they were chosen. */
export interface BunchPick {
  /** the topics they are in (topicKey) */
  topics: string[];
  /** the keys of the new ones, and of those the learner says they know */
  fresh: string[];
  known: string[];
}

/** The key of a session of new words: there is one at a time. */
export const BUNCH_SESSION = "tu-moi";

/** Which session it is: of a lesson (`part`: one of its short sessions), or a review. */
export const sessionKey = (lesson: { course: string; lesson: string } | null, part: LessonPart | null): string => (lesson ? `${lesson.course}/${lesson.lesson}/${part ?? "all"}` : "review");

export function saveSession(key: string, day: string, now: SessionNow) {
  if (now.outcomes.length === 0) return;
  // a question already checked is over: the next one is waiting, unless it was the last. One not checked yet is asked
  // afresh: its tiles or its text are not on the screen when it opens again
  const kept = !now.graded ? { ...now, answer: null } : now.index + 1 < now.queue.length ? { ...now, index: now.index + 1, answer: null, graded: null } : now;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ v: VERSION, key, day, now: kept }));
  } catch {
    // no place to keep it: the session goes on all the same
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const list = (v: unknown, of: (x: Record<string, unknown>) => boolean) => Array.isArray(v) && v.every((x) => isRecord(x) && of(x));

/** The session left on that day, if it is this one. */
export function loadSession(key: string, day: string): SessionNow | null {
  try {
    const kept: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (!isRecord(kept) || kept.v !== VERSION || kept.key !== key || kept.day !== day || !isRecord(kept.now)) return null;
    const now = kept.now;
    const whole =
      list(now.queue, (x) => typeof x.id === "string" && typeof x.kind === "string") &&
      list(now.outcomes, (x) => isRecord(x.item) && typeof x.ok === "boolean") &&
      [now.index, now.resolved, now.combo, now.seconds].every((n) => Number.isInteger(n) && (n as number) >= 0) &&
      (now.index as number) < (now.queue as unknown[]).length &&
      Array.isArray(now.marks) &&
      Array.isArray(now.heard) &&
      (key !== BUNCH_SESSION || (isRecord(now.bunch) && [now.bunch.topics, now.bunch.fresh, now.bunch.known].every((l) => Array.isArray(l) && l.every((x) => typeof x === "string"))));
    return whole ? (now as unknown as SessionNow) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // nothing is kept
  }
}
