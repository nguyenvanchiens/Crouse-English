import type { RealPassage } from "../types";
import { REAL_A2 } from "./a2";
import { REAL_B1 } from "./b1";
import { REAL_B2 } from "./b2";
import { REAL_C1 } from "./c1";

/*
 * Real people, from A2 on: a passage for each lesson, by course and lesson. It has no part of its own there; it is heard
 * at the end of the reviews once the lesson is behind the learner (see lib/listen-again.ts), and in the full lesson.
 * A2 and B1 hear VOA's lessons for learners; B2 and C1 hear people of NASA tell of their work in its podcasts.
 */
export const REAL: Readonly<Record<string, Readonly<Record<string, RealPassage>>>> = {
  "tieng-anh-a2": REAL_A2,
  "tieng-anh-b1": REAL_B1,
  "tieng-anh-b2": REAL_B2,
  "tieng-anh-c1": REAL_C1,
};
