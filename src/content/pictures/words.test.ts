import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { wordPicture } from "./words";
import words from "./words.json";

const sheets = words as Record<string, Record<string, { src: string; cols: number; rows: number; of: string[] }>>;

describe("the pictures of the new words", () => {
  it("each belongs to a new word of its lesson, in a square of its own", () => {
    for (const [slug, lessons] of Object.entries(sheets)) {
      const course = COURSES.find((c) => c.slug === slug)!;
      for (const [name, sheet] of Object.entries(lessons)) {
        const lesson = course.modules.flatMap((m) => m.lessons).find((l) => l.slug === name)!;
        const taught = [...lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word) : [])), ...(lesson.extras ?? [])];
        expect(taught, name).toEqual(expect.arrayContaining(sheet.of));
        expect(new Set(sheet.of).size, name).toBe(sheet.of.length);
        expect(sheet.of.length, name).toBeLessThanOrEqual(sheet.cols * sheet.rows);
        for (const [at, w] of sheet.of.entries()) expect(wordPicture(slug, name, w)).toEqual({ src: sheet.src, cols: sheet.cols, rows: sheet.rows, at });
      }
    }
  });

  it("a word that no drawing shows plainly has none", () => {
    expect(wordPicture("tieng-anh-a1", "chao-hoi-va-gioi-thieu", "no-such-word")).toBeNull();
    expect(wordPicture("tieng-anh-a1", "no-such-lesson", "hello")).toBeNull();
    expect(wordPicture("no-such-course", "chao-hoi-va-gioi-thieu", "hello")).toBeNull();
  });
});
