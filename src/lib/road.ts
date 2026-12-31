import type { Course, Level } from "@/content/types";
import { topicsIn } from "./bank";
import { BUNCH, bankMet, wayDone } from "./bunch";
import { courseStanding, levelBand } from "./learn-path";
import { addDays, type ProgressState } from "./progress-core";

/*
 * Where the learner is on the way from A1 to the test of C1, and when they would be there: what the home page says
 * under the day's card.
 */

/** So many short sessions a day, and the minutes they come to, with a story or exam practice now and then (tools/learner-sim/whole.ts). */
export const PACES = [
  { sessions: 2, minutes: "14 phút" },
  { sessions: 3, minutes: "20 phút" },
  { sessions: 4, minutes: "27 phút" },
] as const;
export type Pace = (typeof PACES)[number]["sessions"];
export const USUAL: Pace = 3;

/** The days a level takes at each pace, from the end of the one before to its test passed, as tools/learner-sim/whole.ts finds them. */
export const DAYS: Record<Pace, Record<Level, number>> = {
  2: { A1: 204, A2: 270, B1: 265, B2: 258, C1: 244 },
  3: { A1: 149, A2: 202, B1: 216, B2: 214, C1: 193 },
  4: { A1: 106, A2: 180, B1: 182, B2: 177, C1: 155 },
};

/** The short sessions a lesson is made of. */
const PARTS = 5;

/** How much of a level is done, 0 to 1, counted in sessions: those of its lessons and those of its words. It is whole only with its test. */
export function shareOf(course: Course, state: ProgressState): number {
  const standing = courseStanding(course, state);
  if (standing.passed) return 1;
  const { met, total } = bankMet(course, topicsIn(course), state);
  const all = standing.total * PARTS + total / BUNCH;
  return all === 0 ? 0 : Math.min(0.99, (wayDone(course, state) * PARTS + met / BUNCH) / all);
}

/** The share as it is shown: the first session of a level already moves it. */
export const percentOf = (share: number): number => Math.min(share < 1 ? 99 : 100, Math.ceil(100 * share));

export interface Road {
  /** the level being studied, its place among all, and how much of it is done */
  at: Course;
  place: number;
  levels: number;
  share: number;
  next: Level | null;
  /** days left to the end of that level, and to the end of the last */
  levelDays: number;
  allDays: number;
}

/** Null once the last level is passed. */
export function roadOf(courses: Course[], state: ProgressState, pace: Pace): Road | null {
  const band = levelBand(courses, state);
  const now = band.findIndex((b) => b.state === "current");
  const i = now >= 0 ? now : band.findIndex((b) => b.state === "ahead");
  if (i < 0 || band.at(-1)?.state === "passed") return null;
  const at = band[i].course;
  const share = shareOf(at, state);
  const days = (c: Course) => DAYS[pace][c.level];
  const levelDays = Math.ceil(days(at) * (1 - share));
  return { at, place: i + 1, levels: band.length, share, next: band[i + 1]?.course.level ?? null, levelDays, allDays: levelDays + band.slice(i + 1).reduce((n, b) => n + days(b.course), 0) };
}

/** From so many days on, a month would say more than anybody can know. */
const BY_YEAR = 540;

/** The day that is `days` after `today`, as roughly as it is known. */
export function whenText(today: string, days: number): string {
  const [year, month] = addDays(today, days).split("-").map(Number);
  return days < BY_YEAR ? `khoảng tháng ${month}/${year}` : `khoảng ${month <= 4 ? "đầu" : month <= 8 ? "giữa" : "cuối"} năm ${year}`;
}

/** What today's sessions come to. */
export const todayText = (done: number, pace: number): string =>
  done >= pace ? "Hôm nay đủ rồi. Mai học tiếp nhé!" : done === 0 ? `Hôm nay cần ${pace} lượt. Bấm nút cam ở trên để bắt đầu.` : `Xong ${done} lượt, còn ${pace - done} lượt nữa là đủ hôm nay.`;
