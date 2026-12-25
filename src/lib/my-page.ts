import type { Course, Level } from "@/content/types";
import { courseStanding, currentLevel, hasBegun, LEVEL_ORDER, studyStep } from "./learn-path";
import { daysStudied, displayStreak, wordsRemembered, type ProgressState } from "./progress-core";

/* What the page "Của tôi" shows of the learner: their courses, and what they have gathered so far. */

/** The learner's courses, the one of their next step first, theirs yet or not; none before they have joined or begun any. */
export function myCourses(courses: Course[], state: ProgressState): Course[] {
  const mine = courses.filter((c) => state.enrolled.includes(c.slug) || hasBegun(c, state));
  const now = mine.length > 0 ? studyStep(courses, state)?.course : null;
  return now ? [now, ...mine.filter((c) => c.slug !== now.slug)] : mine;
}

export interface MyNumbers {
  /** days in a row */
  streak: number;
  /** all the days of study */
  days: number;
  /** lessons behind the learner, over all courses */
  lessons: number;
  /** words met: those the end of a session counts as theirs */
  met: number;
  /** of these, the ones wordsRemembered() counts */
  remembered: number;
  level: Level;
  /** whether a test says so; else it is the level they are on */
  tested: boolean;
}

/** The level the tests taken lead to: what the placement test named, or the one above the highest passed. */
function levelByTests(courses: Course[], state: ProgressState): Level | null {
  const passed = courses.filter((c) => c.goal === "lo-trinh" && courseStanding(c, state).passed).map((c) => LEVEL_ORDER.indexOf(c.level) + 1);
  const placed = state.placement ? [LEVEL_ORDER.indexOf(state.placement.startLevel)] : [];
  const levels = [...passed, ...placed];
  return levels.length > 0 ? LEVEL_ORDER[Math.min(Math.max(...levels), LEVEL_ORDER.length - 1)] : null;
}

/** The learner's numbers; null while there is nothing to count. */
export function myNumbers(courses: Course[], state: ProgressState, today: string): MyNumbers | null {
  const streak = displayStreak(state.streak, today, state.rewards.freezes);
  const days = daysStudied(state);
  const lessons = courses.reduce((n, c) => n + courseStanding(c, state).covered, 0);
  const met = Object.keys(state.srs).length;
  if (streak + days + lessons + met === 0) return null;
  const advised = levelByTests(courses, state);
  return { streak, days, lessons, met, remembered: wordsRemembered(state), level: advised ?? currentLevel(courses, state)?.level ?? LEVEL_ORDER[0], tested: advised !== null };
}

export interface Fact {
  kind: "chain" | "days" | "lessons" | "level";
  value: number | Level;
  label: string;
}

/** The row of numbers: with no chain left, all the days of study in its place; what is still at zero is left out. */
export function factsOf({ streak, days, lessons, level }: MyNumbers): Fact[] {
  const facts: Fact[] = [
    streak > 0 ? { kind: "chain", value: streak, label: "ngày liền" } : { kind: "days", value: days, label: "ngày học" },
    { kind: "lessons", value: lessons, label: "bài đã qua" },
    { kind: "level", value: level, label: "cấp nên học" },
  ];
  return facts.filter((f) => f.value !== 0);
}

const count = (n: number) => `${n.toLocaleString("vi-VN")} từ`;

/** "58 từ đã gặp, 50 từ đã nhớ" */
export const wordsLine = ({ met, remembered }: Pick<MyNumbers, "met" | "remembered">): string =>
  `${count(met)} đã gặp${remembered > 0 ? `, ${count(remembered)} đã nhớ` : ""}`;
