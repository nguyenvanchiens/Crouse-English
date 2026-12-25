import { describe, expect, it } from "vitest";
import {
  addDays,
  applyCompleteLesson,
  applyFinishSession,
  emptyState,
  MISTAKE_DAYS,
  mistakeCard,
  parseState,
  partsCopy,
  practiceCard,
  reviewCopy,
  SRS_INTERVALS,
  type ProgressState,
  type SessionInput,
  type SrsCard,
} from "./progress-core";

const DAY = "2026-12-23";
const at = (day: string, h = 10) => new Date(`${day}T${String(h).padStart(2, "0")}:00:00`);
const input = (over: Partial<SessionInput> = {}): SessionInput => ({ course: "a", lesson: "l1", accuracy: 80, correct: 8, bestCombo: 4, words: [], xp: 10, ...over });
const finish = (s: ProgressState, over: Partial<SessionInput>, day = DAY, h = 10) => applyFinishSession(s, input(over), at(day, h));

describe("a word's days", () => {
  it("grow from one day to four months while it is remembered, then stay there", () => {
    let srs: Record<string, SrsCard> = {};
    let day = DAY;
    const gaps: number[] = [];
    for (let i = 0; i < 10; i++) {
      srs = practiceCard(srs, "w", true, day);
      const next = srs.w.due;
      gaps.push(Math.round((Date.parse(next) - Date.parse(day)) / 86_400_000));
      day = next;
    }
    expect(gaps).toEqual([1, 2, 4, 7, 15, 30, 60, 120, 120, 120]);
    expect(SRS_INTERVALS.length).toBe(8);
  });
});

describe("a sentence done wrong", () => {
  it("comes back after two days, then after a week, and is let go once right both times", () => {
    let m = mistakeCard({}, "a/x1", false, DAY);
    expect(m).toEqual({ "a/x1": { box: 0, due: addDays(DAY, 2) } });
    const day = addDays(DAY, 2);
    m = mistakeCard(m, "a/x1", true, day);
    expect(m["a/x1"]).toEqual({ box: 1, due: addDays(day, 7) });
    expect(mistakeCard(m, "a/x1", true, addDays(day, 7))).toEqual({});
    expect(MISTAKE_DAYS).toEqual([2, 7]);
  });

  it("starts again when it is wrong again", () => {
    const m = mistakeCard({ "a/x1": { box: 1, due: DAY } }, "a/x1", false, DAY);
    expect(m["a/x1"]).toEqual({ box: 0, due: addDays(DAY, 2) });
  });

  it("is not moved by a right answer before its day, and a sentence never wrong is not filed", () => {
    const m = { "a/x1": { box: 0, due: addDays(DAY, 2) } };
    expect(mistakeCard(m, "a/x1", true, DAY)).toBe(m);
    expect(mistakeCard({}, "a/x2", true, DAY)).toEqual({});
  });

  it("is filed from a quick practice", () => {
    const s = finish(emptyState(), { exercises: [{ key: "a/x1", ok: false }, { key: "a/x2", ok: true }] });
    expect(s.mistakes).toEqual({ "a/x1": { box: 0, due: addDays(DAY, 2) } });
  });
});

