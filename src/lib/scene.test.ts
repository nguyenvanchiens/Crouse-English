import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { lineAt, stretchOf, turnFrom } from "./scene";

const LINES = [
  "Excuse me. Is there a pharmacy near here?",
  "Yes, there is. It's on Trang Tien Street.",
  "Go along this street and turn right. Then take the first street on the left.",
  "It’s opposite a big bookshop.",
  "It's on your right.",
];

describe("where a listening question's sentence is said in its conversation", () => {
  it("is a whole line, a part of one, or lines one after another", () => {
    expect(stretchOf(LINES, "Yes, there is. It's on Trang Tien Street.")).toEqual({ from: 1, to: 1 });
    expect(stretchOf(LINES, "Then take the first street on the left.")).toEqual({ from: 2, to: 2 });
    expect(stretchOf(LINES, "It's opposite a big bookshop. It's on your right.")).toEqual({ from: 3, to: 4 });
  });

  it("is not told by marks, capitals or the kind of apostrophe", () => {
    expect(stretchOf(LINES, "it's OPPOSITE a big bookshop")).toEqual({ from: 3, to: 3 });
  });

  it("is nowhere when the sentence is not said, or only a piece of a word is", () => {
    expect(stretchOf(LINES, "It's on Le Loi Street.")).toBeNull();
    expect(stretchOf(LINES, "a pharmacy near her")).toBeNull();
    expect(stretchOf(LINES, "")).toBeNull();
  });

  it("is found for every listening question of an A1 conversation", () => {
    const a1 = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
    const asked = a1.modules.flatMap((m) =>
      m.lessons.flatMap((l) =>
        l.steps.flatMap((s) => (s.type === "dialogue" ? (s.questions ?? []).flatMap((q) => (q.kind === "listen-choose" ? [{ id: q.id, at: stretchOf(s.lines.map((x) => x.en), q.audioText) }] : [])) : [])),
      ),
    );
    expect(asked.length).toBeGreaterThanOrEqual(30);
    expect(asked.filter((q) => q.at === null).map((q) => q.id)).toEqual([]);
  });
});

describe("the line being said at a moment", () => {
  // the third starts a little before the second has ended
  const times: [number, number][] = [[0.1, 2], [2.4, 5], [4.8, 7]];
  it("is the last one that has started, also in the pause after it", () => {
    expect(lineAt(times, 0)).toBe(-1);
    expect(lineAt(times, 0.1)).toBe(0);
    expect(lineAt(times, 2.2)).toBe(0);
    expect(lineAt(times, 2.4)).toBe(1);
    expect(lineAt(times, 4.9)).toBe(2);
    expect(lineAt(times, 60)).toBe(2);
  });
});

describe("playing one of the two people of a conversation", () => {
  /** A, B, B, A, B */
  const lines = [{}, { b: true }, { b: true }, {}, { b: true }];

  it("the learner's next line is the first of their person from here on; the end when none is left", () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => turnFrom(lines, i, false))).toEqual([0, 3, 3, 3, 5, 5]);
    expect([0, 1, 2, 3, 4, 5].map((i) => turnFrom(lines, i, true))).toEqual([1, 1, 2, 4, 4, 5]);
  });
});
