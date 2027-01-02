import { describe, expect, it } from "vitest";
import { asksAnything, comingWords, dueMistakes, dueWords, HEAP, lateOf, needsReview, reviewPlan, TAUGHT_AT_ONCE, waitingFor, type Load } from "./due";
import type { SrsCard } from "./progress-core";

const DAY = "2026-12-23";
const cards = (xs: [string, number, string][]): Record<string, SrsCard> => Object.fromEntries(xs.map(([k, box, due]) => [k, { box, due }]));

describe("the words due on a day", () => {
  it("are those whose day has come, the weakest first, then the longest overdue", () => {
    const srs = cards([
      ["a/known", 4, "2026-12-01"],
      ["a/later", 0, "2026-12-24"],
      ["a/shaky", 1, "2026-12-22"],
      ["b/missed", 0, "2026-12-23"],
      ["a/older", 1, "2026-12-10"],
    ]);
    expect(dueWords(srs, DAY)).toEqual(["b/missed", "a/older", "a/shaky", "a/known"]);
    expect(dueWords(srs, "2026-12-24")[0]).toMatch(/a\/later|b\/missed/);
    expect(dueWords(srs, "2026-12-24")).toHaveLength(5);
  });

  it("once a heap is due, come the least late for the wait they had first: the likeliest to be still known, then the weakest", () => {
    const due = (others: number) =>
      dueWords(
        cards([
          ["a/weak", 0, "2026-12-20"],
          ["a/strong", 5, "2026-12-20"],
          ["a/strong-today", 5, DAY],
          ["a/weak-today", 0, DAY],
          ...Array.from({ length: others }, (_, i): [string, number, string] => [`b/word${i}`, 2, "2026-12-13"]),
        ]),
        DAY,
      ).filter((k) => k.startsWith("a/"));
    expect(due(HEAP - 5)).toEqual(["a/weak", "a/weak-today", "a/strong", "a/strong-today"]);
    expect(due(HEAP - 4)).toEqual(["a/weak-today", "a/strong-today", "a/strong", "a/weak"]);
  });

  it("in a heap, late by the very wait each had, are as late as one another: the weakest first", () => {
    const heap = Array.from({ length: HEAP }, (_, i): [string, number, string] => [`b/word${i}`, 1, "2026-12-01"]);
    expect(dueWords(cards([["a/four", 4, "2026-12-07"], ["a/two", 2, "2026-12-20"], ...heap]), DAY).slice(0, 2)).toEqual(["a/two", "a/four"]);
  });

  it("keep one order however they were saved, so what is promised for tomorrow is what is asked", () => {
    const xs: [string, number, string][] = Array.from({ length: 30 }, (_, i) => [`a/word${i}`, 1, DAY]);
    const order = dueWords(cards(xs), DAY);
    expect(dueWords(cards([...xs].reverse()), DAY)).toEqual(order);
    const heap: [string, number, string][] = Array.from({ length: 60 }, (_, i) => [`a/word${i}`, i % 3, DAY]);
    expect(dueWords(cards([...heap].reverse()), DAY)).toEqual(dueWords(cards(heap), DAY));
    // and it mixes lessons rather than running through one after the other
    expect(order).not.toEqual(xs.map((x) => x[0]));
  });

  it("never hold two words written the same: the weaker is asked, the other waits for the next session", () => {
    const srs = cards([["a1/light", 3, DAY], ["a2/light", 0, DAY], ["tu-cua-toi/light", 2, DAY], ["a1/book", 1, DAY]]);
    expect(dueWords(srs, DAY)).toEqual(["a2/light", "a1/book"]);
  });

  it("leave out words no course teaches any more", () => {
    const srs = cards([["a/gone", 0, DAY], ["a/here", 2, DAY]]);
    expect(dueWords(srs, DAY, (k) => k !== "a/gone")).toEqual(["a/here"]);
    // a word that cannot be shown does not stand in for the one written the same
    expect(dueWords(cards([["x/here", 0, DAY], ["a/here", 2, DAY]]), DAY, (k) => k.startsWith("a/"))).toEqual(["a/here"]);
  });
});

describe("the words whose day has not come", () => {
  it("come the soonest first, without one written like a word due: a review would ask both", () => {
    const srs = cards([["a1/light", 0, DAY], ["a2/light", 2, "2026-12-24"], ["a2/book", 2, "2026-12-26"], ["a2/pen", 2, "2026-12-25"]]);
    expect(comingWords(srs, DAY)).toEqual(["a2/pen", "a2/book"]);
  });
});

describe("the mistakes due on a day", () => {
  it("come those not yet put right first, then the longest overdue", () => {
    const m = cards([["a/x3", 0, "2026-12-23"], ["a/x1", 1, "2026-12-20"], ["a/x4", 0, "2026-12-21"], ["a/x2", 0, "2026-12-25"]]);
    expect(dueMistakes(m, DAY)).toEqual(["a/x4", "a/x3", "a/x1"]);
  });
});

