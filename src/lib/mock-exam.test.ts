import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { MOCK_EXAMS } from "@/content/mock-exams";
import type { MockExam } from "@/content/mock-exams/types";
import type { Level } from "@/content/types";
import { flattenLessons, suggestCourseSlug } from "./course-utils";
import { byYourself, markKey, mockHref, mockResult, mostOf, passText, shortText } from "./mock-exam";
import { partsOf } from "./part-marks";

const LEVELS: Level[] = ["A1", "A2", "B1", "B2", "C1"];
const exams = LEVELS.map((l) => MOCK_EXAMS[l]);
const courseOf = (level: Level) => COURSES.find((c) => c.slug === suggestCourseSlug(level))!;
const every = (exam: MockExam, n: (of: number) => number) => Object.fromEntries(exam.skills.flatMap((s) => s.marks.map((m) => [markKey(s, m), n(m.of)])));
const { A1 } = MOCK_EXAMS;

describe("the points of the mock exams", () => {
  /** by the booklets: the most of each skill, and what passes */
  const BOOKLETS: Record<Level, { most: Record<string, number>; pass: number[] }> = {
    A1: { most: { words: 15, listening: 17, replies: 14, reading: 24, writing: 10, speaking: 20 }, pass: [60] },
    A2: { most: { words: 13, listening: 24, reading: 24, writing: 12, speaking: 27 }, pass: [60] },
    B1: { most: { reading: 75, words: 30, listening: 75, writing: 45, speaking: 75 }, pass: [135, 45] },
    B2: { most: { reading: 75, words: 30, listening: 75, writing: 45, speaking: 75 }, pass: [135, 45] },
    C1: { most: { reading: 48, words: 22, listening: 48, writing: 48, speaking: 48 }, pass: [99, 29] },
  };

  it("go up as the booklets have it, where that is not in even steps", () => {
    const uneven = exams.flatMap((e) => e.skills.flatMap((k) => k.marks.filter((m) => m.worth).map((m) => ({ at: `${e.level} ${markKey(k, m)}`, m }))));
    expect(uneven.length).toBeGreaterThan(8);
    for (const { at, m } of uneven) {
      expect(m.worth, at).toHaveLength(m.levels!.length);
      expect(m.worth!.at(-1), at).toBe(m.of * m.each);
      expect([...m.worth!].sort((x, y) => x - y), at).toEqual(m.worth);
    }
    // telc's C in all three criteria of the B1 letter
    const { skills } = MOCK_EXAMS.B1;
    const writing = skills.find((k) => k.id === "writing")!;
    const all = mockResult(MOCK_EXAMS.B1, Object.fromEntries(writing.marks.map((m) => [markKey(writing, m), 1])));
    expect(all.total).toBe(9);
  });

  it("are those of the booklets", () => {
    for (const exam of exams) {
      expect(Object.fromEntries(exam.skills.map((s) => [s.id, mostOf(s)])), exam.level).toEqual(BOOKLETS[exam.level].most);
      expect(exam.pass.map((p) => p.need), exam.level).toEqual(BOOKLETS[exam.level].pass);
      expect(exam.pass.flatMap((p) => p.skills).sort(), exam.level).toEqual(exam.skills.map((s) => s.id).sort());
      const most = Object.values(BOOKLETS[exam.level].most).reduce((a, b) => a + b, 0);
      expect(mockResult(exam, every(exam, (of) => of)), exam.level).toEqual({ total: most, most, left: 0, passed: true, short: [], weak: [] });
    }
  });

  it("nothing is passed or weak before it is marked", () => {
    for (const exam of exams) {
      const none = mockResult(exam, {});
      expect(none).toMatchObject({ total: 0, passed: false, weak: [] });
      expect(none.left).toBe(exam.skills.flatMap((s) => s.marks).length);
    }
  });

  it("sixty points of A1 pass, less do not", () => {
    // all but speaking and writing, and ten points of the reading
    const some = { ...every(A1, (of) => of), "speaking/a": 0, "speaking/b": 0, "speaking/c": 0, "writing/36-40": 0, "writing/email": 0, "writing/greeting": 0 };
    expect(mockResult(A1, { ...some, "reading/27-29": 0, "words/1-10": 9.99 / 1.5 }).total).toBeCloseTo(55.99);
    expect(mockResult(A1, { ...some, "reading/27-29": 0, "words/1-10": 10 })).toMatchObject({ total: 61, passed: true });
    expect(mockResult(A1, { ...some, "reading/27-29": 0, "words/1-10": 9 })).toMatchObject({ total: 59.5, passed: false, short: [{ missing: 0.5 }] });
  });

  it("two parts passed each on its own: the best of one does not make up for the other", () => {
    const exam: MockExam = { ...A1, pass: [{ skills: ["words", "listening", "replies", "reading", "writing"], need: 48, name: "phần viết" }, { skills: ["speaking"], need: 12, name: "phần nói" }] };
    const silent = { ...every(exam, (of) => of), "speaking/a": 1, "speaking/b": 0, "speaking/c": 0 };
    expect(mockResult(exam, silent)).toMatchObject({ total: 83, passed: false, short: [{ name: "phần nói", missing: 9 }] });
    expect(mockResult(exam, { ...silent, "speaking/a": 2, "speaking/b": 2 })).toMatchObject({ passed: true, short: [] });
    expect(passText(exam)).toBe("Đạt khi phần viết từ 48/80 điểm và phần nói từ 12/20 điểm.");
    expect(shortText(mockResult(exam, silent))).toBe("Còn thiếu 9 điểm ở phần nói để đạt.");
    expect(shortText(mockResult(exam, {}))).toBe("Còn thiếu 48 điểm ở phần viết và 12 điểm ở phần nói để đạt.");
  });

  it("one rule for the whole is said without a name", () => {
    expect(passText(A1)).toBe("Từ 60/100 điểm là đạt.");
    expect(shortText(mockResult(A1, { "words/1-10": 7 }))).toBe("Còn thiếu 49,5 điểm để đạt.");
  });

  it("tells how many points are the learner's own judgement", () => {
    expect(byYourself(A1)).toBe(20);
    for (const exam of exams) {
      const open = exam.skills.filter((s) => s.id === "writing" || s.id === "speaking");
      expect(byYourself(exam), exam.level).toBeGreaterThan(0);
      expect(byYourself(exam), exam.level).toBeLessThanOrEqual(open.reduce((n, s) => n + mostOf(s), 0));
    }
  });

  it("what is weak comes with the most points to win first", () => {
    const marked = { ...every(A1, (of) => of), "writing/email": 0, "speaking/a": 0, "speaking/b": 0 };
    expect(mockResult(A1, marked).weak.map((s) => s.id)).toEqual(["speaking", "writing"]);
  });
});

