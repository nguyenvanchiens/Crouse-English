import { describe, expect, it } from "vitest";
import type { Course, Lesson } from "@/content/types";
import { getCourses } from "./content";
import { lessonsOf } from "./learn-path";
import { hoursOfLevels, levelRows, partLines } from "./pitch";

const courses = await getCourses();
const course = (slug: string): Course => courses.find((c) => c.slug === slug)!;
const lesson = (minutes: number, more: Partial<Lesson> = {}): Lesson => ({ slug: `bai-${minutes}`, title: "Bài", minutes, steps: [], ...more });
const long = (slug: string, lessons: Lesson[]): Course => ({ ...course(slug), modules: [{ id: "m1", title: "Chương 1", lessons }] });

describe("the levels, as someone who has not begun sees them", () => {
  it("go from A1 to C1 in this order, and the pronunciation course stands beside the way, after them", () => {
    const rows = levelRows([...courses].reverse());
    expect(rows.map((r) => [r.title, r.href, r.level])).toEqual([
      ["A1: Nền tảng", "/khoa-hoc/tieng-anh-a1", "A1"],
      ["A2: Giao tiếp hằng ngày", "/khoa-hoc/tieng-anh-a2", "A2"],
      ["B1: Tự tin trò chuyện", "/khoa-hoc/tieng-anh-b1", "B1"],
      ["B2: Tiếng Anh công việc", "/khoa-hoc/tieng-anh-b2", "B2"],
      ["C1: Thành thạo", "/khoa-hoc/tieng-anh-c1", "C1"],
      ["Bước 0: Phát âm chuẩn với IPA", "/khoa-hoc/phat-am-ipa", null],
    ]);
  });

  it("each has its own calf and says what one can do with it", () => {
    const rows = levelRows(courses);
    expect(new Set(rows.map((r) => r.pose)).size).toBe(6);
    expect(new Set(rows.map((r) => r.can)).size).toBe(6);
    for (const r of rows) expect(r.can.length, r.title).toBeGreaterThan(20);
  });

  it("say how much there is to study: lessons and reviews without the test, hours with it", () => {
    const [a1] = levelRows([long("tieng-anh-a1", [lesson(25), lesson(25), lesson(15, { review: true }), lesson(25, { final: true })])]);
    expect(a1.size).toBe("3 bài · 1,5 giờ");
  });

  it("leave out one that cannot be studied yet", () => {
    const soon = courses.map((c): Course => (c.level === "C1" ? { ...c, status: "soon" } : c));
    expect(levelRows(soon).map((r) => r.level)).toEqual(["A1", "A2", "B1", "B2", null]);
  });
});

describe("how many hours of lessons a level has", () => {
  it("from the shortest to the longest, the pronunciation course not counted", () => {
    const short = long("tieng-anh-a1", [lesson(120)]);
    const longer = long("tieng-anh-a2", [lesson(150)]);
    expect(hoursOfLevels([longer, long("phat-am-ipa", [lesson(30)]), short])).toBe("2–2,5");
  });
  it("one number when all are as long", () => {
    expect(hoursOfLevels([long("tieng-anh-a1", [lesson(120)]), long("tieng-anh-a2", [lesson(120)])])).toBe("2");
  });
});

describe("what a lesson is made of", () => {
  const words = ["hello", "name", "student", "teacher", "country", "nice"].map((word) => ({ word, ipa: "", meaning: "", example: "", syllables: [], stress: 0 }));
  const parts = { talk: "Ở câu lạc bộ", hear: "Anna chuyển đến", read: "Ba người bạn", own: "Giới thiệu về bạn" };

  it("its five short sessions in their order, each with what is in it", () => {
    expect(partLines(lesson(25, { parts, steps: [{ type: "vocab", words }] }))).toEqual([
      { part: "words", name: "Từ mới", text: "hello, name, student, teacher…" },
      { part: "talk", name: "Hội thoại", text: "Ở câu lạc bộ" },
      { part: "hear", name: "Nghe người thật", text: "Anna chuyển đến" },
      { part: "read", name: "Bài đọc", text: "Ba người bạn" },
      { part: "own", name: "Nói và viết", text: "Giới thiệu về bạn" },
    ]);
  });
  it("nothing for a lesson that is not learned in parts", () => {
    expect(partLines(lesson(30, { steps: [{ type: "vocab", words }] }))).toEqual([]);
  });

  /* The home page and /bat-dau say that a lesson of A1 has five short parts, and what the quick practice of A2 to C1 has instead. */
  it("in parts: every lesson of A1, and none of another course", () => {
    const inParts = (c: Course) => lessonsOf(c).filter((l) => !l.review && !l.final).map((l) => l.parts !== undefined);
    expect(new Set(inParts(course("tieng-anh-a1")))).toEqual(new Set([true]));
    for (const c of courses.filter((c) => c.slug !== "tieng-anh-a1")) expect(inParts(c).filter(Boolean), c.slug).toEqual([]);
  });
});