describe("when old things come before a new lesson", () => {
  it("from twenty-two due; again at once only from a heap with eight things days late, or from a pile, and never five times running", () => {
    expect(needsReview(21, 0, 9)).toBe(false);
    expect(needsReview(22, 0, 0)).toBe(true);
    expect(needsReview(45, 1, 7)).toBe(false);
    expect(needsReview(31, 1, 8)).toBe(false);
    expect(needsReview(32, 1, 8)).toBe(true);
    expect(needsReview(32, 3, 8)).toBe(true);
    expect(needsReview(46, 1, 0)).toBe(true);
    expect(needsReview(500, 4, 90)).toBe(false);
  });

  it("late is a word, or an exercise done wrong, two days or more past its day", () => {
    const srs = cards([["a/today", 1, DAY], ["a/one", 1, "2026-12-22"], ["a/two", 1, "2026-12-21"], ["a/old", 4, "2026-11-01"]]);
    expect(lateOf({ srs, mistakes: {} }, dueWords(srs, DAY), 0, DAY)).toBe(2);
    const mistakes = cards([["m/one", 0, "2026-12-22"], ["m/two", 0, "2026-12-21"], ["m/coming", 1, "2026-12-30"]]);
    expect(lateOf({ srs, mistakes }, dueWords(srs, DAY), 0, DAY)).toBe(3);
    // those of full lessons never asked have no day: each of them counts
    expect(lateOf({ srs, mistakes }, dueWords(srs, DAY), 30, DAY)).toBe(33);
  });

  it("words taught in full lessons and never asked count like those due", () => {
    const none = { words: 0, mistakes: 0, taught: 0, added: 0 };
    const waits = (load: Partial<Load>, run: number) => needsReview(waitingFor({ ...none, ...load }), run, 0);
    expect(waits({ taught: 21 }, 0)).toBe(false);
    expect(waits({ taught: 22 }, 0)).toBe(true);
    expect(waits({ words: 10, taught: 12 }, 0)).toBe(true);
    expect(waits({ words: 10, taught: 22 }, 1)).toBe(false);
    // the learner's own and their topics' wait for a free place, however many there are
    expect(needsReview(waitingFor({ ...none, words: 21, added: 700 }), 0, 0)).toBe(false);
  });

  it("a heap of mistakes counts for no more than one review asks of it", () => {
    const none = { words: 0, mistakes: 0, taught: 0, added: 0 };
    expect(needsReview(waitingFor({ ...none, mistakes: 90 }), 0, 0)).toBe(false);
    expect(needsReview(waitingFor({ ...none, words: 17, mistakes: 90 }), 0, 0)).toBe(false);
    expect(needsReview(waitingFor({ ...none, words: 18, mistakes: 90 }), 0, 0)).toBe(true);
    expect(needsReview(waitingFor({ ...none, words: 18, mistakes: 3 }), 0, 0)).toBe(false);
  });
});

describe("whether a review has anything to ask", () => {
  it("any kind of it counts: words due, mistakes, words of full lessons never asked, words the learner added", () => {
    const none: Load = { words: 0, mistakes: 0, taught: 0, added: 0 };
    expect(asksAnything(none)).toBe(false);
    for (const k of ["words", "mistakes", "taught", "added"] as const) expect(asksAnything({ ...none, [k]: 1 }), k).toBe(true);
  });
});

describe("what a review holds", () => {
  const plan = (words: number, mistakes = 0, taught = 0, added = 0) => reviewPlan({ words, mistakes, taught, added });

  it("the words due first, then those taught and never asked, then a few of the learner's own", () => {
    expect(plan(40)).toEqual({ words: 30, mistakes: 0, taught: 0, added: 0, left: 10 });
    expect(plan(40, 0, 30, 30)).toMatchObject({ words: 30, taught: 0, added: 0, left: 40 });
    expect(plan(10, 0, 30, 30)).toMatchObject({ words: 10, taught: TAUGHT_AT_ONCE, left: 30 - TAUGHT_AT_ONCE });
    expect(plan(5, 0, 3, 30)).toMatchObject({ words: 5, taught: 3, added: 4, left: 0 });
    expect(plan(24, 0, 3, 30)).toMatchObject({ words: 24, taught: 3, added: 1 });
  });

  it("one word the learner added keeps its places beside those of full lessons, or it would wait as long as they study that way", () => {
    expect(plan(22, 0, 30, 1)).toMatchObject({ words: 22, taught: 6, added: 1 });
    expect(plan(28, 0, 30, 30)).toMatchObject({ words: 28, taught: 0, added: 1 });
    // with room for all it takes nothing from them, and it never takes the place of a word due
    expect(plan(20, 0, 30, 30)).toMatchObject({ words: 20, taught: TAUGHT_AT_ONCE, added: 1 });
    expect(plan(29, 0, 30, 30)).toMatchObject({ words: 29, taught: 1, added: 0 });
    expect(plan(22, 0, 30, 0)).toMatchObject({ words: 22, taught: TAUGHT_AT_ONCE, added: 0 });
  });

  it("mistakes take the place of words", () => {
    expect(plan(40, 2)).toMatchObject({ words: 28, mistakes: 2, left: 12 });
    // what it leaves is counted in words: the note says "Còn N từ nữa"
    expect(plan(12, 5)).toMatchObject({ words: 12, mistakes: 4, left: 0 });
    expect(plan(28, 9)).toMatchObject({ words: 26, mistakes: 4, left: 2 });
  });
});