describe("what the page of a mock exam says of the course", () => {
  it("leads to parts of lessons there are", () => {
    for (const exam of exams) {
      const lessons = flattenLessons(courseOf(exam.level)).map((x) => x.lesson);
      for (const { id, lessons: again } of exam.skills) {
        expect(again.length, `${exam.level} ${id}`).toBeGreaterThan(0);
        for (const [slug, part] of again) expect(partsOf(lessons.find((l) => l.slug === slug)!), `${exam.level} ${slug}`).toContain(part);
      }
    }
  });

  it("explains only words no level up to there teaches, or that mean something else in an exam, each once", () => {
    const ELSE = ["point", "aspect", "justify", "gap"];
    for (const exam of exams) {
      const taught = new Set(
        LEVELS.slice(0, LEVELS.indexOf(exam.level) + 1).map(courseOf).flatMap((c) => [
          ...flattenLessons(c).flatMap(({ lesson }) => lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word.toLowerCase()) : []))),
          ...(c.wordBank ?? []).flatMap((t) => t.words.map((w) => w.word.toLowerCase())),
        ]),
      );
      expect(exam.words.filter(([en]) => taught.has(en) && !ELSE.includes(en)), exam.level).toEqual([]);
      expect(new Set(exam.words.map(([en]) => en)).size, exam.level).toBe(exam.words.length);
    }
  });

  it("is there for each level, and not for the pronunciation course", () => {
    expect(mockHref(courseOf("A1"))).toBe("/thi-thu-a1");
    expect(mockHref(COURSES.find((c) => c.goal === "phat-am")!)).toBeNull();
    for (const level of LEVELS) {
      expect(MOCK_EXAMS[level].level).toBe(level);
      expect(existsSync(`src/app/(site)${mockHref(courseOf(level))}/page.tsx`), level).toBe(true);
    }
  });
});
