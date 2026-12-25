import { describe, expect, it } from "vitest";
import { getCourses } from "./content";
import { foldText } from "./grammar";
import { bankLevels, wordFinder } from "./word-search";

const courses = (await getCourses()).filter((c) => c.wordBank?.length);
const A1 = courses.find((c) => c.slug === "tieng-anh-a1")!.wordBank!;
const find = wordFinder(A1);
const words = (query: string) => find(query).flatMap((t) => t.words.map((w) => w.word));

describe("looking for a word in a level's topics", () => {
  it("finds it by its English, begun or whole, in capitals too", () => {
    expect(words("birthday")).toEqual(["birthday"]);
    expect(words("birth")).toContain("birthday");
    expect(words("Birthday ")).toEqual(["birthday"]);
  });

  it("finds it by its Vietnamese, with its marks or without", () => {
    expect(words("sinh nhật")).toContain("birthday");
    expect(words("sinh nhat")).toContain("birthday");
    expect(words("cảm ơn")).toContain("thanks");
  });

  it("takes the marks at their word: who types bán means selling, not dirty (bẩn)", () => {
    expect(words("ban")).toEqual(expect.arrayContaining(["sell", "dirty"]));
    expect(words("bán")).toContain("sell");
    expect(words("bán")).not.toContain("dirty");
  });

  it("still finds a word whose marks were typed wrong", () => {
    expect(words("sính nhật")).toContain("birthday");
  });

  it("does not find a short Vietnamese word inside a longer one", () => {
    expect(words("bố")).toContain("dad");
    expect(words("bố")).not.toContain("four");
    expect(words("bo")).toContain("dad");
    expect(words("bo")).not.toContain("four");
    expect(words("bon")).toContain("four");
  });

  it("says in which topic, the word itself before those that only begin with it", () => {
    const found = find("man");
    expect(found[0]).toMatchObject({ id: "thong-tin-ca-nhan", title: "Thông tin cá nhân & chào hỏi" });
    expect(found[0].words[0].word).toBe("man");
  });

  it("finds nothing for nothing, and for what is not there", () => {
    for (const query of ["", "   ", "…", "zzzz", "photosynthesis"]) expect(find(query)).toEqual([]);
  });

  it("finds every word of every level by its English and by its Vietnamese without marks", () => {
    const missed = courses.flatMap((c) => {
      const look = wordFinder(c.wordBank!);
      const isFound = (query: string, topic: string, word: string) => look(query).some((f) => f.id === topic && f.words.some((x) => x.word === word));
      return c.wordBank!.flatMap((t) => t.words.filter((w) => !isFound(w.word, t.id, w.word) || !isFound(foldText(w.meaning), t.id, w.word)).map((w) => `${c.level} ${t.id}: ${w.word}`));
    });
    expect(missed).toEqual([]);
  });
});

describe("the levels with words of their own", () => {
  it("are all the way from A1 to C1, each with a page to go on looking on", () => {
    expect(bankLevels.map((l) => l.level)).toEqual(["A1", "A2", "B1", "B2", "C1"]);
    expect(bankLevels.map((l) => l.slug)).toEqual(courses.map((c) => c.slug));
  });
});
