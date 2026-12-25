import { existsSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import icons from "./icons.json";
import { PARTS } from "@/lib/part-marks";
import { homePictures, lessonIcon, partIcon, scenePicture } from "./index";
import scenes from "./scenes.json";
import words from "./words.json";

const FOLDER = "public/du-lieu/tranh/";
const lessons = COURSES.filter((c) => c.status === "open").flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => ({ course: c.slug, l }))));

describe("the pictures of the lessons", () => {
  it("every lesson learned part by part has the scene of its conversation", () => {
    for (const { l } of lessons) if (l.parts) expect(scenePicture(l.slug), l.slug).toMatch(new RegExp(`^/du-lieu/tranh/${l.slug}\\.[0-9a-f]{10}\\.webp$`));
    expect(scenePicture("no-such-lesson")).toBeNull();
  });

  it("every file named is there, and no other", () => {
    const sheets = [icons, ...Object.values(words)].flatMap((page) => Object.values(page as Record<string, { src: string }>));
    const named = [...Object.values(scenes), ...sheets.map((s) => s.src)].map((src) => src.replace("/du-lieu/tranh/", ""));
    for (const file of named) expect(existsSync(FOLDER + file), file).toBe(true);
    expect(readdirSync(FOLDER).sort()).toEqual([...named].sort());
  });

  it("an icon belongs to a lesson of its course, in a square of its own", () => {
    for (const [course, sheet] of Object.entries(icons as Record<string, { cols: number; rows: number; of: string[] }>)) {
      if (course === "chung") continue;
      const slugs = lessons.filter((x) => x.course === course).map((x) => x.l.slug);
      expect(slugs, course).toEqual(expect.arrayContaining(sheet.of));
      expect(new Set(sheet.of).size).toBe(sheet.of.length);
      expect(sheet.of.length).toBeLessThanOrEqual(sheet.cols * sheet.rows);
      for (const [i, slug] of sheet.of.entries()) expect(lessonIcon(course, slug)?.at).toBe(i);
    }
    expect(lessonIcon("tieng-anh-a1", "no-such-lesson")).toBeNull();
  });

  it("every lesson there is has one: the reviews and the final tests share theirs", () => {
    expect(lessons.filter(({ course, l }) => !lessonIcon(course, l.slug)).map(({ course, l }) => `${course}/${l.slug}`)).toEqual([]);
    const seen = new Map<string, string[]>();
    for (const { course, l } of lessons) {
      const { src, at } = lessonIcon(course, l.slug)!;
      seen.set(`${src} ${at}`, [...(seen.get(`${src} ${at}`) ?? []), l.slug]);
    }
    for (const slugs of seen.values()) if (slugs.length > 1) expect(slugs.every((s) => s.startsWith("on-tap-chuong")) || slugs.every((s) => s === "kiem-tra-cuoi-khoa"), slugs.join(" ")).toBe(true);
  });

  it("names the pictures the home page shows on the day of a lesson and on the next", () => {
    const a1 = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
    const [first, second] = a1.modules[0].lessons;
    const shown = homePictures(a1, first.slug);
    expect(shown).toEqual([lessonIcon(a1.slug, first.slug)!.src, lessonIcon(a1.slug, "kiem-tra-cuoi-khoa")!.src, scenePicture(first.slug), scenePicture(second.slug)]);
    // a level without scenes has its icons only
    const b2 = COURSES.find((c) => c.slug === "tieng-anh-b2")!;
    expect(homePictures(b2, b2.modules[0].lessons[0].slug)).toHaveLength(2);
    // a course with nothing left to do
    expect(homePictures(a1, null)).toHaveLength(2);
  });

  it("every part of a lesson has one of its own", () => {
    expect(new Set(PARTS.map((p) => partIcon(p)?.at)).size).toBe(PARTS.length);
    for (const p of PARTS) expect(partIcon(p)?.src).toMatch(/^\/du-lieu\/tranh\/icons-chung\./);
  });
});
