import { describe, expect, it } from "vitest";
import { getCourses, outlineCourse } from "./content";
import { currentLevel, lessonsOf } from "./learn-path";
import { applyCompleteLesson, applyEnroll, emptyState, type ProgressState } from "./progress-core";
import { ownLevelFirst } from "./vocab-levels";

const courses = (await getCourses()).filter((c) => c.wordBank?.length);
const by = (level: string) => courses.find((c) => c.level === level)!;
const now = new Date("2026-12-25T08:00:00");
const lesson = (s: ProgressState, level: string) => applyCompleteLesson(s, by(level).slug, lessonsOf(by(level))[0].slug, 90, now);
const pass = (s: ProgressState, level: string) => applyCompleteLesson(s, by(level).slug, lessonsOf(by(level)).find((l) => l.final)!.slug, 90, now, "final", { weak: [] });

/** The levels as the page lists them, the learner's own in brackets. */
const list = (s: ProgressState) => {
  const levels = courses.map((c) => ({ course: outlineCourse(c) }));
  return ownLevelFirst(levels, s).map((l) => (l.own ? `[${l.course.level}]` : l.course.level)).join(" ");
};

describe("the levels of the vocabulary page", () => {
  it("stand from A1 to C1 for who has done nothing, none called theirs", () => {
    expect(list(emptyState())).toBe("A1 A2 B1 B2 C1");
  });

  it("begin with the learner's own, the others in their order", () => {
    expect(list(lesson(emptyState(), "A1"))).toBe("[A1] A2 B1 B2 C1");
    expect(list(lesson(emptyState(), "B1"))).toBe("[B1] A1 A2 B2 C1");
    expect(list(lesson(emptyState(), "C1"))).toBe("[C1] A1 A2 B1 B2");
  });

  it("move on with a level passed, to the level the rest of the site calls theirs", () => {
    const s = pass(lesson(emptyState(), "A1"), "A1");
    expect(list(s)).toBe("[A2] A1 B1 B2 C1");
    expect(currentLevel(courses, s)?.level).toBe("A2");
  });

  it("call no level theirs for who only opened a course's page: that tells nothing", () => {
    expect(list(applyEnroll(emptyState(), by("B2").slug))).toBe("A1 A2 B1 B2 C1");
  });
});
