import type { Exercise, LessonPart } from "@/content/types";
import { PARTS } from "./part-marks";
import type { Item, Scene } from "./practice";
import { lessonKey, type ProgressState } from "./progress-core";

/*
 * A review ends by ear, and so does the practice of a chapter: a few lines of a conversation, or of real people, from a
 * lesson behind the learner, and the question about them. Which one is chosen here, in the browser; the pieces
 * themselves are cut at build time (see lesson-pieces.ts) and fetched for these two only.
 */

export interface Piece {
  lesson: string;
  /** the lesson's title: a review says where the piece is from */
  title: string;
  /** its conversation, or its real people */
  of: Extract<LessonPart, "talk" | "hear">;
  /** real people who have a part of the lesson of their own (A1), not heard before it */
  apart?: true;
  /** the lines the question is about, and no other */
  scene: Scene;
  exercise: Exercise;
}

/** The name its questions are kept under once asked (see lib/seen). */
export const HEARD_AGAIN = "review:hear";

/** The questions of a session that are about a lesson behind the learner: what it ended with. */
export const endedWith = (items: readonly Item[]): string[] => items.flatMap((x) => (x.kind === "scene" && x.lesson !== undefined ? [x.exercise.id] : []));

/**
 * The pieces a review can end with, in the order they are to be heard; it takes the first there is time for. From the
 * courses' (`all`), course after course, the latest level first, as an early one has become easy: in each those never
 * heard, then those heard in their lesson, from the first lesson on. Then those asked in reviews before (`seen`: their
 * questions, oldest first), only the older half, or a short one would come again and again. None while no such part,
 * and no lesson, is behind the learner. A lesson is behind them after some of its parts: while they are at it, nothing
 * of a part still to come is played, its words not taught yet.
 */
export function piecesToHear(state: ProgressState, all: Readonly<Record<string, readonly Piece[]>>, seen: readonly string[]): Piece[] {
  const asked: Piece[] = [];
  const fresh = Object.entries(all).flatMap(([course, pieces]) => {
    const [never, before]: Piece[][] = [[], []];
    for (const piece of pieces) {
      const key = lessonKey(course, piece.lesson);
      const marks = state.parts[key] ?? [];
      const ahead = (piece.of === "talk" || piece.apart === true) && PARTS.some((p) => marks.includes(p)) && !marks.includes("skip") && !state.before.includes(key);
      if (!marks.includes(piece.of) && !state.lessons[key]?.done && (ahead || !state.practiced[key]?.covered)) continue;
      (seen.includes(piece.exercise.id) ? asked : marks.includes(`heard:${piece.of}`) ? before : never).push(piece);
    }
    return [...never, ...before];
  });
  const turn = (p: Piece) => seen.indexOf(p.exercise.id);
  asked.sort((a, b) => turn(a) - turn(b));
  return [...fresh, ...asked.slice(0, Math.ceil(asked.length / 2))];
}
