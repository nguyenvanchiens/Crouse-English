import { describe, expect, it } from "vitest";
import type { Course, Lesson, LessonPart, VocabWord } from "@/content/types";
import { getCourse, summarizeCourse } from "./content";
import { levelGaps } from "./level-gaps";
import { applyCompleteLesson, applyFinishSession, emptyState, type ProgressState } from "./progress-core";

const named = { talk: "Hội thoại", hear: "Người thật", read: "Bài đọc", own: "Lời của bạn" };
const teaches = (...words: string[]): Lesson["steps"] => [
  { type: "vocab", words: words.map((word): VocabWord => ({ word, ipa: "", meaning: "", example: "", syllables: [word], stress: 0 })) },
];
const lesson = (slug: string, words: string[], more: Partial<Lesson> = {}): Lesson => ({ slug, title: slug.toUpperCase(), minutes: 25, steps: teaches(...words), parts: named, ...more });
const review = (n: number): Lesson => ({ slug: `on-tap-chuong-${n}`, title: `Ôn tập ${n}`, minutes: 15, review: true, steps: [] });
const C: Course = {
  slug: "c",
  title: "Khóa C",
  level: "A1",
  goal: "lo-trinh",
  summary: "",
  outcomes: [],
  audience: [],
  teacher: { name: "", bio: "", initials: "" },
  faqs: [],
  status: "open",
  modules: [
    { id: "m1", title: "Một", lessons: [lesson("a", ["one", "two"]), lesson("b", ["three", "four", "five"]), review(1)] },
    { id: "m2", title: "Hai", lessons: [lesson("d", ["six"]), lesson("moi", ["seven", "eight"], { late: true }), review(2)] },
    { id: "m-final", title: "Cuối", lessons: [{ slug: "kiem-tra-cuoi-khoa", title: "Kiểm tra", minutes: 25, final: true, steps: [] }] },
  ],
};
const WORDS: Record<string, string[]> = { a: ["one", "two"], b: ["three", "four", "five"], d: ["six"], moi: ["seven", "eight"] };

const now = new Date("2026-12-24T08:00:00");
/** A session of a part of a lesson, with the marks it left. */
const did = (s: ProgressState, slug: string, part: LessonPart, marks: string[] = [], words: string[] = []) =>
  applyFinishSession(s, { course: "c", lesson: slug, part, marks, accuracy: 90, correct: 9, bestCombo: 3, words: words.map((w) => ({ key: `c/${w}`, ok: true })), xp: 10 }, now);
/** Its five parts as they are meant to be done: the words asked, everything heard to its end, said and written. */
const every = (s: ProgressState, slug: string) =>
  did(did(did(did(did(s, slug, "words", [], WORDS[slug]), slug, "talk", ["heard:talk"]), slug, "hear", ["heard:hear"]), slug, "read"), slug, "own", ["said", "wrote"]);
const full = (s: ProgressState, slug: string) => applyCompleteLesson(s, "c", slug, 90, now);
const rows = (s: ProgressState) => Object.fromEntries(levelGaps(s, C).map((g) => [g.part, [g.done, g.of, g.href]]));

