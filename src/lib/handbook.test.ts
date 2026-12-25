import { describe, expect, it } from "vitest";
import type { Course, Level } from "@/content/types";
import { getCourses } from "./content";
import { grammarIndex } from "./grammar";
import { handbookGroups, ownGroup } from "./handbook";
import { currentLevel, lessonsOf } from "./learn-path";
import { applyCompleteLesson, applyEnroll, applyFinishSession, applyPlacement, emptyState, type ProgressState } from "./progress-core";

const courses = await getCourses();
const by = (slug: string) => courses.find((c) => c.slug === slug)!;
const at = (level: Level) => by(`tieng-anh-${level.toLowerCase()}`);
const groups = handbookGroups(grammarIndex(courses));
const day = (n: number) => new Date(2026, 11, n, 8);

const lesson = (s: ProgressState, c: Course, nth: number, d: number) => applyCompleteLesson(s, c.slug, lessonsOf(c)[nth].slug, 90, day(d));
const practised = (s: ProgressState, c: Course, nth: number, d: number) =>
  applyFinishSession(s, { course: c.slug, lesson: lessonsOf(c)[nth].slug, accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, day(d));
const final = (s: ProgressState, c: Course, score: number, d: number) => applyCompleteLesson(s, c.slug, lessonsOf(c).find((l) => l.final)!.slug, score, day(d), "final", { weak: [] });
const placed = (s: ProgressState, level: Level, d: number) => applyPlacement(s, level, level, 60, day(d));

describe("the groups of the grammar handbook", () => {
  it("are the pronunciation course and the levels, by the names a learner calls them", () => {
    expect(groups.map((g) => g.name)).toEqual(["Phát âm", "A1", "A2", "B1", "B2", "C1"]);
    expect(groups.reduce((n, g) => n + g.entries.length, 0)).toBe(grammarIndex(courses).length);
  });

  it("open on A1 for a newcomer, and for who has only looked at a course", () => {
    expect(ownGroup(groups, emptyState())?.name).toBe("A1");
    expect(ownGroup(groups, applyEnroll(emptyState(), at("B2").slug))?.name).toBe("A1");
  });

  it("open on the level the learner is on", () => {
    const b1 = lesson(emptyState(), at("B1"), 0, 1);
    expect(ownGroup(groups, b1)?.name).toBe("B1");
    expect(ownGroup(groups, practised(emptyState(), at("A2"), 1, 1))?.name).toBe("A2");
    expect(ownGroup(groups, final(b1, at("B1"), 90, 2))?.name).toBe("B2");
    expect(ownGroup(groups, final(b1, at("B1"), 40, 2))?.name).toBe("B1");
    expect(ownGroup(groups, placed(emptyState(), "C1", 1))?.name).toBe("C1");
  });

  it("open on the level the rest of the site calls theirs, whatever was done in which order", () => {
    const ipa = by("phat-am-ipa");
    const states = [
      lesson(emptyState(), ipa, 0, 1),
      lesson(lesson(emptyState(), at("A2"), 0, 1), ipa, 0, 2),
      final(lesson(emptyState(), at("C1"), 0, 1), at("C1"), 90, 2),
      lesson(final(final(emptyState(), at("A1"), 90, 1), at("A2"), 90, 2), at("A1"), 3, 3),
      lesson(placed(emptyState(), "B2", 1), at("A2"), 2, 2),
      placed(lesson(emptyState(), at("A2"), 2, 1), "B2", 2),
      final(final(emptyState(), at("B1"), 90, 1), at("A1"), 90, 2),
      practised(final(lesson(emptyState(), at("A1"), 0, 1), at("A1"), 90, 2), at("B1"), 4, 3),
    ];
    for (const s of states) expect(ownGroup(groups, s)?.slug).toBe(currentLevel(courses, s)?.slug);
  });
});