describe("a review session", () => {
  const words = [{ key: "a/hello", ok: true }, { key: "b/book", ok: false }];
  it("is a day of study with its words, points and quests, and belongs to no lesson", () => {
    const before = { ...emptyState(), srs: { "a/hello": { box: 2, due: DAY }, "b/book": { box: 3, due: DAY } } };
    const s = applyFinishSession(before, input({ course: null, lesson: null, words, accuracy: 100, correct: 14 }), at(DAY));
    expect(s.streak).toEqual({ current: 1, lastDay: DAY });
    expect(s.practiced).toEqual({});
    expect(s.enrolled).toEqual([]);
    expect(s.srs).toEqual({ "a/hello": { box: 3, due: addDays(DAY, 4) }, "b/book": { box: 0, due: addDays(DAY, 1) } });
    expect(s.reviews).toMatchObject({ n: 1, best: 100, run: 1 });
    expect(s.daily).toMatchObject({ sessions: 1, correct: 14, perfect: 1, words: 1 });
    expect(s.points.earned).toBeGreaterThan(10);
  });

  it("counts how many came in a row, until a lesson is practised or finished", () => {
    let s = applyFinishSession(emptyState(), input({ course: null, lesson: null }), at(DAY, 8));
    s = applyFinishSession(s, input({ course: null, lesson: null }), at(addDays(DAY, 1), 8));
    expect(s.reviews).toMatchObject({ n: 2, run: 2 });
    const practised = finish(s, {}, addDays(DAY, 2));
    expect(practised.reviews).toMatchObject({ n: 2, run: 0 });
    const full = applyCompleteLesson(s, "a", "l1", 90, at(addDays(DAY, 2)));
    expect(full.reviews).toMatchObject({ n: 2, run: 0 });
  });
});

describe("a lesson practised is behind the learner", () => {
  const lessonWords = ["a/one", "a/two", "a/three"];
  const met = lessonWords.map((key) => ({ key, ok: true }));
  const rec = (s: ProgressState) => s.practiced["a/l1"];

  it("after two sessions once every word of it has been met, with a session at least 60% right", () => {
    const one = finish(emptyState(), { lessonWords, words: met });
    expect(rec(one).covered).toBe(false);
    expect(rec(finish(one, { lessonWords, words: [] })).covered).toBe(true);
  });

  it("not while words of it are still to be met", () => {
    const s = finish(finish(emptyState(), { lessonWords, words: met.slice(0, 2) }), { lessonWords, words: [] });
    expect(rec(s)).toMatchObject({ n: 2, covered: false });
    expect(rec(finish(s, { lessonWords, words: met.slice(2) })).covered).toBe(true);
  });

  it("not on wrong answers alone, but never a wall: four sessions always do", () => {
    let s = emptyState();
    for (let i = 1; i <= 3; i++) s = finish(s, { lessonWords, words: met, accuracy: 20 });
    expect(rec(s)).toMatchObject({ n: 3, covered: false });
    s = finish(s, { lessonWords, words: met, accuracy: 20 });
    expect(rec(s).covered).toBe(true);
  });

  it("keeps the day it was first practised beside the last", () => {
    const [day1, day2, day3] = ["2026-12-01", "2026-12-05", "2026-12-09"];
    const iso = (day: string) => at(day).toISOString();
    const twice = (s: ProgressState) => finish(finish(s, {}, day2), {}, day3);
    expect(rec(twice(finish(emptyState(), {}, day1)))).toMatchObject({ n: 3, first: iso(day1), at: iso(day3) });
    // one saved before that day was kept has its last one to go by
    expect(rec(twice({ ...emptyState(), practiced: { "a/l1": { n: 1, best: 90, at: iso(day1), covered: false } } }))).toMatchObject({ n: 3, first: iso(day1), at: iso(day3) });
  });

  it("and stays so", () => {
    let s = finish(finish(emptyState(), { lessonWords, words: met }), { lessonWords, words: [] });
    s = finish(s, { lessonWords: [...lessonWords, "a/four"], words: [], accuracy: 0 });
    expect(rec(s).covered).toBe(true);
  });
});

