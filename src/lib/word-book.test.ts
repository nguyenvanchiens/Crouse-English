import { describe, expect, it } from "vitest";
import { getCourses } from "./content";
import { lessonsOf } from "./learn-path";
import type { PackWord } from "./practice";
import { emptyState, vocabKey, type ProgressState } from "./progress-core";
import { courseExercises, courseWords } from "./review-source";
import { neverAsked, ownWords, sharesMeaning, spelledIn, wordBook, type CourseWords } from "./word-book";

const w = (word: string, vi = word, more: Partial<PackWord> = {}): PackWord => ({ w: word, ipa: `/${word}/`, vi, ...more });
const A1: CourseWords = { lessons: { l1: [w("hello", "xin chào"), w("name", "tên")], l2: [w("book", "sách"), w("pen", "bút")] }, topics: { food: [w("rice", "cơm"), w("egg", "trứng")] } };

describe("the word book", () => {
  it("finds a word by the key of its card; the lesson being practised comes first, with its examples", () => {
    const book = wordBook([
      { course: "a1", lists: [[w("hello", "xin chào", { ex: "Hello, I'm Lan." })]] },
      { course: "a1", lists: [...Object.values(A1.lessons), ...Object.values(A1.topics)] },
    ]);
    expect(book.get("a1/hello")!.ex).toBe("Hello, I'm Lan.");
    expect(book.get("a1/rice")!.vi).toBe("cơm");
    expect(book.get("a2/hello")).toBeUndefined();
  });

  it("offers the words around one for wrong answers: its own lesson's first, never itself", () => {
    const book = wordBook([{ course: "a1", lists: [...Object.values(A1.lessons), ...Object.values(A1.topics)] }]);
    const near = book.near("a1/book").map((x) => x.w);
    expect(near[0]).toBe("pen");
    expect(near).not.toContain("book");
    expect(near.length).toBe(5);
  });

  it("borrows from the rest of the book when a list is too short, as the learner's own words may be", () => {
    const book = wordBook([{ course: "a1", lists: Object.values(A1.lessons) }, { course: "tu-cua-toi", lists: [[w("gadget", "đồ công nghệ")]] }]);
    expect(book.near("tu-cua-toi/gadget").length).toBeGreaterThanOrEqual(3);
  });

  it("knows when two words mean the same, whatever stands in brackets", () => {
    expect(sharesMeaning(w("big", "to, lớn"), w("large", "Lớn; rộng"))).toBe(true);
    expect(sharesMeaning(w("trousers", "quần (số nhiều)"), w("glasses", "kính (số nhiều)"))).toBe(false);
    expect(sharesMeaning(w("dog", "con chó"), w("cat", "con mèo"))).toBe(false);
  });
});

describe("words met but never asked", () => {
  const done = (day: string) => ({ done: true, score: 90, completedAt: `${day}T00:00:00.000Z` });
  const own = (word: string) => ({ word, meaning: "đồ công nghệ", example: "", ipa: "", addedAt: "2026-12-01T00:00:00.000Z" });
  const state: ProgressState = {
    ...emptyState(),
    lessons: { "a1/l1": done("2026-12-01"), "a1/l2": done("2026-12-02") },
    topics: ["a1/food"],
    custom: [own("Gadget")],
    srs: { "a1/hello": { box: 1, due: "2027-01-01" } },
  };
  const read = (s: ProgressState, words = A1) => neverAsked(s, { a1: spelledIn(words) });

  it("are those taught in lessons done in full, the latest lesson's first, and those the learner added, own and topics by turns", () => {
    expect(read(state)).toEqual({ taught: ["a1/book", "a1/pen", "a1/name"], added: ["tu-cua-toi/gadget", "a1/rice", "a1/egg"] });
    const turns = read({ ...state, custom: [own("Gadget"), own("Widget")] }).added;
    expect(turns).toEqual(["tu-cua-toi/gadget", "a1/rice", "tu-cua-toi/widget", "a1/egg"]);
  });
  it("leave out a lesson only opened, and a word already asked under another course", () => {
    expect(read({ ...state, lessons: {}, topics: [], custom: [] })).toEqual({ taught: [], added: [] });
    expect(read({ ...state, srs: { ...state.srs, "a2/name": { box: 0, due: "2026-12-01" } } }).taught).not.toContain("a1/name");
  });
  it("count a word once: as taught when a lesson and a topic both have it", () => {
    const both = { ...A1, topics: { food: [w("Pen", "bút"), w("rice", "cơm")] } };
    const { taught, added } = read({ ...state, custom: [own("pen")] }, both);
    expect(taught).toContain("a1/pen");
    expect(added).toEqual(["a1/rice"]);
  });
  it("the learner's own words keep their example", () => {
    expect(ownWords([{ word: "Gadget", meaning: "đồ", example: "A new gadget.", ipa: "/ˈɡædʒ.ɪt/", addedAt: "" }])).toEqual([{ w: "Gadget", ipa: "/ˈɡædʒ.ɪt/", vi: "đồ", ex: "A new gadget." }]);
  });
});

describe("the data the review loads", async () => {
  const courses = (await getCourses()).filter((c) => c.status === "open");

  it("has every word a card can be about: each lesson's and each topic's, under the same key", () => {
    for (const c of courses) {
      const words = courseWords(c);
      const book = wordBook([{ course: c.slug, lists: [...Object.values(words.lessons), ...Object.values(words.topics)] }]);
      for (const l of lessonsOf(c)) for (const s of l.steps) if (s.type === "vocab") for (const x of s.words) expect(book.get(vocabKey(c.slug, x.word))?.vi, `${c.slug} ${x.word}`).toBeTruthy();
      for (const t of c.wordBank ?? []) for (const x of t.words) expect(book.get(vocabKey(c.slug, x.word))?.vi, `${c.slug} ${x.word}`).toBeTruthy();
    }
  });

  it("stays small: a phone loads one course's words in a moment", () => {
    for (const c of courses) expect(JSON.stringify(courseWords(c)).length, c.slug).toBeLessThan(45_000);
  });

  it("has every exercise of the lessons once, with its lesson's title and what it means, and none of a final test", () => {
    for (const c of courses) {
      const ex = courseExercises(c);
      const ids = Object.values(ex).flatMap((l) => l.items.map((x) => x.id));
      expect(new Set(ids).size, c.slug).toBe(ids.length);
      const own = lessonsOf(c).filter((l) => !l.review && !l.final).flatMap((l) => l.steps.flatMap((s) => (s.type === "exercise" ? s.items.map((x) => x.id) : [])));
      expect(new Set(ids), c.slug).toEqual(new Set(own));
      expect(Object.values(ex).every((l) => l.title.length > 0)).toBe(true);
    }
    const a1 = courseExercises(courses.find((c) => c.slug === "tieng-anh-a1")!);
    expect(a1["chao-hoi-va-gioi-thieu"].items.some((x) => x.meaning?.vi)).toBe(true);
  });

  it("marks the pronunciation course's words for a British voice", () => {
    const ipa = courses.find((c) => c.goal === "phat-am")!;
    expect(Object.values(courseWords(ipa).lessons).flat().every((x) => x.gb)).toBe(true);
    const a1 = courses.find((c) => c.slug === "tieng-anh-a1")!;
    expect(Object.values(courseWords(a1).lessons).flat().some((x) => x.gb)).toBe(false);
  });
});
