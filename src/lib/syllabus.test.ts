import { describe, expect, it } from "vitest";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { getCourses } from "./content";
import { lessonsOf } from "./learn-path";
import { applyCompleteLesson, applyFinishSession, applyPutAside, emptyState, type ProgressState } from "./progress-core";
import { PARTS } from "./part-marks";
import { placeIn } from "./syllabus";

const courses = await getCourses();
const by = (slug: string) => courses.find((c) => c.slug === slug)!;
const [IPA, A1, B1, IELTS] = ["phat-am-ipa", "tieng-anh-a1", "tieng-anh-b1", "ielts"].map(by);
const now = new Date("2026-12-25T08:00:00");
const study = (c: Course) => lessonsOf(c).filter((l) => !l.final);
const testOf = (c: Course) => lessonsOf(c).find((l) => l.final)!;

const inFull = (s: ProgressState, c: Course, lessons: Lesson[]): ProgressState => lessons.reduce((x, l) => applyCompleteLesson(x, c.slug, l.slug, 90, now), s);
const tested = (s: ProgressState, c: Course, score: number, weak: string[] = []): ProgressState => applyCompleteLesson(s, c.slug, testOf(c).slug, score, now, "final", { weak });
/** The number of the open chapter, from 1 (null when all are shut), and the title of the lesson marked as the next one. */
const open = (s: ProgressState, c: Course) => {
  const { chapter, lesson } = placeIn(c, s);
  return [chapter === null ? null : c.modules.findIndex((m) => m.id === chapter) + 1, lessonsOf(c).find((l) => l.slug === lesson)?.title ?? null];
};

describe("where a course's contents open", () => {
  it("is at the first lesson for who has not begun the course, whatever they did in another", () => {
    expect(open(emptyState(), A1)).toEqual([1, study(A1)[0].title]);
    expect(open(inFull(emptyState(), A1, A1.modules[0].lessons), B1)).toEqual([1, study(B1)[0].title]);
  });

  it("is at the learner's next lesson, in its chapter", () => {
    const [one, two, three] = B1.modules;
    expect(open(inFull(emptyState(), B1, one.lessons.slice(0, 2)), B1)).toEqual([1, one.lessons[2].title]);
    expect(open(inFull(emptyState(), B1, one.lessons), B1)).toEqual([2, two.lessons[0].title]);
    expect(open(inFull(emptyState(), B1, [...one.lessons, ...two.lessons]), B1)).toEqual([3, three.lessons[0].title]);
  });

  it("goes back for a part put aside, which is asked for again before the chapter is gone over", () => {
    const { lessons } = A1.modules[0];
    const review = lessons.find((l) => l.review)!;
    const parts = (s: ProgressState, l: Lesson, which: readonly LessonPart[]) =>
      which.reduce((x, part) => applyFinishSession(x, { course: A1.slug, lesson: l.slug, part, marks: ["heard:talk", "heard:hear", "said", "wrote"], accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, now), s);
    const [third, ...others] = [lessons[2], ...lessons.filter((l) => l.parts && l !== lessons[2])];
    const rest = others.reduce((s, l) => parts(s, l, PARTS), emptyState());
    const whole = parts(rest, third, PARTS);
    expect(open(whole, A1)).toEqual([1, review.title]);
    expect(open(inFull(whole, A1, [review]), A1)).toEqual([2, A1.modules[1].lessons[0].title]);
    const aside = applyPutAside(parts(rest, third, ["words", "talk", "hear", "read"]), A1.slug, third.slug, "own");
    expect(open(aside, A1)).toEqual([1, third.title]);
  });

  it("is at the test once all lessons are behind, then where the test sends back to, and nowhere when nothing is left", () => {
    const behind = inFull(emptyState(), B1, study(B1));
    expect(open(behind, B1)).toEqual([B1.modules.length, testOf(B1).title]);
    const weak = B1.modules[1].lessons.find((l) => l.review)!;
    expect(open(tested(behind, B1, 40, [weak.slug]), B1)).toEqual([2, weak.title]);
    expect(open(tested(behind, B1, 90), B1)).toEqual([null, null]);
    expect(open(tested(inFull(emptyState(), IPA, study(IPA)), IPA, 90), IPA)).toEqual([null, null]);
  });

  it("is at the first chapter of a course that is not open yet, where there is only something to read", () => {
    expect(open(emptyState(), IELTS)).toEqual([1, null]);
  });
});
