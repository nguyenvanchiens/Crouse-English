import { FINAL_SLUG } from "@/content/review";
import type { Course, Goal, Lesson } from "@/content/types";
import type { GrammarEntry } from "./grammar";
import { currentLevel } from "./learn-path";
import type { ProgressState } from "./progress-core";

/** What any list by course says of a lesson: the grammar handbook's lectures, the passages of real people. */
type OfLesson = Pick<GrammarEntry, "courseSlug" | "courseTitle" | "level" | "lessonSlug" | "lessonTitle">;

/** One course's part of such a list. */
export interface HandbookGroup<E extends OfLesson = GrammarEntry> {
  slug: string;
  title: string;
  /** on its button: "Phát âm", "A1" */
  name: string;
  entries: E[];
}

const IPA = "phat-am-ipa";

export function handbookGroups<E extends OfLesson>(entries: E[]): HandbookGroup<E>[] {
  return [...new Set(entries.map((e) => e.courseSlug))].map((slug) => {
    const own = entries.filter((e) => e.courseSlug === slug);
    return { slug, title: own[0].courseTitle, name: slug === IPA ? "Phát âm" : own[0].level, entries: own };
  });
}

/** As much of a course as its part of the list tells: the lessons that are in it, and its test. */
const outline = <E extends OfLesson>({ slug, title, entries }: HandbookGroup<E>) => {
  const lessons: Lesson[] = [...entries.map((e) => ({ slug: e.lessonSlug, title: e.lessonTitle })), { slug: FINAL_SLUG, title: "", final: true }].map((l) => ({ minutes: 0, steps: [], ...l }));
  const goal: Goal = slug === IPA ? "phat-am" : "lo-trinh";
  return { slug, title, goal, level: entries[0].level, status: "open", modules: [{ id: slug, title, lessons }] } as unknown as Course;
};

/** The part of the level the learner is on; A1's for a newcomer. */
export function ownGroup<E extends OfLesson>(groups: HandbookGroup<E>[], state: ProgressState): HandbookGroup<E> | undefined {
  const level = currentLevel(groups.map(outline), state);
  return groups.find((g) => g.slug === level?.slug);
}
