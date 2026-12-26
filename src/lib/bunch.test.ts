import { describe, expect, it } from "vitest";
import type { Course, Lesson } from "@/content/types";
import type { BankTopic } from "./bank";
import { BUNCH, bunchOf, expectedWords, wayDone, type Bunch } from "./bunch";
import { REVIEW_AT } from "./due";
import { studyStep } from "./learn-path";
import { MARKS_OF, PARTS } from "./part-marks";
import { applyFinishSession, applyToggleTopic, emptyState, lessonKey, topicKey, vocabKey, type ProgressState } from "./progress-core";

const lesson = (slug: string, over: Partial<Lesson> = {}): Lesson => ({ slug, title: slug, minutes: 25, steps: [], ...over });
const course = (level: "A1" | "A2" | "B1", lessons: Lesson[]): Course => ({
  slug: `tieng-anh-${level.toLowerCase()}`,
  title: `Tiếng Anh ${level}`,
  level,
  goal: "lo-trinh",
  summary: "",
  outcomes: [],
  audience: [],
  faqs: [],
  status: "open",
  modules: [{ id: "m", title: "Chương 1", lessons: [...lessons, lesson("thi", { final: true })] }],
});
const A1 = course("A1", ["a", "b", "c", "d", "e"].map((s) => lesson(s, s === "c" ? { extras: ["w3-1"] } : {})));
const A2 = course("A2", ["f", "g", "h"].map((s) => lesson(s)));
const courses = [A1, A2];
/** `n` topics of `size` words each: w1-0, w1-1, … */
const bank = (prefix: string, n: number, size: number): BankTopic[] =>
  Array.from({ length: n }, (_, t) => ({ id: `${prefix}${t + 1}`, title: `Chủ đề ${prefix}${t + 1}`, words: Array.from({ length: size }, (_, i) => `${prefix}${t + 1}-${i}`) }));
const banks = { [A1.slug]: bank("w", 4, 20), [A2.slug]: bank("v", 3, 20) };
const at = (h: number) => new Date(2026, 11, 20, h).toISOString();

const ALL = [...PARTS, ...PARTS.flatMap((p) => MARKS_OF[p])];
const cover = (s: ProgressState, c: Course, slugs: string[], h = 8): ProgressState => ({
  ...s,
  parts: { ...s.parts, ...Object.fromEntries(slugs.map((l) => [lessonKey(c.slug, l), ALL])) },
  practiced: { ...s.practiced, ...Object.fromEntries(slugs.map((l) => [lessonKey(c.slug, l), { n: 2, best: 90, at: at(h), covered: true }])) },
});
const learned = (s: ProgressState, c: Course, words: string[]): ProgressState => ({
  ...s,
  srs: { ...s.srs, ...Object.fromEntries(words.map((w) => [vocabKey(c.slug, w), { box: 1, due: "2026-12-30" }])) },
});
const passed = (s: ProgressState, c: Course): ProgressState => ({ ...s, lessons: { ...s.lessons, [lessonKey(c.slug, "thi")]: { done: true, score: 90, completedAt: at(9) } } });
const words = (c: Course, topics: number, size = 20) => banks[c.slug].slice(0, topics).flatMap((t) => t.words.slice(0, size));

const step = (state: ProgressState, over: Partial<Parameters<typeof bunchOf>[0]> = {}): Bunch | null =>
  bunchOf({ courses, state, study: studyStep(courses, state)!, reviewFirst: false, waiting: 0, banks, ...over });
const spelled = (b: Bunch | null) => b?.words.map((x) => x.w) ?? null;

