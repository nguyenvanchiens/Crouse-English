import { describe, expect, it } from "vitest";
import type { PlacementQuestion } from "@/content/types";
import { PLACEMENT_QUESTIONS } from "@/content/placement";
import { DONT_KNOW, PLACEMENT_LEVELS, placementSettled, scorePlacement } from "./placement";
import { seeded } from "./practice";
import { PLACEMENT_MIX, drawPlacement, resolveDrawn } from "./test-draw";

const q = (id: string, level: PlacementQuestion["level"]): PlacementQuestion => ({
  id, level, skill: "grammar", prompt: id, options: ["a", "b"], answer: 0,
});
const questions = [
  q("a1", "A1"), q("a2", "A1"),
  q("b1", "A2"), q("b2", "A2"),
  q("c1", "B1"), q("c2", "B1"),
  q("d1", "B2"), q("d2", "B2"),
  q("e1", "C1"), q("e2", "C1"),
];
const answer = (ids: string[]) => Object.fromEntries(questions.map((x) => [x.id, ids.includes(x.id) ? 0 : 1]));

describe("scorePlacement", () => {
  it("falls back to A1 when nothing is right", () => {
    const r = scorePlacement(questions, {});
    expect(r).toMatchObject({ level: "A1", startLevel: "A1", score: 0, mastered: false });
  });
  it("picks the highest level passed with every lower level passed (>= 60%)", () => {
    const r = scorePlacement(questions, answer(["a1", "a2", "b1", "b2", "c1", "c2", "d1"]));
    expect(r.level).toBe("B1"); // B2 is 1/2 = 50%
    expect(r.startLevel).toBe("B2");
    expect(r.perLevel.B2).toEqual({ correct: 1, total: 2, asked: 2 });
  });
  it("forgives a near miss on a lower level when the levels above are passed, and reports it as a gap", () => {
    const r = scorePlacement(questions, answer(["a1", "a2", "b1", "c1", "c2", "d1", "d2"]));
    expect(r).toMatchObject({ level: "B2", startLevel: "C1", gaps: ["A2"] });
  });
  it("does not forgive a level answered mostly wrong", () => {
    const r = scorePlacement(questions, answer(["a1", "a2", "c1", "c2", "d1", "d2", "e1", "e2"]));
    expect(r).toMatchObject({ level: "A1", startLevel: "A2", gaps: [] });
  });
  it("stops at two failed levels in a row", () => {
    const r = scorePlacement(questions, answer(["a1", "a2", "b1", "c1", "d1", "d2", "e1", "e2"]));
    expect(r).toMatchObject({ level: "A1", startLevel: "A2", gaps: [] });
  });
  it("starts at C1 after passing B2", () => {
    const r = scorePlacement(questions, answer(["a1", "a2", "b1", "b2", "c1", "c2", "d1", "d2"]));
    expect(r).toMatchObject({ level: "B2", startLevel: "C1", mastered: false });
  });
  it("reports C1 mastered when everything is right", () => {
    const r = scorePlacement(questions, answer(questions.map((x) => x.id)));
    expect(r).toMatchObject({ level: "C1", startLevel: "C1", score: 100, mastered: true });
  });
});

describe("Tôi không biết", () => {
  it("scores as wrong and is counted", () => {
    const all = { ...answer(questions.map((x) => x.id)), e1: DONT_KNOW, e2: DONT_KNOW };
    const r = scorePlacement(questions, all);
    expect(r).toMatchObject({ level: "B2", startLevel: "C1", dontKnow: 2, score: 80 });
    expect(r.perLevel.C1).toEqual({ correct: 0, total: 2, asked: 2 });
  });
});