describe("what a course learned part by part still lacks", () => {
  it("everything, from its first lesson, for who passed the test and did none of its lessons", () => {
    const s = applyCompleteLesson(emptyState(), "c", "kiem-tra-cuoi-khoa", 90, now, "final");
    expect(levelGaps(s, C)).toEqual([
      { part: "words", name: "Từ mới", done: 0, of: 8, text: "Đã gặp 0/8 từ", href: "/luyen/c/a?phan=words" },
      { part: "talk", name: "Hội thoại", done: 0, of: 4, text: "Đã nghe 0/4 bài", href: "/luyen/c/a?phan=talk" },
      { part: "hear", name: "Nghe người thật", done: 0, of: 4, text: "Đã nghe 0/4 bài", href: "/luyen/c/a?phan=hear" },
      { part: "read", name: "Bài đọc", done: 0, of: 4, text: "Đã đọc 0/4 bài", href: "/luyen/c/a?phan=read" },
      { part: "own", name: "Nói và viết", done: 0, of: 4, text: "Đã nói và viết 0/4 bài", href: "/luyen/c/a?phan=own" },
    ]);
  });

  it("leads each row to the first lesson that lacks it, also past ones that have it", () => {
    const s = did(did(did(emptyState(), "a", "read"), "b", "read"), "moi", "read");
    expect(rows(s).read).toEqual([3, 4, "/luyen/c/d?phan=read"]);
    expect(rows(s).talk).toEqual([0, 4, "/luyen/c/a?phan=talk"]);
  });

  it("a conversation and real people only read, not heard, are still to be heard", () => {
    let s = did(did(emptyState(), "a", "talk", ["heard:talk"]), "b", "talk");
    expect(rows(s).talk).toEqual([1, 4, "/luyen/c/b?phan=talk"]);
    s = did(did(s, "a", "hear"), "b", "hear", ["heard:hear"]);
    expect(rows(s).hear).toEqual([1, 4, "/luyen/c/a?phan=hear"]);
  });

  it("own words count once they were said and written, both", () => {
    let s = did(did(did(emptyState(), "a", "own", ["said", "wrote"]), "b", "own", ["wrote"]), "d", "own", ["said"]);
    expect(rows(s).own).toEqual([1, 4, "/luyen/c/b?phan=own"]);
    s = did(s, "b", "own", ["said"]);
    expect(rows(s).own).toEqual([2, 4, "/luyen/c/d?phan=own"]);
  });

  it("counts words by those met, not by lessons gone through", () => {
    const s = did(did(emptyState(), "a", "words", [], ["one", "two"]), "b", "words", [], ["four"]);
    expect(rows(s).words).toEqual([3, 8, "/luyen/c/b?phan=words"]);
  });

  it("a lesson done in full has all but the real people, which it did not always have", () => {
    expect(rows(full(emptyState(), "a"))).toEqual({
      words: [2, 8, "/luyen/c/b?phan=words"],
      talk: [1, 4, "/luyen/c/b?phan=talk"],
      hear: [0, 4, "/luyen/c/a?phan=hear"],
      read: [1, 4, "/luyen/c/b?phan=read"],
      own: [1, 4, "/luyen/c/b?phan=own"],
    });
    const all = ["a", "b", "d", "moi"].reduce(full, emptyState());
    expect(rows(all)).toEqual({ hear: [0, 4, "/luyen/c/a?phan=hear"] });
  });

  it("nothing once all of it was done, and no row for what is", () => {
    const three = ["a", "b", "d"].reduce(every, emptyState());
    expect(rows(did(did(three, "moi", "talk", ["heard:talk"]), "moi", "read"))).toEqual({
      words: [6, 8, "/luyen/c/moi?phan=words"],
      hear: [3, 4, "/luyen/c/moi?phan=hear"],
      own: [3, 4, "/luyen/c/moi?phan=own"],
    });
    expect(levelGaps(every(three, "moi"), C)).toEqual([]);
  });

  it("goes by the parts its lessons have: their exercises, where another course has real people", () => {
    const parts = { talk: "Hội thoại", drill: "Quá khứ đơn", read: "Bài đọc", own: "Lời của bạn" };
    const drilled: Course = { ...C, modules: C.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => (l.parts ? { ...l, parts } : l)) })) };
    expect(levelGaps(did(emptyState(), "a", "drill"), drilled).map((g) => [g.name, g.text])).toEqual([
      ["Từ mới", "Đã gặp 0/8 từ"],
      ["Hội thoại", "Đã nghe 0/4 bài"],
      ["Luyện câu", "Đã luyện câu 1/4 bài"],
      ["Bài đọc", "Đã đọc 0/4 bài"],
      ["Nói và viết", "Đã nói và viết 0/4 bài"],
    ]);
    // the full lesson goes through its exercises
    expect(levelGaps(full(emptyState(), "a"), drilled).find((g) => g.part === "drill")).toMatchObject({ done: 1, of: 4, href: "/luyen/c/b?phan=drill" });
  });

  it("nothing for a course whose lessons have no parts", () => {
    const plain: Course = { ...C, modules: C.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => ({ ...l, parts: undefined })) })) };
    expect(levelGaps(emptyState(), plain)).toEqual([]);
  });

  it("says the same of a course trimmed for a page as of the whole one", async () => {
    const a1 = (await getCourse("tieng-anh-a1"))!;
    const [first, second] = a1.modules[0].lessons;
    const s = applyCompleteLesson(applyFinishSession(emptyState(), { course: a1.slug, lesson: second.slug, part: "read", marks: [], accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, now), a1.slug, first.slug, 90, now);
    const whole = levelGaps(s, a1);
    expect(whole.map((g) => g.part)).toEqual(["words", "talk", "hear", "read", "own"]);
    expect(whole[3].done).toBe(2);
    expect(levelGaps(s, summarizeCourse(a1))).toEqual(whole);
  });
});
