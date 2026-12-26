import { describe, expect, it } from "vitest";
import type { Course } from "@/content/types";
import type { Bunch, NewWord } from "./bunch";
import { bunchDone, bunchText, chosen, learnWords, metLine } from "./bunch-text";

const course = { slug: "tieng-anh-a1", level: "A1", goal: "lo-trinh" } as Course;
const words = (n: number): NewWord[] => Array.from({ length: n }, (_, i) => ({ key: `${course.slug}/w${i}`, w: `w${i}`, course: course.slug, topic: "gia-dinh" }));
const bunch = (n: number): Bunch => ({ now: true, words: words(n), course, topic: { id: "gia-dinh", title: "Gia đình & vật nuôi" }, met: 120, total: 626 });

describe("what a session of new words is called", () => {
  it("says how many words, of what and how long", () => {
    expect(bunchText(bunch(23))).toEqual({ kicker: "Từ mới · A1", title: "8 từ mới: Gia đình & vật nuôi", note: null, action: "Học 8 từ · 6 phút" });
    expect(bunchText(bunch(3))).toMatchObject({ title: "3 từ mới: Gia đình & vật nuôi", action: "Học 3 từ · 6 phút" });
    expect(learnWords(bunch(23))).toBe("Học 8 từ mới");
  });
  it("and how many of the level's words are met", () => {
    expect(metLine(bunch(9))).toBe("Từ theo chủ đề của A1: đã gặp 120/626");
  });
  it("at the end: what was learned, and the words said to be known apart", () => {
    expect(bunchDone(8, 0, false)).toBe("Thêm 8 từ mới!");
    expect(bunchDone(8, 4, false)).toBe("Thêm 8 từ mới!");
    expect(bunchDone(8, 4, true)).toBe("Không sai câu nào!");
    expect(bunchDone(0, 5, false)).toBe("Đã kiểm lại 5 từ!");
  });
});

describe("the words to choose from", () => {
  const all = words(23);
  const shown = (known: number[]) => chosen(all, known.map((i) => all[i].key)).map((x) => x && Number(x.w.slice(1)));
  it("are the first eight", () => expect(shown([])).toEqual([0, 1, 2, 3, 4, 5, 6, 7]));
  it("one that is known gives its place to the next, the others stay where they are", () => {
    expect(shown([2])).toEqual([0, 1, 8, 3, 4, 5, 6, 7]);
    expect(shown([2, 0])).toEqual([9, 1, 8, 3, 4, 5, 6, 7]);
    // the one that came in its place may be known too
    expect(shown([2, 8])).toEqual([0, 1, 9, 3, 4, 5, 6, 7]);
  });
  it("taken back, it has its place again", () => {
    expect(shown([])).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    // what stood in for another is still known, and is not offered again
    expect(shown([8])).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(shown([8, 2])).toEqual([0, 1, 9, 3, 4, 5, 6, 7]);
  });
  it("leave a place empty when there are no more", () => {
    const few = words(9);
    expect(chosen(few, [few[0].key, few[3].key]).map((x) => x?.w ?? null)).toEqual(["w8", "w1", "w2", null, "w4", "w5", "w6", "w7"]);
    expect(chosen(words(3), [])).toHaveLength(3);
  });
});
