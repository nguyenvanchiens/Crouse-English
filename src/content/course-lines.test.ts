import { describe, expect, it } from "vitest";
import { COURSES } from "./index";
import { COURSE_LINES } from "./course-lines";

describe("what a course is, in the two lines a phone has for it", () => {
  it.each(COURSES.map((c) => [c.slug, c.summary] as const))("%s has a whole sentence of its own, short enough for a narrow phone", (slug, summary) => {
    const line = COURSE_LINES[slug];
    expect(line).toMatch(/^\p{Lu}.*\.$/u);
    expect(line.length).toBeLessThanOrEqual(64);
    expect(line.length).toBeLessThan(summary.length);
  });
});
