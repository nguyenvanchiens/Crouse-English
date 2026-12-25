import { describe, expect, it } from "vitest";
import type { Course, Lesson } from "@/content/types";
import { getCourses } from "./content";
import { lessonsOf } from "./learn-path";
import { askedStep, canOpen, onward, stepsOpen } from "./lesson-steps";
import { applyCompleteLesson, applyFinishSession, emptyState, type ProgressState } from "./progress-core";

const courses = (await getCourses()).filter((c) => c.status === "open");
const [B1, C1] = ["tieng-anh-b1", "tieng-anh-c1"].map((slug) => courses.find((c) => c.slug === slug)!);
const [first, second] = lessonsOf(B1);
const test = (c: Course) => lessonsOf(c).find((l) => l.final)!;
const now = new Date("2026-12-24T08:00:00");
const session = (s: ProgressState, l: Lesson) =>
  applyFinishSession(s, { course: B1.slug, lesson: l.slug, accuracy: 90, correct: 9, bestCombo: 3, words: [], xp: 10 }, now);
const full = (s: ProgressState, c: Course, l: Lesson, score = 90) => applyCompleteLesson(s, c.slug, l.slug, score, now, l.final ? "final" : "lesson");

const LAST = 6;
/** Seven steps, those of these numbers done. */
const done = (...steps: number[]) => Array.from({ length: LAST + 1 }, (_, k) => steps.includes(k));
const all = done(0, 1, 2, 3, 4, 5, 6);

describe("which steps of a lesson open", () => {
  it("in order until the lesson is passed: one after the step before it is done", () => {
    expect(done().map((_, k) => canOpen(done(), k, false))).toEqual([true, false, false, false, false, false, false]);
    expect(done().map((_, k) => canOpen(done(0, 1), k, false))).toEqual([true, true, true, false, false, false, false]);
  });

  it("every one of them once it is passed, with none done", () => {
    expect(done().map((_, k) => canOpen(done(), k, true))).toEqual(all);
  });

  it("a lesson is passed by its short sessions or in full, not by one session or by another lesson", () => {
    expect(stepsOpen(emptyState(), B1, first)).toBe(false);
    const once = session(emptyState(), first);
    expect(stepsOpen(once, B1, first)).toBe(false);
    const twice = session(once, first);
    expect(stepsOpen(twice, B1, first)).toBe(true);
    expect(stepsOpen(twice, B1, second)).toBe(false);
    expect(stepsOpen(full(emptyState(), B1, first), B1, first)).toBe(true);
  });

  it("with its level: what a pass leaves to do leads to lessons never opened", () => {
    expect(stepsOpen(full(emptyState(), B1, test(B1), 90), B1, first)).toBe(true);
    expect(stepsOpen(full(emptyState(), B1, test(B1), 40), B1, first)).toBe(false);
    expect(stepsOpen(full(emptyState(), C1, test(C1), 90), B1, first)).toBe(false);
  });
});

describe("the step an address asks for", () => {
  const { steps } = first;
  const at = (type: string) => steps.findIndex((s) => s.type === type);

  it("the conversation or the text, once the steps are open", () => {
    expect(askedStep(steps, "hoi-thoai", true)).toBe(at("dialogue"));
    expect(askedStep(steps, "bai-doc", true)).toBe(at("reading"));
    expect(at("dialogue")).toBeGreaterThan(0);
  });

  it("none for a lesson not passed yet: it begins where it would anyway", () => {
    expect(askedStep(steps, "hoi-thoai", false)).toBeNull();
    expect(askedStep(steps, "bai-doc", false)).toBeNull();
  });

  it("none with nothing in the address, or a word that names no step of the lesson", () => {
    expect(askedStep(steps, null, true)).toBeNull();
    expect(askedStep(steps, "video", true)).toBeNull();
    const review = lessonsOf(B1).find((l) => l.review)!;
    expect(askedStep(review.steps, "hoi-thoai", true)).toBeNull();
  });

  it("is found in every lesson with a conversation and a text", () => {
    const lessons = courses.flatMap(lessonsOf).filter((l) => l.steps.some((s) => s.type === "dialogue"));
    expect(lessons.length).toBeGreaterThan(100);
    for (const l of lessons) {
      expect(l.steps[askedStep(l.steps, "hoi-thoai", true)!].type, l.slug).toBe("dialogue");
      expect(l.steps[askedStep(l.steps, "bai-doc", true)!].type, l.slug).toBe("reading");
    }
  });
});

describe("where the main button leads", () => {
  it("in order: nowhere before the step is done, then to the next, at the end out of the lesson", () => {
    expect(onward(done(0, 1), 2, false)).toBeNull();
    expect(onward(done(0, 1, 2), 2, false)).toBe(3);
    // gone back to a step done before
    expect(onward(done(0, 1, 2), 0, false)).toBe(1);
    expect(onward(all, 3, false)).toBe(4);
    expect(onward(done(0, 1, 2, 3, 4, 5), LAST, false)).toBeNull();
    expect(onward(all, LAST, false)).toBe("finish");
  });

  it("the last step alone does not finish the lesson: it leads to the first one missing", () => {
    expect(onward(done(LAST), LAST, true)).toBe(0);
    expect(onward(done(0, 1, LAST), LAST, true)).toBe(2);
    // however the lesson came to its last step
    expect(onward(done(0, 1, LAST), LAST, false)).toBe(2);
  });

  it("finishing needs every step, whichever is missing and wherever it is asked", () => {
    for (let missing = 0; missing <= LAST; missing++) {
      const but = all.map((_, k) => k !== missing);
      for (let at = 0; at <= LAST; at++) {
        for (const open of [true, false]) expect(onward(but, at, open), `all but ${missing}, from ${at}`).not.toBe("finish");
      }
      expect(onward(but, LAST, true), `all but ${missing}`).toBe(missing === LAST ? null : missing);
    }
  });

  it("with every step open: on to the next one not done, done or not itself", () => {
    expect(onward(done(), 2, true)).toBe(3);
    expect(onward(done(2, 3), 2, true)).toBe(4);
    expect(onward(done(LAST), 5, true)).toBe(0);
    // the only one missing is the one on the screen
    expect(onward(done(0, 1, 2, 3, 5, LAST), 4, true)).toBeNull();
  });

  it("with every step open and done, the lesson can be finished from any of them", () => {
    expect(all.map((_, at) => onward(all, at, true))).toEqual(all.map(() => "finish"));
  });
});
