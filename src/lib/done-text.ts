import { addDays, dayNumber, daysStudied, displayStreak, lastDays, studyDays, type ProgressState } from "./progress-core";

/*
 * What the end of a session says wherever it depends on numbers: the title after a review, the days in a row or the days
 * there have been.
 */

/** What the end of a review says first. */
export function reviewTitle(words: readonly { ok: boolean }[], perfect: boolean): string {
  if (perfect) return "Không sai câu nào!";
  if (words.length === 0) return "Hoàn thành!";
  const kept = words.filter((w) => w.ok).length;
  return kept > 0 ? `Bạn còn nhớ ${kept}/${words.length} từ!` : `Bạn đã ôn lại ${words.length} từ!`;
}

/** A day of the last seven; `saved`: missed, and the chain kept by a streak card. */
export type DayMark = "studied" | "saved" | "none";

/** The last seven days, today the last. Days in the chain from before each day left a key (see studyDays) count as studied. */
export function weekMarks(state: ProgressState, today: string): { day: string; mark: DayMark }[] {
  const week = lastDays(today, 7);
  const keyed = studyDays(state);
  const studied = new Set(keyed);
  const saved = new Set<string>();
  let left = state.streak.current;
  for (let day = state.streak.lastDay ?? today; left > 0 && day >= week[0]; day = addDays(day, -1)) {
    if (!studied.has(day) && day > keyed[0]) saved.add(day);
    else {
      studied.add(day);
      left--;
    }
  }
  return week.map((day) => ({ day, mark: studied.has(day) ? "studied" : saved.has(day) ? "saved" : "none" }));
}

/** From so many days a longest chain is worth telling to who lost it. */
const LONG_CHAIN = 3;
/** After so many days without study somebody is coming back, as the home page has it. */
const AWAY = 4;

/** What the screen of the days says: the chain, or to who does not come every day (`chain` null) the days there have been. */
export function chainText(state: ProgressState, today: string): { chain: number | null; title: string; line: string } {
  const chain = displayStreak(state.streak, today, state.rewards.freezes);
  const days = daysStudied(state);
  if (chain > 1 || days < 2) {
    const line = chain > 1 ? `Giữ vững phong độ! Mai học tiếp để lên ${chain + 1} ngày.` : "Ngày đầu tiên của chuỗi. Mai quay lại để lên 2 ngày nhé!";
    return { chain, title: `${chain} ngày liên tiếp!`, line };
  }
  const before = studyDays(state).filter((d) => d < today).at(-1);
  const away = before === undefined || dayNumber(today) - dayNumber(before) >= AWAY;
  const week = weekMarks(state, today).filter((d) => d.mark === "studied").length;
  const line =
    away && state.bestStreak >= LONG_CHAIN
      ? `Chuỗi dài nhất của bạn: ${state.bestStreak} ngày. Mai học tiếp để nối chuỗi mới.`
      : week > 1
        ? `7 ngày qua bạn đã học ${week} ngày.`
        : "Mai quay lại để lên 2 ngày liên tiếp nhé!";
  return { chain: null, title: `Ngày học thứ ${days}!`, line };
}
