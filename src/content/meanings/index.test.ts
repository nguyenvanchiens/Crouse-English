import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { exerciseMeaning } from ".";

describe("the meanings of the practice sentences", () => {
  it("are the same for a chapter review's copy of an exercise as for the exercise", () => {
    const copies = COURSES.flatMap((c) => c.modules.flatMap((m) => m.lessons.filter((l) => l.review).flatMap((l) => l.steps.flatMap((s) => (s.type === "exercise" ? s.items : [])))));
    expect(copies.length).toBeGreaterThan(100);
    const lost = copies.filter((x) => exerciseMeaning(x.id.replace(/-r$/, "")) && !exerciseMeaning(x.id)).map((x) => x.id);
    expect(lost).toEqual([]);
  });
});
