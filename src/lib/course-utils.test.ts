import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { filterCourses, flattenLessons, isGoal, isLevel, lessonParts, lessonTotal, suggestCourseSlug } from "./course-utils";
import { courseStanding } from "./learn-path";
import { emptyState } from "./progress-core";

describe("filterCourses", () => {
  it("filters by goal and level, and returns all without a filter", () => {
    expect(filterCourses(COURSES, {})).toHaveLength(COURSES.length);
    expect(filterCourses(COURSES, { goal: "ielts" }).map((c) => c.slug)).toEqual(["ielts"]);
    expect(filterCourses(COURSES, { level: "A1" }).every((c) => c.level === "A1")).toBe(true);
    expect(filterCourses(COURSES, { goal: "ielts", level: "A1" })).toEqual([]);
  });
});

describe("guards", () => {
  it("accepts only known values", () => {
    expect(isGoal("toeic")).toBe(true);
    expect(isGoal("math")).toBe(false);
    expect(isGoal(null)).toBe(false);
    expect(isLevel("B2")).toBe(true);
    expect(isLevel("b2")).toBe(false);
  });
});

describe("flattenLessons", () => {
  it("keeps module order", () => {
    const flat = flattenLessons(COURSES.find((c) => c.slug === "tieng-anh-a1")!);
    expect(flat[0].lesson.slug).toBe("chao-hoi-va-gioi-thieu");
    expect(flat[0].module.id).toBe("m1");
  });
});

describe("suggestCourseSlug", () => {
  it("maps levels to a course", () => {
    expect(suggestCourseSlug("A1")).toBe("tieng-anh-a1");
    expect(suggestCourseSlug("B2")).toBe("tieng-anh-b2");
    expect(suggestCourseSlug("C1")).toBe("tieng-anh-c1");
  });
});

describe("lessonParts", () => {
  const a1 = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
  const all = a1.modules.flatMap((m) => m.lessons);

  it("tells lessons, chapter reviews and the level test apart, and leaves out what there is none of", () => {
    expect(lessonParts(all)).toEqual(["22 bài học", "4 bài ôn tập", "1 bài kiểm tra"]);
    expect(lessonParts(a1.modules[0].lessons)).toEqual(["6 bài học", "1 bài ôn tập"]);
    expect(lessonParts(a1.modules.at(-1)!.lessons)).toEqual(["1 bài kiểm tra"]);
  });

  it("comes to one number of lessons before and after a learner starts", () => {
    expect(lessonTotal(a1)).toBe(26);
    for (const c of COURSES) expect(lessonTotal(c)).toBe(courseStanding(c, emptyState()).total);
  });
});