describe("how far the learner is in a course", () => {
  it("counts the lessons behind them, and of the one under way the parts done", () => {
    const parted = course("A1", ["a", "b", "c"].map((s) => lesson(s, { parts: { talk: "x", hear: "x", read: "x", own: "x" } })));
    expect(wayDone(parted, emptyState())).toBe(0);
    expect(wayDone(parted, cover(emptyState(), parted, ["a"]))).toBe(1);
    const s = { ...cover(emptyState(), parted, ["a"]), parts: { [lessonKey(parted.slug, "a")]: ALL, [lessonKey(parted.slug, "b")]: ["words", "talk"] } };
    expect(wayDone(parted, s)).toBeCloseTo(1 + 2 / 5);
    // behind the learner after two sessions, with parts still to do
    const early = { ...cover(emptyState(), parted, ["a"]), parts: { [lessonKey(parted.slug, "a")]: ["words", "talk"] } };
    expect(wayDone(parted, early)).toBeCloseTo(2 / 5);
    expect(wayDone(A1, cover(emptyState(), A1, ["a", "b"]))).toBe(2);
  });
  it("asks no word of the bank in the first lesson, and all of them once the lessons are over", () => {
    expect(expectedWords(80, 0, 5)).toBe(0);
    expect(expectedWords(80, 1, 5)).toBe(0);
    expect(expectedWords(80, 2, 5)).toBe(20);
    expect(expectedWords(80, 2.5, 5)).toBe(30);
    expect(expectedWords(80, 5, 5)).toBe(80);
    expect(expectedWords(80, 1, 1)).toBe(80);
  });
});

describe("which new words come next", () => {
  it("are the first topic's, in its order, and run over into the next", () => {
    const s = learned(cover(emptyState(), A1, ["a", "b"]), A1, words(A1, 1, 15));
    const b = step(s)!;
    expect(spelled(b)!.slice(0, BUNCH)).toEqual(["w1-15", "w1-16", "w1-17", "w1-18", "w1-19", "w2-0", "w2-1", "w2-2"]);
    expect(b.topic).toEqual({ id: "w1", title: "Chủ đề w1" });
    expect(b.words[0]).toEqual({ key: "tieng-anh-a1/w1-15", w: "w1-15", course: A1.slug, topic: "w1" });
  });
  it("leave a word to the lesson that will teach it", () => {
    const upTo = learned(cover(emptyState(), A1, ["a", "b"]), A1, words(A1, 2));
    expect(spelled(step(upTo))).not.toContain("w3-1");
    expect(spelled(step(cover(upTo, A1, ["c"])))).toContain("w3-1");
  });
  it("are never one asked before, under any course", () => {
    const s = learned(cover(emptyState(), A1, ["a", "b"]), A2, ["w1-0"]);
    expect(spelled(step(s))![0]).toBe("w1-1");
  });
  it("go on with a topic the learner added, before the others", () => {
    const s = applyToggleTopic(cover(emptyState(), A1, ["a", "b"]), topicKey(A1.slug, "w3"));
    expect(step(s)!.topic.id).toBe("w3");
    // asked for as well, its words are still there once
    const both = step(s, { wanted: topicKey(A1.slug, "w3") })!;
    expect(new Set(spelled(both)).size).toBe(both.words.length);
  });
  it("are of the topic asked for, even one taken out", () => {
    const key = topicKey(A2.slug, "v2");
    const s = applyToggleTopic(applyToggleTopic(emptyState(), key), key);
    expect(step(s, { wanted: key })!.topic.id).toBe("v2");
    expect(spelled(step(s, { wanted: key }))!.slice(0, 2)).toEqual(["v2-0", "v2-1"]);
  });
  it("pass over a topic the learner took out", () => {
    const key = topicKey(A1.slug, "w1");
    const s = applyToggleTopic(applyToggleTopic(cover(emptyState(), A1, ["a", "b"]), key), key);
    const b = step(s)!;
    expect(b.topic.id).toBe("w2");
    expect(b.total).toBe(60);
  });
  it("of a level left behind, come before those of the level under way, only as many as were due there", () => {
    // four of five lessons of A1 done with half of the words that go with them: 30 of 60; then on to A2
    const s = cover(cover(learned(emptyState(), A1, words(A1, 2).slice(0, 30)), A1, ["a", "b", "c", "d"], 8), A2, ["f", "g"], 12);
    const b = step(s)!;
    expect(b.course.slug).toBe(A1.slug);
    expect(b.words.every((x) => x.course === A1.slug)).toBe(true);
    const more = learned(s, A1, words(A1, 3).filter((w) => w !== "w3-19" && w !== "w3-18"));
    expect(spelled(step(more))!.slice(0, 4)).toEqual(["w3-18", "w3-19", "v1-0", "v1-1"]);
  });
  it("are none of a level that was never studied", () => {
    const s = cover(emptyState(), A2, ["f", "g"]);
    expect(step(s)!.course.slug).toBe(A2.slug);
  });
  it("are enough for a session with fifteen words known already", () => {
    expect(step(cover(emptyState(), A1, ["a", "b"]))!.words).toHaveLength(23);
  });
  it("are none once every word was met", () => {
    const s = passed(cover(learned(learned(emptyState(), A1, words(A1, 4)), A2, words(A2, 3)), A2, ["f", "g", "h"]), A2);
    expect(step(s)).toBeNull();
  });
  it("say how many of the level's are met", () => {
    const b = step(learned(cover(emptyState(), A1, ["a", "b"]), A1, words(A1, 1, 9)))!;
    expect([b.met, b.total]).toEqual([9, 80]);
  });
});

