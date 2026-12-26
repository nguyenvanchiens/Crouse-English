import { describe, expect, it } from "vitest";
import { inOrder } from "@/content/wordbanks/order";
import { banksOf, topicsIn } from "./bank";
import { getCourses, outlineCourse, summarizeCourse } from "./content";

const courses = (await getCourses()).filter((c) => c.wordBank?.length);

describe("the order a level's topics are learned in", () => {
  it("names every topic of every level, each once", () => {
    for (const c of courses) {
      const ids = inOrder(c).map((t) => t.id);
      expect([...ids].sort(), c.slug).toEqual(c.wordBank!.map((t) => t.id).sort());
      // one it does not name would go last, whatever it is
      expect(inOrder({ ...c, wordBank: [{ id: "moi", title: "Mới", words: [] }, ...c.wordBank!] }).at(-1)!.id).toBe("moi");
      expect(inOrder({ ...c, wordBank: [...c.wordBank!, { id: "moi", title: "Mới", words: [] }] }).map((t) => t.id), c.slug).toEqual([...ids, "moi"]);
    }
  });
  it("begins A1 with what a beginner says of themselves", () => {
    expect(inOrder(courses.find((c) => c.level === "A1")!)[0].id).toBe("thong-tin-ca-nhan");
  });
});

describe("a course's topics on a page", () => {
  it("are its whole bank in the order it is learned, spelled only", () => {
    for (const c of courses) {
      const small = summarizeCourse(c);
      expect(small.wordBank).toBeUndefined();
      expect(topicsIn(small), c.slug).toEqual(inOrder(c).map((t) => ({ id: t.id, title: t.title, words: t.words.map((w) => w.word) })));
      // read many times on a page: made once
      expect(topicsIn(small)).toBe(topicsIn(small));
    }
  });
  it("are read from a whole course too, and are none in an outline", () => {
    expect(topicsIn(courses[0]).map((t) => [t.id, t.words.length])).toEqual(courses[0].wordBank!.map((t) => [t.id, t.words.length]));
    expect(topicsIn(outlineCourse(courses[0]))).toEqual([]);
    expect(topicsIn(outlineCourse(summarizeCourse(courses[0])))).toEqual([]);
  });
  it("by course", () => {
    const small = courses.map(summarizeCourse);
    expect(Object.keys(banksOf(small))).toEqual(small.map((c) => c.slug));
    expect(banksOf(small)[small[1].slug]).toBe(topicsIn(small[1]));
  });
});
