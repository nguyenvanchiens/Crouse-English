import { describe, expect, it } from "vitest";
import { LESSON_PARTS } from "@/content/parts";
import { getCourses } from "./content";
import { lessonsOf } from "./learn-path";
import type { PackWord } from "./practice";
import { emptyState, vocabKey, type ProgressState } from "./progress-core";
import { courseExercises, courseWords } from "./review-source";
import { neverAsked, ownWords, partsOf, sharesMeaning, spelledIn, wordBook, type CourseWords } from "./word-book";

const w = (word: string, vi = word, more: Partial<PackWord> = {}): PackWord => ({ w: word, ipa: `/${word}/`, vi, ...more });
const A1: CourseWords = { lessons: { l1: [w("hello", "xin chào"), w("name", "tên")], l2: [w("book", "sách"), w("pen", "bút")] }, topics: { food: [w("rice", "cơm"), w("egg", "trứng")] }, extras: {} };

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
  describe("of a lesson learned part by part", () => {
    const parts: CourseWords = { ...A1, extras: { l1: ["Rice"], l2: ["egg"] } };
    const practised = { n: 4, best: 80, at: "2026-12-05T00:00:00.000Z", covered: true };
    const four = ["words", "talk", "hear", "read"];
    // the slugs are those of real courses: which parts a lesson has goes by its course
    const c = "tieng-anh-a1";
    const met = { [`${c}/hello`]: { box: 1, due: "2027-01-01" } };
    const at = (s: Partial<ProgressState>, level: string | null = c) => neverAsked({ ...emptyState(), srs: met, ...s }, { [c]: spelledIn(parts) }, level);

    it("wait after the learner's own, once nothing leads back into the lesson: its own first, then those of its texts", () => {
      const s = { practiced: { [`${c}/l1`]: practised }, parts: { [`${c}/l1`]: four }, custom: [own("Gadget")] };
      expect(at(s)).toEqual({ taught: [], added: ["tu-cua-toi/gadget", `${c}/name`, `${c}/rice`] });
      // put aside, or left
      expect(at({ ...s, parts: { [`${c}/l1`]: ["words", "talk", "skip"] }, custom: [] }).added).toEqual([`${c}/name`, `${c}/rice`]);
      // a lesson of the days before there were parts
      expect(at({ practiced: { [`${c}/l1`]: practised }, before: [`${c}/l1`] }).added).toEqual([`${c}/name`, `${c}/rice`]);
    });

    it("do not while a part that teaches them is still to come, nor before the lesson is behind the learner", () => {
      expect(at({ practiced: { [`${c}/l1`]: practised }, parts: { [`${c}/l1`]: four.slice(0, 3) } }).added).toEqual([]);
      expect(at({ practiced: { [`${c}/l1`]: { ...practised, covered: false } }, parts: { [`${c}/l1`]: four } }).added).toEqual([]);
    });

    it("go by the parts its own course has: a lesson of A2 has its exercises where one of A1 has real people", () => {
      const a2 = "tieng-anh-a2";
      const after = (marks: string[]) => neverAsked({ ...emptyState(), practiced: { [`${a2}/l1`]: practised }, parts: { [`${a2}/l1`]: marks } }, { [a2]: spelledIn(parts) }, a2).added;
      expect(after(["words", "talk", "drill", "read"])).toEqual([`${a2}/hello`, `${a2}/name`, `${a2}/rice`]);
      expect(after(["words", "talk", "read"])).toEqual([]);
    });

    it("are those of a lesson done in full too, whose own words are asked as those of any full lesson", () => {
      expect(at({ lessons: { [`${c}/l1`]: done("2026-12-01") } })).toEqual({ taught: [`${c}/name`], added: [`${c}/rice`] });
    });

    it("do not run after who is on another level", () => {
      const s = { practiced: { [`${c}/l1`]: practised }, before: [`${c}/l1`] };
      expect(at(s, "tieng-anh-a2").added).toEqual([]);
      expect(at(s, null).added).toEqual([]);
    });

    it("keep their card alive though their topic was never added", () => {
      const s = { ...emptyState(), srs: { "a1/rice": { box: 1, due: "2026-12-01" } } };
      expect(wordBook(partsOf(s, { a1: parts })).get("a1/rice")?.vi).toBe("cơm");
      expect(wordBook(partsOf(s, { a1: A1 })).get("a1/rice")).toBeUndefined();
    });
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
    for (const c of courses) expect(JSON.stringify(courseWords(c)).length, c.slug).toBeLessThan(48_000);
  });

  it("has every exercise of the lessons once, what is said to the learner in its short sessions too, with its lesson's title and what it means, and none of a final test", () => {
    for (const c of courses) {
      const ex = courseExercises(c);
      const ids = Object.values(ex).flatMap((l) => l.items.map((x) => x.id));
      expect(new Set(ids).size, c.slug).toBe(ids.length);
      const own = lessonsOf(c).filter((l) => !l.review && !l.final).flatMap((l) => l.steps.flatMap((s) => (s.type === "exercise" ? s.items.map((x) => x.id) : [])));
      const said = Object.values(LESSON_PARTS[c.slug] ?? {}).flatMap((p) => [...p.talk.replies, ...(p.hear ? [p.hear.message] : [])].map((x) => x.id));
      expect(new Set(ids), c.slug).toEqual(new Set([...own, ...said]));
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
