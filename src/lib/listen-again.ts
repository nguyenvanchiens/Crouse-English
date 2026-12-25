import type { Exercise, LessonPart } from "@/content/types";
import type { Scene } from "./practice";
import { lessonKey, type ProgressState } from "./progress-core";

/*
 * A review ends by ear: a few lines of a conversation, or of real people, from a lesson behind the learner, and the
 * question about them. Which one is chosen here, in the browser; the pieces themselves are cut at build time (see
 * lesson-pieces.ts) and fetched for a review only.
 */

export interface Piece {
  lesson: string;
  /** the lesson's title: a review says where the piece is from */
  title: string;
  /** its conversation, or its real people */
  of: Extract<LessonPart, "talk" | "hear">;
  /** the lines the question is about, and no other */
  scene: Scene;
  exercise: Exercise;
}

/** The name its questions are kept under once asked (see lib/seen). */
export const HEARD_AGAIN = "review:hear";

/**
 * The piece a review ends with, from the courses' (`all`): one the learner never heard before one heard in its lesson,
 * from the first lesson on; then the one asked the longest ago (`seen`: the questions asked in reviews, oldest first).
 * Null while no such part, and no lesson, is behind them.
 */
export function pieceToHear(state: ProgressState, all: Readonly<Record<string, readonly Piece[]>>, seen: readonly string[]): Piece | null {
  let best: { piece: Piece; rank: number } | null = null;
  for (const [course, pieces] of Object.entries(all)) {
    for (const piece of pieces) {
      const key = lessonKey(course, piece.lesson);
      const marks = state.parts[key] ?? [];
      if (!marks.includes(piece.of) && !state.lessons[key]?.done && !state.practiced[key]?.covered) continue;
      const asked = seen.indexOf(piece.exercise.id);
      const rank = asked >= 0 ? 2 + asked : marks.includes(`heard:${piece.of}`) ? 1 : 0;
      if (!best || rank < best.rank) best = { piece, rank };
    }
  }
  return best?.piece ?? null;
}
