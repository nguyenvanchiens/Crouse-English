import { describe, expect, it } from "vitest";
import { PLACEMENT_QUESTIONS } from "@/content/placement";
import type { Course, Lesson } from "@/content/types";
import { getCourses } from "./content";
import { lessonsOf } from "./learn-path";
import { partsOf } from "./part-marks";
import { hoursOfLevels, levelRows, partLines } from "./pitch";
import { DONT_KNOW, PLACEMENT_LEVELS, placementSettled, scorePlacement } from "./placement";
import { seeded } from "./practice";
import { drawPlacement, resolveDrawn } from "./test-draw";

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
  it("the parts it has, where its own drill stands in the place of the real people", () => {
    const drilled = { talk: "Sau kỳ nghỉ Tết", drill: "Câu hỏi ở quá khứ", read: "Bốn ngày ở Hà Giang", own: "Kỳ nghỉ của bạn" };
    expect(partLines(lesson(25, { parts: drilled, steps: [{ type: "vocab", words }] })).map((x) => [x.part, x.text])).toEqual([
      ["words", "hello, name, student, teacher…"],
      ["talk", drilled.talk],
      ["drill", drilled.drill],
      ["read", drilled.read],
      ["own", drilled.own],
    ]);
  });
  it("nothing for a lesson that is not learned in parts", () => {
    expect(partLines(lesson(30, { steps: [{ type: "vocab", words }] }))).toEqual([]);
  });

  /* The home page and /bat-dau say that a lesson of A1, A2 and B1 has five short parts, which these are, and what the quick practice of B2 and C1 has instead. */
  it("in five parts: every lesson of A1, A2 and B1, and none of another course", () => {
    const named = (c: Course) => [...new Set(lessonsOf(c).filter((l) => !l.review && !l.final).map((l) => partsOf(l).join(" ")))];
    for (const c of courses) {
      const parts = { "tieng-anh-a1": "words talk hear read own", "tieng-anh-a2": "words talk drill read own", "tieng-anh-b1": "words talk drill read own" }[c.slug] ?? "";
      if (c.status === "open") expect(named(c), c.slug).toEqual([parts]);
    }
  });
});

/* "người mới thường chỉ khoảng 8 câu": what the level test and the home page tell a beginner */
describe("how long the level test takes a beginner", () => {
  /** How many questions are asked of who knows this share of A1, a third of it of A2, and guesses the rest or says so; and where they are placed. */
  const taken = (seed: number, knows: number, guesses: boolean) => {
    const rng = seeded(seed);
    const questions = resolveDrawn(PLACEMENT_QUESTIONS, drawPlacement(PLACEMENT_QUESTIONS, PLACEMENT_LEVELS, [], rng))!;
    const share: Partial<Record<string, number>> = { A1: knows, A2: knows / 3 };
    const answers: Record<string, number> = {};
    for (const q of questions) {
      if (placementSettled(questions, answers)) break;
      answers[q.id] = rng() < (share[q.level] ?? 0) ? q.answer : guesses ? Math.floor(rng() * q.options.length) : DONT_KNOW;
    }
    return { asked: Object.keys(answers).length, start: scorePlacement(questions, answers).startLevel };
  };

  it("five questions when nothing is known, and at most eight for three beginners in four", () => {
    expect(taken(1, 0, false)).toEqual({ asked: 5, start: "A1" });
    const beginners = Array.from({ length: 300 }, (_, i) => taken(i, (i % 12) / 20, i % 2 === 0)).filter((x) => x.start === "A1");
    expect(beginners.length).toBeGreaterThan(150);
    expect(beginners.filter((x) => x.asked <= 8).length / beginners.length).toBeGreaterThan(0.75);
  });
});
