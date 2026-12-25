import type { LessonPart } from "@/content/types";
import { rewardById } from "@/content/rewards";
import { inAppBrowser } from "./in-app";
import { addDays, dailyOf, dayNumber, daysStudied, displayStreak, lastDays, lessonKey, studyDays, type ProgressState } from "./progress-core";
import { POINTS } from "./points";
import { nearestHour, type ReminderHour } from "./reminder";

/*
 * The screens at the end of a session: which there are, and what they say wherever it depends on numbers, the title after
 * a review, the days in a row or the days there have been, the hours to be reminded at.
 */

export type Step = "result" | "streak" | "badges" | "remind" | "goal" | "quests";

/**
 * The screens after a session, in their order, by the progress `before` and `after` it; the last one has the ways out.
 * The days are told once a day. The first day asks when the learner goes on tomorrow (`answered`: they have said) and for
 * how long, and leaves its quests to the home page. A new `badge` has a screen of its own, except on the first day, when
 * the result names it.
 */
export function doneSteps({ before, after, today, userAgent, answered, badge }: { before: ProgressState; after: ProgressState; today: string; userAgent: string; answered: boolean; badge: boolean }): Step[] {
  const days: Step[] = dailyOf(before, today).sessions === 0 ? ["streak"] : [];
  const goal: Step[] = after.goalChosen ? [] : ["goal"];
  if (daysStudied(after) > 1) return ["result", ...days, ...(badge ? (["badges"] as const) : []), ...goal, "quests"];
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

/**
 * Whether the reminder goes to Google's calendar, which from a computer reaches the phone too: everywhere but on Apple's
 * phones and tablets, which take the calendar file (an iPad calls itself a Mac, but is touched).
 */
export const inGoogle = (userAgent: string, touchPoints: number): boolean =>
  !/iPhone|iPad/.test(userAgent) && !(/Macintosh/.test(userAgent) && touchPoints > 1);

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

/** The days in a row that are said to be something. */
const GREAT: Record<number, string> = { 7: "Một tuần trọn vẹn!", 14: "Tròn hai tuần!", 30: "Một tháng!", 50: "Nửa đường tới 100 ngày rồi!", 100: "Một trăm ngày!" };

/** What the learner has to show for their days: "19 từ, 1 bài đọc, 1 lần tự viết.", each count on one line. */
function doneSoFar({ srs, parts }: ProgressState): string {
  const left = (mark: string) => Object.values(parts).filter((marks) => marks.includes(mark)).length;
  const counts: [number, string][] = [[Object.keys(srs).length, "từ"], [left("read"), "bài đọc"], [left("wrote"), "lần tự viết"]];
  const said = counts.flatMap(([n, what]) => (n > 0 ? [`${n} ${what}`.replace(/ /g, "\u00a0")] : []));
  return said.length > 0 ? ` ${said.join(", ")}.` : "";
}

function chainLine(state: ProgressState, chain: number): string {
  if (chain === 1) return "Ngày đầu tiên của chuỗi. Mai quay lại để lên 2 ngày nhé!";
  if (chain === 3) return "Ba ngày rồi. Khó nhất là mấy ngày đầu.";
  return GREAT[chain] ? `${GREAT[chain]}${doneSoFar(state)}` : `Giữ vững phong độ! Mai học tiếp để lên ${chain + 1} ngày.`;
}

/** What the screen of the days says: the chain, or to who does not come every day (`chain` null) the days there have been. */
export function chainText(state: ProgressState, today: string): { chain: number | null; title: string; line: string } {
  const chain = displayStreak(state.streak, today, state.rewards.freezes);
  const days = daysStudied(state);
  if (chain > 1 || days < 2) return { chain, title: `${chain} ngày liên tiếp!`, line: chainLine(state, chain) };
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

interface LessonAt { course: string; lesson: string }

/** Whether a lesson is behind the learner: done in full, or practised enough. */
export function isBehind(state: ProgressState, { course, lesson }: LessonAt): boolean {
  const key = lessonKey(course, lesson);
  return state.lessons[key]?.done === true || state.practiced[key]?.covered === true;
}

export const justPassed = (before: ProgressState, after: ProgressState, at: LessonAt): boolean => !isBehind(before, at) && isBehind(after, at);

/** Under the points of a session that was paid for days in a row; two bonuses at once are one sum. */
export function bonusLine(before: ProgressState, after: ProgressState): string | null {
  const had = new Set(before.points.awarded);
  const paid = Object.keys(POINTS.streak).map(Number).filter((days) => after.points.awarded.includes(`streak:${days}`) && !had.has(`streak:${days}`));
  if (paid.length === 0) return null;
  return `gồm ${paid.reduce((sum, days) => sum + POINTS.streak[days], 0)} điểm thưởng ${Math.max(...paid)} ngày liên tiếp`;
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
