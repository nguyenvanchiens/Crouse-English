import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import clips from "@/content/audio/clips.json";
import { REAL } from "@/content/real";
import { flattenLessons } from "./course-utils";
import { coursePieces } from "./lesson-pieces";
import { lessonScenes } from "./lesson-scenes";
import { realAfter } from "./pack-parts";
import { buildPack } from "./practice-pack";
import { heardFor } from "./practice-time";
import { takenFrom, whoSays } from "./scene-credit";

/*
 * Real people from A2 on: a passage for each lesson, heard at the end of reviews once the lesson is behind the learner.
 */
const VIETNAMESE = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i;
const levels = Object.entries(REAL).map(([slug, all]) => ({ course: COURSES.find((c) => c.slug === slug)!, all }));
const lessonsOf = (slug: string) => flattenLessons(COURSES.find((c) => c.slug === slug)!).map((x) => x.lesson).filter((l) => l.parts);
const passages = levels.flatMap(({ course, all }) => Object.entries(all).map(([slug, p]) => [slug, course, p] as const));

describe("real people from A2 on", () => {
  it.each(["tieng-anh-a2", "tieng-anh-b1", "tieng-anh-b2", "tieng-anh-c1"])("speak for every lesson of %s", (slug) => {
    expect(Object.keys(REAL[slug])).toEqual(lessonsOf(slug).map((l) => l.slug));
    // each its own words
    const said = Object.values(REAL[slug]).flatMap((p) => p.lines.map((x) => x.en)).filter((x) => x.split(" ").length > 4);
    expect(new Set(said).size).toBe(said.length);
  });

  it.each(passages)("%s: the recording's own words, their meaning, and a question for every piece", (slug, course, p) => {
    const lesson = lessonsOf(course.slug).find((l) => l.slug === slug)!;
    expect(lesson.parts!.hear, "it has no part of its own").toBeUndefined();
    const clip = (clips as Record<string, { lines: number[][] }>)[slug];
    expect(p.lines).toHaveLength(clip.lines.length);
    for (const x of p.lines) {
      expect(x.en).not.toMatch(VIETNAMESE);
      expect(x.vi, `the meaning of "${x.en}"`).not.toBe("");
      expect(x.en.split(" ").length, `short enough to follow: ${x.en}`).toBeLessThanOrEqual(36);
    }
    expect(p.title.length).toBeLessThanOrEqual(34);
    expect(p.context).toMatch(VIETNAMESE);
    // every line belongs to a piece, and every piece has its question
    expect(p.pieces.length).toBeGreaterThanOrEqual(2);
    expect(p.pieces.at(-1)!.to).toBe(p.lines.length);
    expect(p.pieces.flatMap((x) => x.ask)).toEqual(p.questions.map((q) => q.id));
    const { scene, asks } = realAfter(course, lesson)!;
    expect(scene).toMatchObject({ real: true, title: p.title });
    // whose voices they are is said right
    const nasa = course.level === "B2" || course.level === "C1";
    expect(p.by).toBe(nasa ? "nasa" : undefined);
    expect(whoSays(scene)).toBe(nasa ? "Giọng người thật, trích từ NASA" : "Giọng người thật, trích từ VOA");
    expect(takenFrom(scene)).toMatch(nasa ? /podcast của NASA/ : /VOA Learning English/);
    for (const { from, to, exercise } of asks) expect(heardFor(scene, from, to), `${exercise.id}: seconds`).toBeGreaterThan(4);
    for (const { from, to, exercise } of asks) expect(heardFor(scene, from, to), `${exercise.id}: seconds`).toBeLessThan(40);
    for (const q of p.questions) {
      expect(q.id).toMatch(/-h\d$/);
      expect(q.options).toHaveLength(3);
      expect(new Set(q.options).size).toBe(3);
      expect(q.prompt.length, q.prompt).toBeLessThanOrEqual(90);
      for (const o of q.options) expect(o.length, o).toBeLessThanOrEqual(48);
      expect(q.explain).toMatch(VIETNAMESE);
      expect(VIETNAMESE.test(q.prompt), "in English from B1 on").toBe(course.level === "A2");
    }
    expect(new Set(p.questions.map((q) => q.answer)).size, "the right one is not always in the same place").toBeGreaterThan(1);
  });

  it("their questions have names of their own", () => {
    const ids = passages.flatMap(([, , p]) => p.questions.map((q) => q.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("are among the pieces a review can end with, and in the full lesson, but not in the five parts' page", () => {
    const a2 = COURSES.find((c) => c.slug === "tieng-anh-a2")!;
    const [first] = lessonsOf(a2.slug);
    const pieces = coursePieces(a2).filter((p) => p.lesson === first.slug);
    expect(pieces.filter((p) => p.of === "hear").map((p) => p.exercise.id)).toEqual(REAL[a2.slug][first.slug].questions.map((q) => q.id));
    expect(lessonScenes(a2, first)!.hear).toMatchObject({ scene: { real: true, title: REAL[a2.slug][first.slug].title } });
    expect(buildPack(a2, first.slug)!.parts!.hear).toBeUndefined();
    // a course without them
    expect(coursePieces(COURSES.find((c) => c.goal !== "lo-trinh" && flattenLessons(c)[0].lesson.parts)!).some((p) => p.of === "hear")).toBe(false);
  });
});
