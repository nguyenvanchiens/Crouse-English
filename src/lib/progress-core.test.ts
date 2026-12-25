import { describe, expect, it } from "vitest";
import type { Course } from "@/content/types";
import {
  applyCompleteLesson,
  applyEnroll,
  applyLearnerName,
  applyFarmEarn,
  applyPlacement,
  applyRaceBet,
  applyRacePay,
  applyStudyTime,
  applyWoodEarn,
  certificateStatus,
  courseProgress,
  daysStudied,
  displayStreak,
  emptyState,
  farmCapOf,
  goalMet,
  lastCompletedAt,
  lessonKey,
  nextStreak,
  parseState,
  raceCapOf,
  studyDays,
  todayKey,
  woodCapOf,
} from "./progress-core";
import { POINTS, balance, parsePoints, raceDay } from "./points";
import { RACE } from "@/content/race";

const lesson = (slug: string) => ({ slug, title: slug, minutes: 5, steps: [] });
const course: Course = {
  slug: "c", title: "C", level: "A1", goal: "lo-trinh", summary: "", outcomes: [], audience: [],
  teacher: { name: "", bio: "", initials: "" },   
  faqs: [], status: "open",
  modules: [
    { id: "m1", title: "M1", lessons: [lesson("a"), lesson("b")] },
    { id: "m2", title: "M2", lessons: [lesson("c")] },
  ],
};

describe("parseState", () => {
  it("returns empty state for missing, corrupt or foreign data", () => {
    expect(parseState(null)).toEqual(emptyState());
    expect(parseState("{not json")).toEqual(emptyState());
    expect(parseState(JSON.stringify({ version: 2, enrolled: ["c"] }))).toEqual(emptyState());
    expect(parseState("[]")).toEqual(emptyState());
  });
  it("drops malformed fields but keeps valid ones", () => {
    const s = parseState(JSON.stringify({ version: 1, enrolled: "c", learnerName: "Lan", streak: "x" }));
    expect(s.enrolled).toEqual([]);
    expect(s.learnerName).toBe("Lan");
    expect(s.streak).toEqual({ current: 0, lastDay: null });
  });
  it("drops malformed lesson records instead of crashing later", () => {
    const s = parseState(JSON.stringify({
      version: 1,
      lessons: {
        "a/b": null,
        "a/c": { done: true },
        "a/d": { done: true, score: 80, completedAt: "not a date" },
        "a/e": { done: true, score: 80, completedAt: "2026-09-24T03:00:00.000Z" },
      },
    }));
    expect(Object.keys(s.lessons)).toEqual(["a/e"]);
  });
  it("rejects unknown placement levels and invalid streak counts", () => {
    const s = parseState(JSON.stringify({
      version: 1,
      placement: { level: "Z", score: 1, takenAt: "2026-09-24T03:00:00.000Z" },
      streak: { current: -3, lastDay: "2026-09-24" },
    }));
    expect(s.placement).toBeNull();
    expect(s.streak).toEqual({ current: 0, lastDay: null });
  });
  it("round-trips a valid state", () => {
    const s = applyEnroll(emptyState(), "c");
    expect(parseState(JSON.stringify(s))).toEqual(s);
  });
});