describe("stopping once the level is settled", () => {
  /** a real attempt: 8 questions a level, in level order */
  const attempt = (seed: number) => resolveDrawn(PLACEMENT_QUESTIONS, drawPlacement(PLACEMENT_QUESTIONS, PLACEMENT_LEVELS, [], seeded(seed)))!;
  /** answers in order until the level is settled: how many were asked, and the answers given */
  const take = (qs: PlacementQuestion[], right: (x: PlacementQuestion) => boolean) => {
    const answers: Record<string, number> = {};
    let asked = 0;
    for (const x of qs) {
      if (placementSettled(qs, answers)) break;
      answers[x.id] = right(x) ? x.answer : DONT_KNOW;
      asked++;
    }
    return { asked, answers };
  };

  it("is not settled before the first question, and is once every one is answered", () => {
    const qs = attempt(1);
    expect(placementSettled(qs, {})).toBe(false);
    expect(placementSettled(qs, Object.fromEntries(qs.map((x) => [x.id, DONT_KNOW])))).toBe(true);
  });

  it("lets a beginner go after five wrong answers instead of forty", () => {
    expect(take(attempt(2), () => false).asked).toBe(5);
  });

  it("asks a learner who knows A1 and A2 about B1 and B2 at most, and nearly everything of one who knows it all", () => {
    expect(take(attempt(3), (x) => x.level === "A1" || x.level === "A2").asked).toBeLessThanOrEqual(24);
    expect(take(attempt(4), () => true).asked).toBe(37);
  });

  it("always places as the full test would, whatever the learner knows", () => {
    const rng = seeded(99);
    const start = new Set<string>();
    for (let n = 0; n < 400; n++) {
      const qs = attempt(n);
      // a chance of a right answer per level, falling as the levels rise, with luck and slips
      const skill = 0.2 + rng() * 1.1;
      const knows = new Map(qs.map((x) => [x.id, rng() < Math.max(0.1, Math.min(0.97, skill - 0.18 * PLACEMENT_LEVELS.indexOf(x.level)))]));
      const full = scorePlacement(qs, Object.fromEntries(qs.map((x) => [x.id, knows.get(x.id) ? x.answer : DONT_KNOW])));
      const { answers } = take(qs, (x) => knows.get(x.id)!);
      const early = scorePlacement(qs, answers);
      expect({ level: early.level, startLevel: early.startLevel, mastered: early.mastered, gaps: early.gaps }).toEqual({ level: full.level, startLevel: full.startLevel, mastered: full.mastered, gaps: full.gaps });
      start.add(early.startLevel);
    }
    // the learners tried reach every level
    expect(start.size).toBe(5);
  });

  it("holds for every possible result: one more right answer never places lower", () => {
    const qs = PLACEMENT_LEVELS.flatMap((l) => Array.from({ length: 8 }, (_, i) => q(`${l}${i}`, l)));
    const placed = (counts: number[]) => {
      const r = scorePlacement(qs, Object.fromEntries(qs.map((x, i) => [x.id, i % 8 < counts[Math.floor(i / 8)] ? 0 : 1])));
      return PLACEMENT_LEVELS.indexOf(r.level) + PLACEMENT_LEVELS.indexOf(r.startLevel as (typeof PLACEMENT_LEVELS)[number]);
    };
    const all = new Map<number, number>();
    const code = (c: number[]) => c.reduce((n, x) => n * 9 + x, 0);
    const counts = (n: number) => [6561, 729, 81, 9, 1].map((d) => Math.floor(n / d) % 9);
    for (let n = 0; n < 9 ** 5; n++) all.set(n, placed(counts(n)));
    let lower = 0;
    for (let n = 0; n < 9 ** 5; n++) {
      const c = counts(n);
      c.forEach((x, i) => {
        if (x < 8 && all.get(code(c.map((y, j) => (j === i ? y + 1 : y))))! < all.get(n)!) lower++;
      });
    }
    expect(lower).toBe(0);
  });

  it("counts the questions asked at each level", () => {
    const qs = attempt(5);
    const { asked, answers } = take(qs, (x) => x.level === "A1");
    const r = scorePlacement(qs, answers);
    expect(Object.values(r.perLevel).reduce((n, l) => n + l.asked, 0)).toBe(asked);
    expect(r.perLevel.A1).toEqual({ correct: r.perLevel.A1.asked, total: 8, asked: r.perLevel.A1.asked });
    expect(r.perLevel.C1).toEqual({ correct: 0, total: 8, asked: 0 });
  });
});

describe("PLACEMENT_QUESTIONS", () => {
  it("has at least 24 questions per level from A1 to C1, three attempts' worth of each skill, unique ids, valid answers", () => {
    expect(PLACEMENT_QUESTIONS.length).toBeGreaterThanOrEqual(24 * PLACEMENT_LEVELS.length);
    for (const level of PLACEMENT_LEVELS) {
      const mine = PLACEMENT_QUESTIONS.filter((x) => x.level === level);
      expect(mine.length, level).toBeGreaterThanOrEqual(24);
      for (const [skill, n] of Object.entries(PLACEMENT_MIX)) expect(mine.filter((x) => x.skill === skill).length, `${level} ${skill}`).toBeGreaterThanOrEqual(3 * n);
    }
    const texts = PLACEMENT_QUESTIONS.map((x) => `${x.passage ?? ""}|${x.audioText ?? ""}|${x.prompt}`);
    expect(texts.filter((t, i) => texts.indexOf(t) !== i), "repeated question").toEqual([]);
    expect(new Set(PLACEMENT_QUESTIONS.map((x) => x.id)).size).toBe(PLACEMENT_QUESTIONS.length);
    for (const x of PLACEMENT_QUESTIONS) {
      expect(x.answer).toBeGreaterThanOrEqual(0);
      expect(x.answer).toBeLessThan(x.options.length);
      expect(new Set(x.options).size, `${x.id} duplicate options`).toBe(x.options.length);
      if (x.skill === "listening") expect(x.audioText).toBeTruthy();
      if (x.skill === "reading") expect(x.passage).toBeTruthy();
    }
  });
});
