import type { Level } from "@/content/types";
import { LEVEL_ORDER } from "./learn-path";
import { dayNumber, todayKey, type LevelTest, type ProgressState } from "./progress-core";

/*
 * What the level tests a learner has taken say one after the other: whether they have moved up. The questions are drawn
 * anew each time, and the lessons do not use them.
 */

/** From so many days after the last one, a new test may tell something new. */
export const RETEST_DAYS = 30;

/** "3/1/2027" */
export const testDay = (t: Pick<LevelTest, "takenAt">): string => {
  const [y, m, d] = todayKey(new Date(t.takenAt)).split("-").map(Number);
  return `${d}/${m}/${y}`;
};

const steps = (from: Level, to: Level): number => LEVEL_ORDER.indexOf(to) - LEVEL_ORDER.indexOf(from);

/** This test beside the one before it. */
export function sinceText(before: LevelTest, now: Pick<LevelTest, "startLevel">): string {
  const up = steps(before.startLevel, now.startLevel);
  const then = `Lần kiểm tra ngày ${testDay(before)} bạn ở cấp ${before.startLevel}`;
  if (up > 0) return `${then}, nay là ${now.startLevel}: bạn đã lên ${up} cấp.`;
  if (up === 0) return `${then}, lần này vẫn vậy. Một cấp thường mất nhiều tháng, bạn cứ học tiếp.`;
  return `${then}, lần này là ${now.startLevel}. Kết quả mỗi lần có thể lệch một cấp, vì câu hỏi khác nhau.`;
}

/** From the first test to the last; null with fewer than two. */
export function wayText(tests: readonly LevelTest[]): string | null {
  if (tests.length < 2) return null;
  const [first, last] = [tests[0], tests[tests.length - 1]];
  const up = steps(first.startLevel, last.startLevel);
  return up > 0 ? `Từ ${first.startLevel} lên ${last.startLevel} sau ${dayNumber(todayKey(new Date(last.takenAt))) - dayNumber(todayKey(new Date(first.takenAt)))} ngày` : `Đang ở cấp ${last.startLevel}`;
}

/** The days since the last test, once a new one is worth taking; null before that, or when none was taken. */
export function retestDue({ levelTests }: Pick<ProgressState, "levelTests">, today: string): number | null {
  const last = levelTests.at(-1);
  const days = last ? dayNumber(today) - dayNumber(todayKey(new Date(last.takenAt))) : 0;
  return days >= RETEST_DAYS ? days : null;
}
