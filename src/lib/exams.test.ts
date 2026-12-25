import { describe, expect, it } from "vitest";
import { getCourses, getLesson } from "@/lib/content";
import { courseExams, examResult } from "./exams";
import { applyCompleteLesson, emptyState } from "./progress-core";

const courses = await getCourses();
const exams = courseExams(courses);
const now = new Date("2026-12-25T08:00:00Z");

describe("the page of all tests", () => {
  it("has the test of every open course: the levels in their order, then the pronunciation course", () => {
    expect(exams.map((e) => e.name)).toEqual(["A1", "A2", "B1", "B2", "C1", "Phát âm"]);
    const open = courses.filter((c) => c.status === "open").map((c) => c.slug);
    expect(exams.map((e) => e.course).sort()).toEqual([...open].sort());
  });

  it("leads to lessons that are there: each test, and the review of each of its chapters, in order", async () => {
    for (const e of exams) {
      const slug = (href: string) => {
        expect(href.startsWith(`/hoc/${e.course}/`), href).toBe(true);
        return href.slice(`/hoc/${e.course}/`.length);
      };
      expect((await getLesson(e.course, slug(e.href)))?.lesson.final, e.href).toBe(true);
      const chapters = courses.find((c) => c.slug === e.course)!.modules.filter((m) => m.lessons.some((l) => l.review));
      expect(e.reviews.map((r) => [r.number, r.title])).toEqual(chapters.map((m, i) => [i + 1, m.title]));
      expect(e.reviews.length, e.course).toBeGreaterThan(1);
      for (const r of e.reviews) expect((await getLesson(e.course, slug(r.href)))?.lesson.review, r.href).toBe(true);
    }
  });

  it("says how long a test is", () => {
    for (const e of exams) expect(e.size, e.course).toMatch(/^\d\d câu, khoảng \d\d phút$/);
  });

  it("says how the learner did in it: nothing before, what is asked after a failure, the best score after a pass", () => {
    const [a1, a2] = exams;
    const slug = a1.href.split("/").at(-1)!;
    expect(examResult(emptyState(), a1)).toBeNull();
    const failed = applyCompleteLesson(emptyState(), a1.course, slug, 55, now, "final");
    expect(examResult(failed, a1)).toEqual({ passed: false, text: "55%, cần 70%" });
    expect(examResult(failed, a2)).toBeNull();
    const passed = applyCompleteLesson(failed, a1.course, slug, 85, now, "final");
    expect(examResult(passed, a1)).toEqual({ passed: true, text: "Đạt 85%" });
    expect(examResult(applyCompleteLesson(passed, a1.course, slug, 40, now, "final"), a1)).toEqual({ passed: true, text: "Đạt 85%" });
    expect(examResult(applyCompleteLesson(emptyState(), a1.course, slug, 70, now, "final"), a1)?.passed).toBe(true);
    expect(examResult(applyCompleteLesson(emptyState(), a1.course, slug, 69, now, "final"), a1)?.passed).toBe(false);
  });
});
