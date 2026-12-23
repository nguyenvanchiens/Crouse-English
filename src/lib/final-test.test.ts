import { describe, expect, it } from "vitest";
import { FINAL_PASS, FINAL_PER_CHAPTER } from "@/content/review";
import { getCourses } from "./content";
import { finalChapters, finalQuestions, weakReviews } from "./final-test";
import { lessonsOf } from "./learn-path";
import { seeded } from "./practice";
import { drawFinal } from "./test-draw";

const courses = (await getCourses()).filter((c) => c.status === "open");
const bankOf = (c: (typeof courses)[number]) => lessonsOf(c).find((l) => l.final)!.steps.flatMap((s) => (s.type === "exercise" ? s.items : []));

describe("a level test, chapter by chapter", () => {
  it("tells how each chapter went, for every course and draw", () => {
    for (const c of courses) {
      const bank = bankOf(c);
      const taught = c.modules.filter((m) => !m.lessons.some((l) => l.final));
      for (let seed = 1; seed <= 20; seed++) {
        const rng = seeded(seed);
        const ids = drawFinal(bank, taught.length, FINAL_PER_CHAPTER, [], rng).map((d) => d.id);
        expect(ids.length).toBe(finalQuestions(c));
        const answers = Object.fromEntries(ids.map((id) => [id, rng() < 0.6]));
        const chapters = finalChapters(c, answers);
        expect(chapters.map((x) => x.module.id)).toEqual(taught.map((m) => m.id));
        expect(chapters.every((x) => x.asked === FINAL_PER_CHAPTER && x.review.review)).toBe(true);
        expect(chapters.reduce((n, x) => n + x.right, 0)).toBe(Object.values(answers).filter(Boolean).length);
      }
    }
  });

  it("says how long it takes for as many questions as it asks", () => {
    for (const c of courses) {
      const { minutes } = lessonsOf(c).find((l) => l.final)!;
      const each = minutes / finalQuestions(c);
      expect(each, `${c.slug}: ${finalQuestions(c)} questions, ${minutes} minutes`).toBeGreaterThanOrEqual(1);
      expect(each, `${c.slug}: ${finalQuestions(c)} questions, ${minutes} minutes`).toBeLessThanOrEqual(1.5);
    }
  });

  it("a chapter is weak from three of five down, and a failed test always has one", () => {
    const c = courses.find((x) => x.slug === "tieng-anh-a1")!;
    const bank = bankOf(c);
    const size = bank.length / 4;
    const withRight = (right: number[]) => Object.fromEntries(right.flatMap((r, ch) => bank.slice(ch * size, ch * size + 5).map((x, i): [string, boolean] => [x.id, i < r])));
    expect(weakReviews(c, withRight([5, 3, 4, 0]))).toEqual(["on-tap-chuong-2", "on-tap-chuong-4"]);
    expect(weakReviews(c, withRight([5, 4, 4, 4]))).toEqual([]);
    for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5; b++) for (let d = 0; d <= 5; d++) for (let e = 0; e <= 5; e++) {
      if (((a + b + d + e) / 20) * 100 < FINAL_PASS) expect(weakReviews(c, withRight([a, b, d, e])).length, `${a}${b}${d}${e}`).toBeGreaterThan(0);
    }
  });

  it("says nothing about a chapter it knows no answer of", () => {
    const c = courses.find((x) => x.slug === "tieng-anh-a1")!;
    const bank = bankOf(c);
    // a test begun before answers were kept: only the last questions are known
    const some = Object.fromEntries(bank.slice(45, 50).map((x) => [x.id, false]));
    expect(finalChapters(c, some)).toEqual([]);
    expect(weakReviews(c, some)).toEqual([]);
    expect(finalChapters(c, {})).toEqual([]);
  });
});