describe("a lesson finished in full", () => {
  it("makes no pile: a word has its day only once it was asked, the first time in a session", () => {
    const s = { ...emptyState(), srs: { "a/two": { box: 3, due: "2027-01-09" } } };
    expect(applyCompleteLesson(s, "a", "l1", 90, at(DAY)).srs).toEqual(s.srs);
  });

  it("files three of its new mistakes, the first ones, and starts again any already there", () => {
    const s = { ...emptyState(), mistakes: { "a/x9": { box: 2, due: "2027-01-09" } } };
    const wrong = ["a/x1", "a/x2", "a/x3", "a/x4", "a/x9"].map((key) => ({ key, ok: false }));
    const { mistakes } = applyCompleteLesson(s, "a", "l1", 40, at(DAY), "lesson", { exercises: wrong });
    expect(Object.keys(mistakes).sort()).toEqual(["a/x1", "a/x2", "a/x3", "a/x9"]);
    expect(mistakes["a/x9"]).toEqual({ box: 0, due: addDays(DAY, 2) });
  });

  it("files the exercises done wrong, and moves on those due that were right", () => {
    const s = { ...emptyState(), mistakes: { "a/x2": { box: 0, due: DAY } } };
    const next = applyCompleteLesson(s, "a", "l1", 60, at(DAY), "lesson", { exercises: [{ key: "a/x1", ok: false }, { key: "a/x2", ok: true }] });
    expect(next.mistakes).toEqual({ "a/x1": { box: 0, due: addDays(DAY, 2) }, "a/x2": { box: 1, due: addDays(DAY, 7) } });
  });

  it("records a level test: when, its score, and the chapters to go over again", () => {
    const failed = applyCompleteLesson(emptyState(), "a", "final", 55, at(DAY), "final", { weak: ["ch1", "ch3"] });
    expect(failed.tests).toEqual({ a: { at: at(DAY).toISOString(), score: 55, weak: ["ch1", "ch3"], revised: [] } });
    expect(failed.lessons["a/final"]).toMatchObject({ done: true, score: 55 });
    // the next one's own score, though a worse one: the best is with the lesson
    const worse = applyCompleteLesson(failed, "a", "final", 40, at(addDays(DAY, 1)), "final", { weak: ["ch2"] });
    expect([worse.tests.a.score, worse.lessons["a/final"].score]).toEqual([40, 55]);
    const passed = applyCompleteLesson(failed, "a", "final", 80, at(addDays(DAY, 3)), "final", { weak: [] });
    expect(passed.tests.a).toMatchObject({ score: 80, weak: [] });
    expect(passed.lessons["a/final"].score).toBe(80);
  });

  it("dates a level test from the day it was first passed: the certificate says when it was earned", () => {
    const take = (s: ProgressState, score: number, day: string) => applyCompleteLesson(s, "a", "final", score, at(day), "final");
    const when = (s: ProgressState) => s.lessons["a/final"].completedAt;
    const failed = take(take(emptyState(), 40, "2026-12-10"), 55, "2026-12-12");
    expect(when(failed)).toBe(at("2026-12-10").toISOString());
    const passed = take(failed, 70, "2026-12-20");
    expect(when(passed)).toBe(at("2026-12-20").toISOString());
    // whatever comes after
    expect(when(take(take(passed, 40, "2026-12-22"), 95, "2026-12-23"))).toBe(when(passed));
  });

  it("ticks a weak chapter off once it is practised, or its review done in full", () => {
    const failed = applyCompleteLesson(emptyState(), "a", "final", 55, at(DAY), "final", { weak: ["ch1", "ch3"] });
    const one = finish(failed, { lesson: "ch3" });
    expect(one.tests.a.revised).toEqual(["ch3"]);
    expect(finish(one, { lesson: "ch3" }).tests.a.revised).toEqual(["ch3"]);
    expect(finish(one, { lesson: "l1" }).tests).toBe(one.tests);
    expect(finish(one, { course: "b", lesson: "ch1" }).tests).toBe(one.tests);
    expect(applyCompleteLesson(one, "a", "ch1", 80, at(DAY), "review").tests.a.revised).toEqual(["ch3", "ch1"]);
  });

  it("files no question of a level test, so the next one is not given away", () => {
    const s = applyCompleteLesson(emptyState(), "a", "final", 55, at(DAY), "final", { weak: [], exercises: [{ key: "a/x1", ok: false }] });
    expect(s.mistakes).toEqual({});
  });

  it("an ordinary lesson leaves no test behind", () => {
    expect(applyCompleteLesson(emptyState(), "a", "l1", 55, at(DAY)).tests).toEqual({});
  });
});

