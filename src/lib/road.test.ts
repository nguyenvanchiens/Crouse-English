import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import type { Level } from "@/content/types";
import { topicsIn } from "./bank";
import { lessonsOf } from "./learn-path";
import { emptyState as fresh, lessonKey, vocabKey, type ProgressState } from "./progress-core";
import { DAYS, PACES, percentOf, roadOf, shareOf, todayText, whenText } from "./road";

const levelOf = (level: Level) => COURSES.find((c) => c.goal === "lo-trinh" && c.level === level)!;
const testDone = (level: Level, score: number): ProgressState["lessons"] => {
  const c = levelOf(level);
  const test = lessonsOf(c).find((l) => l.final)!;
  return { [lessonKey(c.slug, test.slug)]: { done: true, score, completedAt: "2026-12-20T02:00:00.000Z" } };
};

describe("the road to C1", () => {
  it("begins at nothing, with every day still to come", () => {
    const road = roadOf(COURSES, fresh(), 3)!;
    expect(road.at.level).toBe("A1");
    expect(road.share).toBe(0);
    expect(road.levelDays).toBe(DAYS[3].A1);
    expect(road.allDays).toBe(Object.values(DAYS[3]).reduce((a, b) => a + b, 0));
  });
  it("a level passed is behind, and its days with it", () => {
    const road = roadOf(COURSES, { ...fresh(), lessons: testDone("A1", 80) }, 3)!;
    expect(road.at.level).toBe("A2");
    expect(road.allDays).toBe(DAYS[3].A2 + DAYS[3].B1 + DAYS[3].B2 + DAYS[3].C1);
  });
  it("lessons and words both take one further, and a level is not whole before its test", () => {
    const a1 = levelOf("A1");
    const [first] = lessonsOf(a1);
    const at = "2026-12-20T02:00:00.000Z";
    const lesson: ProgressState = { ...fresh(), lessons: { [lessonKey(a1.slug, first.slug)]: { done: true, score: 100, completedAt: at } } };
    expect(shareOf(a1, lesson)).toBeGreaterThan(0);
    const word = topicsIn(a1)[0].words[0];
    const words: ProgressState = { ...lesson, srs: { [vocabKey(a1.slug, word)]: { box: 1, due: "2026-12-30" } } };
    expect(shareOf(a1, words)).toBeGreaterThan(shareOf(a1, lesson));
    const all = { ...fresh(), lessons: { ...Object.fromEntries(lessonsOf(a1).map((l) => [lessonKey(a1.slug, l.slug), { done: true, score: 100, completedAt: at }])), ...testDone("A1", 60) } };
    expect(shareOf(a1, all)).toBeLessThan(1);
  });
  it("the first session already shows, and only the test makes it whole", () => {
    expect([0, 0.004, 0.31, 0.995, 1].map(percentOf)).toEqual([0, 1, 31, 99, 100]);
  });
  it("says what is left of the day", () => {
    expect([0, 1, 3, 5].map((n) => todayText(n, 3))).toEqual(["Hôm nay cần 3 lượt. Bấm nút cam ở trên để bắt đầu.", "Xong 1 lượt, còn 2 lượt nữa là đủ hôm nay.", "Hôm nay đủ rồi. Mai học tiếp nhé!", "Hôm nay đủ rồi. Mai học tiếp nhé!"]);
  });
  it("nothing is left once C1 is passed", () => {
    expect(roadOf(COURSES, { ...fresh(), lessons: testDone("C1", 90) }, 3)).toBeNull();
  });
  it("more a day is never slower", () => {
    for (const level of ["A1", "A2", "B1", "B2", "C1"] as const) for (let i = 1; i < PACES.length; i++) expect(DAYS[PACES[i].sessions][level]).toBeLessThanOrEqual(DAYS[PACES[i - 1].sessions][level]);
  });
  it("says when by the month, and by the year from two years on", () => {
    expect(whenText("2026-12-26", 10)).toBe("khoảng tháng 1/2027");
    expect(whenText("2026-12-26", 150)).toBe("khoảng tháng 5/2027");
    expect(whenText("2026-12-26", 880)).toBe("khoảng giữa năm 2029");
  });
});
