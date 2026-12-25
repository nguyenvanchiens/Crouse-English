import { studySeconds, wordsRemembered, type ProgressState } from "./progress-core";

export type BadgeIcon = "lesson" | "flame" | "words" | "target" | "trophy" | "star" | "calendar";

export interface Badge {
  id: string;
  name: string;
  /** what earns it, shown under a locked badge too */
  how: string;
  icon: BadgeIcon;
  /** progress toward it: `have` of `need` */
  have: number;
  need: number;
  earned: boolean;
}

/**
 * Milestones worth showing off, all read from what the learner has already done (so a learner who studied
 * before badges existed has them at once). Each family is a ladder: the dashboard shows the earned ones and
 * the next one to reach.
 */
export function badges(state: ProgressState): Badge[] {
  // finished in full or practised enough, each lesson once, a level's test among them: a badge once shown stays
  const lessons = new Set([...Object.entries(state.lessons).flatMap(([k, l]) => (l.done ? [k] : [])), ...Object.entries(state.practiced).flatMap(([k, p]) => (p.covered ? [k] : []))]).size;
  const words = wordsRemembered(state);
  const goalDays = Object.keys(state.study).filter((d) => studySeconds(state, d) >= state.dailyGoal * 60).length;
  const studyDays = state.points.awarded.filter((k) => k.startsWith("day:")).length;
  const certificates = state.points.awarded.filter((k) => k.startsWith("final:")).length;
  const perfect = state.points.awarded.filter((k) => k.startsWith("s100:")).length;

  const ladder = (id: string, icon: BadgeIcon, have: number, steps: [number, string, string][]): Badge[] =>
    steps.map(([need, name, how]) => ({ id: `${id}-${need}`, name, how, icon, have: Math.min(have, need), need, earned: have >= need }));

  return [
    ...ladder("lessons", "lesson", lessons, [
      [1, "Bước đầu tiên", "Luyện đủ để qua bài đầu tiên"],
      [10, "Chăm chỉ", "Qua 10 bài"],
      [50, "Bền bỉ", "Qua 50 bài"],
    ]),
    ...ladder("streak", "flame", state.bestStreak, [
      [3, "Lửa nhỏ", "Học 3 ngày liên tiếp"],
      [7, "Một tuần trọn vẹn", "Học 7 ngày liên tiếp"],
      [30, "Thói quen thép", "Học 30 ngày liên tiếp"],
    ]),
    ...ladder("words", "words", words, [
      [50, "50 từ trong đầu", "Nhớ 50 từ khi ôn tập"],
      [200, "Kho từ 200", "Nhớ 200 từ khi ôn tập"],
      [500, "Kho từ 500", "Nhớ 500 từ khi ôn tập"],
    ]),
    ...ladder("goal", "target", goalDays, [
      [1, "Đúng hẹn", "Đạt mục tiêu ngày lần đầu"],
      [10, "Giữ lời", "Đạt mục tiêu ngày 10 lần"],
    ]),
    ...ladder("days", "calendar", studyDays, [[20, "20 ngày học", "Học vào 20 ngày khác nhau"]]),
    ...ladder("perfect", "star", perfect, [[1, "Tuyệt đối", "Đạt 100% một bài học"]]),
    ...ladder("certificate", "trophy", certificates, [[1, "Đỗ cuối khóa", "Qua bài kiểm tra cuối một khóa"]]),
  ];
}

const family = (b: Badge) => b.id.slice(0, b.id.lastIndexOf("-"));

/** Earned badges, plus the next one to reach in each family (the closest first). */
export function badgeShelf(all: Badge[]): { earned: Badge[]; next: Badge[] } {
  const earned = all.filter((b) => b.earned);
  // the first unearned badge of each family (the ladders are in order)
  const firsts = new Map<string, Badge>();
  for (const b of all) if (!b.earned && !firsts.has(family(b))) firsts.set(family(b), b);
  const next = [...firsts.values()].sort((a, b) => b.have / b.need - a.have / a.need);
  return { earned, next };
}

/** The badges a session brought, by the progress `before` and `after` it, but for those `told` of already: a new goal can take one away and give it back. */
export function wonBadges(before: ProgressState, after: ProgressState, told: readonly string[]): Badge[] {
  const had = new Set([...told, ...badges(before).flatMap((b) => (b.earned ? [b.id] : []))]);
  return badges(after).filter((b) => b.earned && !had.has(b.id));
}

const UNIT: Record<string, string> = { lessons: "bài", streak: "ngày", words: "từ", goal: "lần", days: "ngày", perfect: "lần", certificate: "khóa" };

/** The badge to go for after this one, "Thói quen thép, 7/30 ngày", the count on one line; null at the end of its ladder. */
export function nextLine(badge: Badge, all: readonly Badge[]): string | null {
  const next = all.find((b) => !b.earned && family(b) === family(badge));
  return next ? `${next.name}, ${next.have}/${next.need}\u00a0${UNIT[family(next)]}` : null;
}
