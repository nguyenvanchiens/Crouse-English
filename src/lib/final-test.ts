import { FINAL_PER_CHAPTER } from "@/content/review";
import type { Course, Lesson, Module } from "@/content/types";
import { lessonsOf } from "./learn-path";

/*
 * What a level test says about each chapter: its bank holds the chapters one after the other in equal slices, and
 * every attempt draws the same number from each (see drawFinal).
 */

/** A chapter is to go over again with this many right, or fewer, of the FINAL_PER_CHAPTER asked. */
const WEAK_RIGHT = 3;

export interface ChapterResult {
  module: Module;
  /** the chapter's review lesson, whose quick practice goes over it */
  review: Lesson;
  right: number;
  asked: number;
  weak: boolean;
}

/** The chapters a course's test asks about, each with its review. */
const testedChapters = (course: Course) =>
  course.modules.filter((m) => !m.lessons.some((l) => l.final)).flatMap((module) => {
    const review = module.lessons.find((l) => l.review);
    return review ? [{ module, review }] : [];
  });

/** How many questions a course's test asks. */
export const finalQuestions = (course: Course): number => testedChapters(course).length * FINAL_PER_CHAPTER;

/**
 * How each chapter went in a test, from every question's id and whether it was right. Empty when some answers are
 * not known (a test begun before they were kept): part of a chapter would tell the wrong story.
 */
export function finalChapters(course: Course, answers: Record<string, boolean>): ChapterResult[] {
  const bank = lessonsOf(course).find((l) => l.final)?.steps.flatMap((s) => (s.type === "exercise" ? s.items : [])) ?? [];
  const chapters = testedChapters(course);
  const size = bank.length / chapters.length;
  const results = chapters.map(({ module, review }, i) => {
    const asked = bank.slice(i * size, (i + 1) * size).filter((x) => x.id in answers);
    const right = asked.filter((x) => answers[x.id]).length;
    return { module, review, right, asked: asked.length, weak: right <= WEAK_RIGHT };
  });
  return results.every((r) => r.asked === FINAL_PER_CHAPTER) ? results : [];
}

/** The chapters to go over again after a test, as the slugs of their reviews. */
export const weakReviews = (course: Course, answers: Record<string, boolean>): string[] =>
  finalChapters(course, answers).flatMap((c) => (c.weak ? [c.review.slug] : []));