describe("when they come", () => {
  const two = cover(emptyState(), A1, ["a", "b"]);
  it("once the learner is eight words behind what goes with their lessons", () => {
    expect(step(emptyState())!.now).toBe(false);
    expect(step(cover(emptyState(), A1, ["a"]))!.now).toBe(false);
    expect(step(two)!.now).toBe(true);
    expect(step(learned(two, A1, words(A1, 1, 12)))!.now).toBe(true);
    expect(step(learned(two, A1, words(A1, 1, 13)))!.now).toBe(false);
  });
  it("not for a level above the one under way, nor where all that is left is for lessons to teach", () => {
    expect(step(cover(cover(emptyState(), A2, ["f", "g"], 8), A1, ["a"], 12))!.now).toBe(false);
    const kept = { ...A1, modules: [{ ...A1.modules[0], lessons: A1.modules[0].lessons.map((l) => (l.slug === "e" ? { ...l, extras: words(A1, 1) } : l)) }] };
    const s = cover(emptyState(), kept, ["a", "b", "c", "d"]);
    const own = { [A1.slug]: banks[A1.slug].slice(0, 1) };
    expect(bunchOf({ courses: [kept, A2], state: applyToggleTopic(s, topicKey(A2.slug, "v1")), study: studyStep([kept, A2], s)!, reviewFirst: false, waiting: 0, banks: { ...own, [A2.slug]: banks[A2.slug] } })!.now).toBe(false);
  });
  it("not twice in a row: a lesson comes between", () => {
    const after = { ...two, bunch: { at: at(9), off: [] } };
    expect(step(after)!.now).toBe(false);
    expect(step(cover(after, A1, ["c"], 10))!.now).toBe(true);
  });
  it("not while more waits than a review can ask, but right after the review that comes first", () => {
    expect(step(two, { waiting: REVIEW_AT })!.now).toBe(false);
    expect(step(two, { waiting: REVIEW_AT, reviewFirst: true })!.now).toBe(true);
  });
  it("not before a level's test, nor as a level is reached: what is left comes once its first lesson has begun", () => {
    const all = learned(cover(emptyState(), A1, ["a", "b", "c", "d", "e"]), A1, words(A1, 3));
    expect(step(all)!.now).toBe(false);
    const up = passed(all, A1);
    expect(step(up)!.now).toBe(false);
    const begun = step(cover(up, A2, ["f"], 12))!;
    expect(begun.now).toBe(true);
    expect(begun.course.slug).toBe(A1.slug);
    // even fewer than eight
    expect(step(cover(passed(learned(all, A1, words(A1, 4).slice(0, 77)), A1), A2, ["f"], 12))!.now).toBe(true);
  });
  it("one after another once every level is passed", () => {
    const s = passed(learned(cover(emptyState(), A2, ["f", "g", "h"]), A2, words(A2, 1)), A2);
    expect(step(s)!.now).toBe(true);
    expect(step({ ...s, bunch: { at: at(20), off: [] } })!.now).toBe(true);
  });
  it("after a session of new words the day's lesson follows: the session counts as study done", () => {
    const done = applyFinishSession(two, { course: null, lesson: null, accuracy: 100, correct: 1, bestCombo: 1, xp: 10, words: step(two)!.words.slice(0, 8).map((x) => ({ key: x.key, ok: true })), bunch: { topics: [topicKey(A1.slug, "w1")], known: [] } }, new Date(2026, 11, 20, 13));
    expect(step(done)!.now).toBe(false);
    expect(step(done)!.met).toBe(8);
  });
});
