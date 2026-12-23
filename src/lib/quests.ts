import type { DailyStats } from "./progress-core";
import { POINTS } from "./points";

/**
 * The day's three quests: always the study goal, and two more drawn from the date, so each day asks a little
 * something different (two sessions, a run of right answers, a session without a mistake...). Each pays
 * POINTS.quest once it is done. Pure: progress-core pays them, the pages show them.
 */
export interface Quest {
  id: string;
  title: string;
  target: number;
  progress: number;
  reward: number;
}

const POOL: { id: string; target: number; title: (n: number) => string; of: (d: DailyStats) => number }[] = [
  { id: "sessions", target: 2, title: (n) => `Xong ${n} lượt luyện nhanh`, of: (d) => d.sessions },
  { id: "correct", target: 20, title: (n) => `Trả lời đúng ${n} câu`, of: (d) => d.correct },
  { id: "perfect", target: 1, title: () => "Một lượt luyện không sai câu nào", of: (d) => d.perfect },
  { id: "combo", target: 8, title: (n) => `Đúng ${n} câu liên tiếp`, of: (d) => d.combo },
  { id: "words", target: 10, title: (n) => `Nhớ ${n} từ khi luyện hoặc ôn`, of: (d) => d.words },
];

/** A day's number, the same all day: picks its quests. */
function dayHash(day: string): number {
  let h = 2166136261;
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return h;
}

export const emptyDaily = (day: string): DailyStats => ({ day, sessions: 0, correct: 0, perfect: 0, combo: 0, words: 0 });

/** Today's quests and how far each has come; `minutes` studied today against the `goal`. */
export function questsFor(day: string, daily: DailyStats, minutes: number, goal: number): Quest[] {
  const d = daily.day === day ? daily : emptyDaily(day);
  const h = dayHash(day);
  const a = h % POOL.length;
  const b = (a + 1 + (Math.floor(h / POOL.length) % (POOL.length - 1))) % POOL.length;
  return [
    { id: "goal", title: `Học đủ ${goal} phút`, target: goal, progress: Math.min(goal, Math.floor(minutes)), reward: POINTS.quest },
    ...[a, b].map((i) => {
      const q = POOL[i];
      return { id: q.id, title: q.title(q.target), target: q.target, progress: Math.min(q.target, q.of(d)), reward: POINTS.quest };
    }),
  ];
}

/** The award key of a quest on a day: paid once. */
export const questKey = (day: string, id: string) => `quest:${day}:${id}`;
