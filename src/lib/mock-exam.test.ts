import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { MOCK_SKILLS, MOCK_WORDS } from "@/content/mock-exam";
import { flattenLessons } from "./course-utils";
import { markKey, mockResult, mostOf } from "./mock-exam";

const A1 = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
const every = (n: (of: number) => number) => Object.fromEntries(MOCK_SKILLS.flatMap((s) => s.marks.map((m) => [markKey(s, m), n(m.of)])));

describe("the points of the A1 mock exam", () => {
  it("are those of its booklet, a hundred in all", () => {
    expect(Object.fromEntries(MOCK_SKILLS.map((s) => [s.id, mostOf(s)]))).toEqual({ words: 15, listening: 17, replies: 14, reading: 24, writing: 10, speaking: 20 });
    expect(mockResult(every((of) => of))).toEqual({ total: 100, left: 0, passed: true, weak: [] });
  });

  it("nothing is passed or weak before it is marked", () => {
    const none = mockResult({});
    expect(none).toMatchObject({ total: 0, passed: false, weak: [] });
    expect(none.left).toBe(MOCK_SKILLS.flatMap((s) => s.marks).length);
  });

  it("sixty points pass, less do not", () => {
    // all but speaking and writing, and ten points of the reading
    const some = { ...every((of) => of), "speaking/a": 0, "speaking/b": 0, "speaking/c": 0, "writing/36-40": 0, "writing/email": 0, "writing/greeting": 0 };
    expect(mockResult({ ...some, "reading/27-29": 0, "words/1-10": 9.99 / 1.5 }).total).toBeCloseTo(55.99);
    expect(mockResult({ ...some, "reading/27-29": 0, "words/1-10": 10 })).toMatchObject({ total: 61, passed: true });
    expect(mockResult({ ...some, "reading/27-29": 0, "words/1-10": 9 })).toMatchObject({ total: 59.5, passed: false });
  });

  it("what is weak comes with the most points to win first", () => {
    const marked = { ...every((of) => of), "writing/email": 0, "speaking/a": 0, "speaking/b": 0 };
    expect(mockResult(marked).weak.map((s) => s.id)).toEqual(["speaking", "writing"]);
  });
});

describe("what the page of the mock exam says of the course", () => {
  it("leads to parts of lessons there are", () => {
    const lessons = flattenLessons(A1).map((x) => x.lesson);
    for (const { id, lessons: again } of MOCK_SKILLS) {
      expect(again.length, id).toBeGreaterThan(0);
      for (const [slug] of again) expect(lessons.find((l) => l.slug === slug)?.parts, slug).toBeDefined();
    }
  });

  it("explains only words the course does not teach", () => {
    const taught = new Set([
      ...flattenLessons(A1).flatMap(({ lesson }) => lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word.toLowerCase()) : []))),
      ...(A1.wordBank ?? []).flatMap((t) => t.words.map((w) => w.word.toLowerCase())),
    ]);
    expect(MOCK_WORDS).toHaveLength(11);
    expect(MOCK_WORDS.filter(([en]) => taught.has(en))).toEqual([]);
  });
});