describe("what was saved", () => {
  it("survives a reload", () => {
    let s = finish(emptyState(), { lessonWords: ["a/one"], words: [{ key: "a/one", ok: true }], exercises: [{ key: "a/x1", ok: false }] });
    s = applyFinishSession(s, input({ course: null, lesson: null }), at(DAY, 12));
    s = applyCompleteLesson(s, "a", "final", 55, at(DAY, 13), "final", { weak: ["ch1", "ch2"] });
    s = finish(s, { lesson: "ch2" }, DAY, 14);
    const back = parseState(JSON.stringify(s), null, JSON.stringify(partsCopy(s)));
    expect(back).toEqual(s);
  });

  it("of an earlier version is read as before, and nobody is sent back: two sessions had covered a lesson", () => {
    const old = parseState(
      JSON.stringify({
        version: 1,
        lessons: { "a/final": { done: true, score: 45, completedAt: "2026-12-01T00:00:00.000Z" } },
        practiced: { "a/l1": { n: 2, best: 0, at: "2026-12-01T00:00:00.000Z" }, "a/l2": { n: 1, best: 90, at: "2026-12-01T00:00:00.000Z" } },
        srs: { "a/one": { box: 6, due: "2026-12-01" } },
      }),
    );
    expect(old.practiced["a/l1"].covered).toBe(true);
    expect(old.practiced["a/l2"].covered).toBe(false);
    expect(old.mistakes).toEqual({});
    expect(old.tests).toEqual({});
    expect(old.reviews).toEqual({ n: 0, best: 0, at: "", run: 0 });
    expect(old.srs["a/one"]).toEqual({ box: 6, due: "2026-12-01" });
  });

  it("comes back from its second copy when a page opened before the update has written the progress without it", () => {
    let s = finish(emptyState(), { exercises: [{ key: "a/x1", ok: false }] });
    s = applyFinishSession(s, input({ course: null, lesson: null }), at(DAY, 12));
    s = applyCompleteLesson(s, "a", "final", 55, at(DAY, 13), "final", { weak: ["ch1"] });
    const copy = JSON.stringify(reviewCopy(s));
    // the code before the update keeps only the fields it knows
    const { mistakes, reviews, tests, ...known } = s;
    expect(Object.keys(mistakes)).toEqual(["a/x1"]);
    expect(reviews.n).toBe(1);
    expect(Object.keys(tests)).toEqual(["a"]);
    expect(parseState(JSON.stringify(known), copy, JSON.stringify(partsCopy(s)))).toEqual(s);
    // what the progress itself says goes first, even when it says nothing is left
    expect(parseState(JSON.stringify({ ...s, mistakes: {} }), copy).mistakes).toEqual({});
    // a copy that cannot be read, or none, is an earlier version's save; progress wiped by the learner stays wiped
    expect(parseState(JSON.stringify(known), "{").mistakes).toEqual({});
    expect(parseState(JSON.stringify(known), null).tests).toEqual({});
    expect(parseState(null, copy)).toEqual(emptyState());
  });

  it("drops what cannot be read", () => {
    const s = parseState(
      JSON.stringify({
        version: 1,
        mistakes: { ok: { box: 1, due: DAY }, bad: { box: -1, due: DAY }, worse: "x" },
        tests: { a: { at: "nope", score: 50, weak: [] }, b: { at: "2026-12-01T00:00:00.000Z", score: 50, weak: ["ch1", 3], revised: "ch1" }, c: { at: "2026-12-01T00:00:00.000Z", score: "50" } },
        reviews: { n: "many" },
        practiced: { "a/l1": { n: 1, best: 90, first: "long ago", at: "2026-12-01T00:00:00.000Z", covered: "yes" } },
      }),
    );
    expect(s.mistakes).toEqual({ ok: { box: 1, due: DAY } });
    expect(s.tests).toEqual({ b: { at: "2026-12-01T00:00:00.000Z", score: 50, weak: ["ch1"], revised: [] } });
    expect(s.reviews).toEqual({ n: 0, best: 0, at: "", run: 0 });
    expect(s.practiced["a/l1"]).toEqual({ n: 1, best: 90, at: "2026-12-01T00:00:00.000Z", covered: false });
  });
});