describe("todayKey", () => {
  it("formats local date as YYYY-MM-DD", () => {
    expect(todayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("nextStreak", () => {
  it("starts at 1", () => {
    expect(nextStreak({ current: 0, lastDay: null }, "2026-09-24")).toEqual({ current: 1, lastDay: "2026-09-24" });
  });
  it("does not grow twice in one day", () => {
    const s = { current: 3, lastDay: "2026-09-24" };
    expect(nextStreak(s, "2026-09-24")).toEqual(s);
  });
  it("grows on consecutive days, across month ends", () => {
    expect(nextStreak({ current: 3, lastDay: "2026-09-30" }, "2026-10-01")).toEqual({ current: 4, lastDay: "2026-10-01" });
  });
  it("resets after a gap", () => {
    expect(nextStreak({ current: 9, lastDay: "2026-09-20" }, "2026-09-24")).toEqual({ current: 1, lastDay: "2026-09-24" });
  });
  it("keeps the streak if the clock goes back by one day (time zones)", () => {
    const s = { current: 4, lastDay: "2026-09-24" };
    expect(nextStreak(s, "2026-09-23")).toEqual(s);
  });
  it("resets a streak whose last day is two or more days in the future", () => {
    expect(nextStreak({ current: 4, lastDay: "2026-09-24" }, "2026-09-22")).toEqual({ current: 1, lastDay: "2026-09-22" });
  });
});

describe("displayStreak", () => {
  it("shows the streak while it is alive and 0 once broken", () => {
    expect(displayStreak({ current: 4, lastDay: "2026-09-24" }, "2026-09-24")).toBe(4);
    expect(displayStreak({ current: 4, lastDay: "2026-09-23" }, "2026-09-24")).toBe(4);
    expect(displayStreak({ current: 4, lastDay: "2026-09-21" }, "2026-09-24")).toBe(0);
    expect(displayStreak({ current: 0, lastDay: null }, "2026-09-24")).toBe(0);
    expect(displayStreak({ current: 4, lastDay: "2026-09-27" }, "2026-09-24")).toBe(0);
    expect(displayStreak({ current: 4, lastDay: "2026-09-25" }, "2026-09-24")).toBe(4);
  });
});

describe("the days studied", () => {
  /** `days` finished one lesson each, in this order. */
  const after = (...days: string[]) =>
    days.reduce((s, d, i) => applyCompleteLesson(s, "c", ["a", "b", "c"][i % 3], null, new Date(`${d}T10:00:00`)), emptyState());

  it("are all of them, whatever lies between, each once and in order", () => {
    const s = after("2026-09-01", "2026-09-03", "2026-09-03", "2026-09-20");
    expect(studyDays(s)).toEqual(["2026-09-01", "2026-09-03", "2026-09-20"]);
    expect(daysStudied(s)).toBe(3);
  });
  it("are none before anything was done, also after a visit that left other points", () => {
    expect(studyDays(emptyState())).toEqual([]);
    expect(daysStudied(emptyState())).toBe(0);
    const s = emptyState();
    expect(studyDays({ ...s, points: { ...s.points, awarded: ["l100:c/a", "quest:2026-09-01:x", "streak:7"] } })).toEqual([]);
  });
  it("are never fewer than the longest chain: progress may be older than its record of days", () => {
    const s = after("2026-09-20");
    expect(daysStudied({ ...s, bestStreak: 12 })).toBe(12);
  });
});

describe("applyEnroll", () => {
  it("adds once", () => {
    const s = applyEnroll(applyEnroll(emptyState(), "c"), "c");
    expect(s.enrolled).toEqual(["c"]);
  });
});

describe("applyCompleteLesson", () => {
  const now = new Date(2026, 8, 24, 10);
  it("marks done, keeps best score and first completion time, bumps streak", () => {
    let s = applyCompleteLesson(emptyState(), "c", "a", 50, now);
    expect(s.lessons[lessonKey("c", "a")]).toEqual({ done: true, score: 50, completedAt: now.toISOString() });
    expect(s.streak).toEqual({ current: 1, lastDay: "2026-09-24" });
    const later = new Date(2026, 8, 25, 10);
    s = applyCompleteLesson(s, "c", "a", 30, later);
    expect(s.lessons["c/a"]).toEqual({ done: true, score: 50, completedAt: now.toISOString() });
    expect(s.streak.current).toBe(2);
  });
  it("adds the course to my courses the first time a lesson is completed", () => {
    const s = applyCompleteLesson(emptyState(), "c", "a", 70, now);
    expect(s.enrolled).toEqual(["c"]);
    expect(applyCompleteLesson(s, "c", "b", 70, now).enrolled).toEqual(["c"]);
  });
  it("keeps a previous score when the new one is null", () => {
    let s = applyCompleteLesson(emptyState(), "c", "a", 80, now);
    s = applyCompleteLesson(s, "c", "a", null, now);
    expect(s.lessons["c/a"].score).toBe(80);
  });
});

describe("courseProgress", () => {
  it("counts done lessons and finds the next one in order", () => {
    const s = applyCompleteLesson(emptyState(), "c", "a", null, new Date());
    const p = courseProgress(course, s);
    expect(p).toMatchObject({ done: 1, total: 3, percent: 33 });
    expect(p.nextLesson?.slug).toBe("b");
  });
  it("reports 100% and no next lesson when finished", () => {
    let s = emptyState();
    for (const l of ["a", "b", "c"]) s = applyCompleteLesson(s, "c", l, null, new Date());
    expect(courseProgress(course, s)).toMatchObject({ done: 3, total: 3, percent: 100, nextLesson: null });
  });
});

describe("lastCompletedAt", () => {
  it("returns the latest completion among the course lessons", () => {
    let s = applyCompleteLesson(emptyState(), "c", "a", null, new Date("2026-09-20T10:00:00Z"));
    s = applyCompleteLesson(s, "c", "c", null, new Date("2026-09-22T10:00:00Z"));
    s = applyCompleteLesson(s, "other", "x", null, new Date("2026-09-30T10:00:00Z"));
    expect(lastCompletedAt(course, s)).toBe("2026-09-22T10:00:00.000Z");
    expect(lastCompletedAt(course, emptyState())).toBeNull();
  });
});

describe("applyLearnerName / applyPlacement", () => {
  it("trims names and clears empty ones", () => {
    expect(applyLearnerName(emptyState(), "  Lan  ").learnerName).toBe("Lan");
    expect(applyLearnerName(emptyState(), "   ").learnerName).toBeNull();
  });
  it("stores the placement result", () => {
    const now = new Date("2026-09-24T10:00:00Z");
    expect(applyPlacement(emptyState(), "B1", "B2", 65, now).placement).toEqual({ level: "B1", startLevel: "B2", score: 65, takenAt: now.toISOString() });
  });
  it("derives the start level for data saved before startLevel existed", () => {
    const old = (level: string) => parseState(JSON.stringify({ version: 1, placement: { level, score: 65, takenAt: "2026-09-24T03:00:00.000Z" } })).placement?.startLevel;
    expect(old("B1")).toBe("B2"); // old `level` meant "highest level passed"
    expect(old("B2")).toBe("C1");
    expect(old("A1")).toBe("A1"); // ambiguous (passed none or A1): start from the beginning
  });
});

describe("certificateStatus", () => {
  const withFinal: Course = {
    ...course,
    modules: [...course.modules, { id: "m-final", title: "F", lessons: [{ slug: "f", title: "F", minutes: 5, final: true, steps: [] }] }],
  };
  const doAll = (score: number | null) => {
    let s = emptyState();
    for (const l of ["a", "b", "c"]) s = applyCompleteLesson(s, "c", l, null, new Date());
    return score === null ? s : applyCompleteLesson(s, "c", "f", score, new Date());
  };
  it("is incomplete until every lesson is done", () => {
    let s = applyCompleteLesson(emptyState(), "c", "a", null, new Date());
    expect(certificateStatus(withFinal, s)).toMatchObject({ status: "incomplete" });
    s = doAll(null);
    expect(certificateStatus(course, s).status).toBe("earned"); // no final test in this course
  });
  it("requires 70% on the final test", () => {
    expect(certificateStatus(withFinal, doAll(65))).toEqual({ status: "final-failed", finalScore: 65 });
    expect(certificateStatus(withFinal, doAll(70))).toEqual({ status: "earned", finalScore: 70 });
  });
  it("is incomplete while any lesson is undone, even when the percentage rounds to 100", () => {
    const many: Course = {
      ...withFinal,
      modules: [
        { id: "m-many", title: "M", lessons: Array.from({ length: 250 }, (_, i) => ({ slug: `l${i}`, title: "L", minutes: 5, steps: [] })) },
        withFinal.modules[withFinal.modules.length - 1],
      ],
    };
    let s = emptyState();
    for (let i = 0; i < 250; i++) s = applyCompleteLesson(s, "c", `l${i}`, null, new Date());
    // 250 of 251 lessons done → 99.6% → rounds to 100
    expect(certificateStatus(many, s).status).toBe("incomplete");
  });
  it("counts the best attempt", () => {
    const s = applyCompleteLesson(doAll(50), "c", "f", 90, new Date());
    expect(certificateStatus(withFinal, s)).toEqual({ status: "earned", finalScore: 90 });
  });
});

describe("play caps follow study", () => {
  const now = new Date(2026, 11, 19, 20, 0);
  /** a day of study: the goal (10 minutes by default) in five-minute pieces */
  const studied = () => {
    let st = emptyState();
    for (let i = 0; i < st.dailyGoal / 5; i++) st = applyStudyTime(st, 300, now);
    return st;
  };

  it("doubles the farm and wood caps once the day's study goal is met", () => {
    expect(goalMet(emptyState(), now)).toBe(false);
    expect(woodCapOf(emptyState(), now)).toBe(POINTS.woodDailyCap);
    expect(farmCapOf(emptyState(), now)).toBe(POINTS.farmDailyCap);
    const st = studied();
    expect(goalMet(st, now)).toBe(true);
    expect(woodCapOf(st, now)).toBe(POINTS.woodDailyCap * POINTS.studyBoost);
    expect(farmCapOf(st, now)).toBe(POINTS.farmDailyCap * POINTS.studyBoost);
  });

  it("pays the wood past its base cap only on a day of study", () => {
    const idle = applyWoodEarn(emptyState(), 999, now);
    expect(idle.paid).toBe(POINTS.woodDailyCap);
    expect(applyWoodEarn(idle.state, 10, now).paid).toBe(0);
    const after = applyWoodEarn(applyStudyTime(applyStudyTime(idle.state, 300, now), 300, now), 10, now);
    expect(after.paid).toBe(10);
    expect(applyFarmEarn(studied(), 999, now).paid).toBe(POINTS.farmDailyCap * POINTS.studyBoost);
  });

  it("lets the race track's day of winnings double on a day of study", () => {
    expect(raceCapOf(emptyState(), now)).toBe(RACE.winCap);
    expect(raceCapOf(studied(), now)).toBe(RACE.winCap * POINTS.studyBoost);
  });
});

describe("race track bets", () => {
  const now = new Date(2026, 11, 19, 20, 0);
  const rich = () => {
    const st = emptyState();
    return { ...st, points: { ...st.points, earned: 100 } };
  };

  it("spends the stake and pays a win back, keeping the day's tally", () => {
    const bet = applyRaceBet(rich(), 20, now);
    expect(balance(bet.points)).toBe(80);
    expect(raceDay(bet.points, todayKey(now))).toEqual({ staked: 20, paid: 0 });
    expect(bet.points.log[0]).toMatchObject({ amount: -20, reason: "Cược ở trường đua" });
    const won = applyRacePay(bet, 94, now);
    expect(balance(won.points)).toBe(174);
    expect(raceDay(won.points, todayKey(now))).toEqual({ staked: 20, paid: 94 });
    expect(parsePoints(JSON.parse(JSON.stringify(won.points))).raceToday).toEqual({ day: todayKey(now), staked: 20, paid: 94 });
    // a new day starts the tally again
    expect(raceDay(won.points, "2026-12-20")).toEqual({ staked: 0, paid: 0 });
  });

  it("stakes nothing beyond the balance, and is not study", () => {
    const st = rich();
    expect(applyRaceBet(st, 101, now)).toBe(st);
    expect(applyRaceBet(st, 0, now)).toBe(st);
    expect(applyRaceBet(st, 10, now).streak).toEqual(st.streak);
    expect(applyRacePay(st, 0, now)).toBe(st);
  });

  it("reads an old save without the race tally", () => {
    expect(parsePoints({ earned: 5, spent: 0 }).raceToday).toEqual({ day: "", staked: 0, paid: 0 });
  });
});
