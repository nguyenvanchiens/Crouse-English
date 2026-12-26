import type { Course } from "@/content/types";

/** A topic of a course's word bank, its words as they are written. */
export interface BankTopic {
  id: string;
  title: string;
  words: readonly string[];
}

const split = new WeakMap<Course, BankTopic[]>();

/** The topics of a course's word bank: of a summary in the order they are learned, of a whole course as they are written; none in an outline. */
export function topicsIn(course: Course): BankTopic[] {
  const before = split.get(course);
  if (before) return before;
  const topics = course.bank
    ? course.bank.map((t) => ({ ...t, words: t.words.split("|") }))
    : (course.wordBank ?? []).map(({ id, title, words }) => ({ id, title, words: words.map((w) => w.word) }));
  split.set(course, topics);
  return topics;
}

/** The same of several courses, by their slug. */
export const banksOf = (courses: readonly Course[]): Record<string, BankTopic[]> => Object.fromEntries(courses.map((c) => [c.slug, topicsIn(c)]));
