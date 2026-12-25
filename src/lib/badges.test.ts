import { describe, expect, it } from "vitest";
import { badges, nextLine, wonBadges } from "./badges";
import { addDays, applyDailyGoal, applyFinishSession, applyStudyTime, emptyState, type ProgressState, type SessionInput } from "./progress-core";

const TODAY = "2026-12-24";
const at = (ago: number) => new Date(`${addDays(TODAY, -ago)}T20:00:00`);
const session: SessionInput = { course: null, lesson: null, accuracy: 80, correct: 8, bestCombo: 3, words: [], xp: 10 };
/** A review a day until `last` days ago. */
const daily = (days: number, last = 0): ProgressState => Array.from({ length: days }, (_, i) => days - 1 - i + last).reduce((s, ago) => applyFinishSession(s, session, at(ago)), emptyState());
const today = (s: ProgressState) => applyFinishSession(s, session, at(0));
const names = (before: ProgressState, after: ProgressState, told: string[] = []) => wonBadges(before, after, told).map((b) => b.name);

describe("badges won in a session", () => {
  it("are those the session brought, not the ones there before it", () => {
    const six = daily(6, 1);
    expect(names(six, today(six))).toEqual(["Một tuần trọn vẹn"]);
    // twenty days and their two older badges, before badges were ever announced
    const nineteen = daily(19, 1);
    expect(names(nineteen, today(nineteen))).toEqual(["20 ngày học"]);
    expect(names(today(nineteen), today(today(nineteen)))).toEqual([]);
  });

  it("are not announced a second time when a new goal took them away for a while", () => {
    const goal = applyStudyTime(applyDailyGoal(daily(1), 5), 300, at(0));
    const lost = applyDailyGoal(goal, 10);
    const again = applyStudyTime(lost, 300, at(0));
    expect(names(lost, again)).toEqual(["Đúng hẹn"]);
    expect(names(lost, again, ["goal-1"])).toEqual([]);
  });
});

describe("what comes after a badge", () => {
  const next = (s: ProgressState, id: string) => nextLine(badges(s).find((b) => b.id === id)!, badges(s));

  it("is the next of its family, with how far it is", () => {
    expect(next(daily(7), "streak-7")).toBe("Thói quen thép, 7/30\u00a0ngày");
    expect(next(daily(3), "streak-3")).toBe("Một tuần trọn vẹn, 3/7\u00a0ngày");
    expect(next(daily(7), "lessons-1")).toBe("Bước đầu tiên, 0/1\u00a0bài");
    expect(next(daily(7), "words-50")).toBe("50 từ trong đầu, 0/50\u00a0từ");
    expect(next(daily(7), "goal-1")).toBe("Đúng hẹn, 0/1\u00a0lần");
  });

  it("is nothing at the end of a ladder", () => {
    expect(next(daily(30), "streak-30")).toBeNull();
    expect(next(daily(20), "days-20")).toBeNull();
  });
});
