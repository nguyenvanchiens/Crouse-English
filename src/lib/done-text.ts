import type { LessonPart } from "@/content/types";
import { rewardById } from "@/content/rewards";
import { inAppBrowser } from "./in-app";
import { addDays, dailyOf, dayNumber, daysStudied, displayStreak, lastDays, studyDays, type ProgressState } from "./progress-core";
import { nearestHour, type ReminderHour } from "./reminder";

/*
 * The screens at the end of a session: which there are, and what they say wherever it depends on numbers, the title after
 * a review, the days in a row or the days there have been, the hours to be reminded at.
 */

export type Step = "result" | "streak" | "remind" | "goal" | "quests";

/**
 * The screens after a session, in their order, by the progress `before` and `after` it; the last one has the ways out.
 * The days are told once a day. The first day asks when the learner goes on tomorrow (`answered`: they have said) and for
 * how long, and leaves its quests to the home page.
 */
export function doneSteps({ before, after, today, userAgent, answered }: { before: ProgressState; after: ProgressState; today: string; userAgent: string; answered: boolean }): Step[] {
  const days: Step[] = dailyOf(before, today).sessions === 0 ? ["streak"] : [];
  const goal: Step[] = after.goalChosen ? [] : ["goal"];
  if (daysStudied(after) > 1) return ["result", ...days, ...goal, "quests"];
  // the window of another app opens no calendar
  const hour: Step[] = days.length > 0 && !answered && inAppBrowser(userAgent) === null ? ["remind"] : [];
  // the hour has buttons of its own, not the ways out: it is never the last
  return goal.length > 0 ? ["result", ...days, ...hour, ...goal] : ["result", ...hour, ...days];
}

/** The hours offered to everybody. */
const OFTEN: { hour: ReminderHour; label: string }[] = [
  { hour: "07", label: "Sáng" },
  { hour: "12", label: "Trưa" },
  { hour: "20", label: "Tối" },
];

/** The hours offered to be reminded at tomorrow: the usual ones, and the one nearest to `now` when it is none of them. */
export function remindChoices(now: Date): { hour: ReminderHour; label: string }[] {
  const hour = nearestHour(now);
  if (OFTEN.some((o) => o.hour === hour)) return OFTEN;
  const same = Math.abs(Number(hour) * 60 - (now.getHours() * 60 + now.getMinutes())) <= 60;
  return [...OFTEN, { hour, label: same ? "Giống hôm nay" : "Gần giờ này" }];
}

/** "7:00" */
export const hourText = (hour: ReminderHour): string => `${Number(hour)}:00`;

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

/** The day a streak card is offered. */
const OFFER_DAY = 7;

/** Under the seven days: that a card kept the chain yesterday, or what one is good for (`offer`), to who has none. */
export function cardNote(state: ProgressState, today: string): { text: string; offer: boolean } | null {
  const yesterday = addDays(today, -1);
  if (weekMarks(state, today).some((d) => d.day === yesterday && d.mark === "saved")) return { text: "Hôm qua bạn nghỉ, thẻ đóng băng đã giữ chuỗi cho bạn.", offer: false };
  if (state.streak.current !== OFFER_DAY || state.rewards.freezes > 0) return null;
  return { text: `Lỡ nghỉ một hôm? Thẻ đóng băng giữ chuỗi cho bạn, ${rewardById("freeze")!.cost} điểm.`, offer: true };
}

/** Over the sentences the learner wrote about themselves: in the very first session, or in a lesson's part for it, by the marks the lesson has. */
export const ownLead = (part: LessonPart | null, marks: readonly string[]): string =>
  part !== "own" ? "Bạn vừa tự giới thiệu bằng tiếng Anh:" : marks.includes("said") ? "Bạn vừa viết và nói:" : "Bạn vừa viết:";
