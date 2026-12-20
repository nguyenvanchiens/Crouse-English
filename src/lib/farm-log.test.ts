import { describe, expect, it } from "vitest";
import { emptyFarm, parseFarm } from "./farm";
import { MILESTONES, claimMilestone, dayStats, milestones, milestonesReady, parseLog, practiced, rightsOn } from "./farm-log";
import { applyFarmPrize, applyGiftFreeze, applyPractice, emptyState, todayKey } from "./progress-core";
import { MAX_FREEZES } from "./points";

const D = "2026-12-20";

describe("the practice log", () => {
  it("counts right answers and tries per skill, for the day and for good", () => {
    let f = emptyFarm();
    f = practiced(f, "words", true, D, "Apple");
    f = practiced(f, "words", false, D, "pear");
    f = practiced(f, "listen", true, D);
    const s = dayStats(f, D);
    expect(s.right).toBe(2);
    expect(s.tries).toBe(3);
    expect(s.pct).toBe(67);
    expect(s.tally.words).toEqual([1, 2]);
    expect(s.words).toBe(2);
    expect(f.log.total.listen).toEqual([1, 1]);
    expect(f.log.words).toEqual(["apple", "pear"]);
  });

  it("a day with nothing done has no accuracy", () => {
    expect(dayStats(emptyFarm(), D)).toMatchObject({ right: 0, tries: 0, pct: null, words: 0 });
  });

  it("counts a word once, and a day once it has a right answer", () => {
    let f = emptyFarm();
    f = practiced(f, "words", false, D, "cat");
    expect(f.log.active).toBe(0);
    f = practiced(f, "words", true, D, "Cat");
    f = practiced(f, "words", true, D, "cat");
    expect(f.log.active).toBe(1);
    expect(f.log.words).toEqual(["cat"]);
    f = practiced(f, "work", true, "2026-12-21");
    expect(f.log.active).toBe(2);
  });

  it("keeps the last 30 days only, but the totals for good", () => {
    let f = emptyFarm();
    for (let i = 0; i < 35; i++) f = practiced(f, "speak", true, todayKey(new Date(2026, 0, 1 + i)));
    expect(Object.keys(f.log.days)).toHaveLength(30);
    expect(Object.keys(f.log.days)[0]).toBe("2026-01-06");
    expect(f.log.total.speak).toEqual([35, 35]);
    expect(f.log.active).toBe(35);
  });

  it("gives the right answers of each day of the week", () => {
    let f = practiced(emptyFarm(), "words", true, D);
    f = practiced(f, "words", true, D);
    expect(rightsOn(f, ["2026-12-19", D])).toEqual([0, 2]);
  });
});

describe("milestones", () => {
  it("are reached by practice and claimed once", () => {
    let f = emptyFarm();
    expect(milestonesReady(f)).toBe(0);
    expect(claimMilestone(f, "first")).toBeNull();
    for (let i = 0; i < 10; i++) f = practiced(f, "words", true, D, `w${i}`);
    expect(milestones(f).find((x) => x.m.id === "first")).toMatchObject({ value: 10, done: true, got: false });
    expect(milestonesReady(f)).toBe(1);
    const r = claimMilestone(f, "first")!;
    expect(r.m.reward.coins).toBe(20);
    expect(milestonesReady(r.farm)).toBe(0);
    expect(claimMilestone(r.farm, "first")).toBeNull();
    expect(claimMilestone(f, "nope")).toBeNull();
  });

  it("shows progress up to the goal", () => {
    let f = emptyFarm();
    for (let i = 0; i < 3; i++) f = practiced(f, "speak", true, D);
    expect(milestones(f).find((x) => x.m.id === "voice")?.value).toBe(3);
    expect(MILESTONES.every((m) => m.goal > 0 && m.reward.coins > 0)).toBe(true);
  });

  it("seven days of English give a streak freeze", () => {
    let f = emptyFarm();
    for (let i = 1; i <= 7; i++) f = practiced(f, "words", true, `2026-12-0${i}`);
    const r = claimMilestone(f, "week")!;
    expect(r.m.reward.freeze).toBe(true);
  });
});

describe("reading a saved log", () => {
  it("survives a save, and old saves without one", () => {
    const f = practiced(emptyFarm(), "listen", true, D, "hello");
    const back = parseFarm(JSON.stringify(f));
    expect(back.log).toEqual(f.log);
    const old = JSON.parse(JSON.stringify(emptyFarm()));
    delete old.log;
    expect(parseFarm(JSON.stringify(old)).log).toEqual(emptyFarm().log);
  });

  it("drops what is broken", () => {
    const log = parseLog({
      days: { bad: {}, "2026-12-20": { tally: { words: [5, 2], listen: "x" }, words: ["A", "a", 3] } },
      total: { speak: [-1, 4] },
      words: ["Hi", "hi", ""],
      active: -3,
      got: ["first", "zzz", "first"],
    });
    expect(Object.keys(log.days)).toEqual(["2026-12-20"]);
    // tries are never fewer than right answers
    expect(log.days["2026-12-20"].tally.words).toEqual([5, 5]);
    expect(log.days["2026-12-20"].tally.listen).toEqual([0, 0]);
    expect(log.days["2026-12-20"].words).toEqual(["a"]);
    expect(log.total.speak).toEqual([0, 4]);
    expect(log.words).toEqual(["hi"]);
    expect(log.active).toBe(0);
    expect(log.got).toEqual(["first"]);
    expect(parseLog(null).days).toEqual({});
  });
});

describe("practice and the study streak", () => {
  it("a right answer in a game counts as a day of study", () => {
    const now = new Date(2026, 11, 20, 9);
    const s = applyPractice(emptyState(), now);
    expect(s.streak).toEqual({ current: 1, lastDay: todayKey(now) });
    expect(applyPractice(s, now).streak.current).toBe(1);
    expect(applyPractice(s, new Date(2026, 11, 21, 9)).streak.current).toBe(2);
  });

  it("a milestone pays once, and a freeze is given up to the most held", () => {
    const now = new Date(2026, 11, 20, 9);
    const s = applyFarmPrize(emptyState(), "milestone:first", 20, "x", now);
    expect(s.points.earned).toBe(20);
    expect(applyFarmPrize(s, "milestone:first", 20, "x", now)).toBe(s);
    let t = emptyState();
    for (let i = 0; i < MAX_FREEZES + 2; i++) t = applyGiftFreeze(t);
    expect(t.rewards.freezes).toBe(MAX_FREEZES);
  });
});
