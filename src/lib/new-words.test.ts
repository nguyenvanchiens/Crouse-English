import { describe, expect, it } from "vitest";
import type { LessonPart } from "@/content/types";
import { freshWords } from "./new-words";
import type { PackWord, PracticePack } from "./practice";
import { vocabKey, type SrsCard } from "./progress-core";
import type { KeyedWord } from "./word-book";

/*
 * The new words of a lesson that has its exercises where one of A1 has real people, and words to meet before its
 * conversation. Those of a lesson of A1 are checked with its sessions (practice-parts.test.ts).
 */

const word = (w: string): PackWord => ({ w, ipa: `/${w}/`, vi: `nghĩa ${w}` });
const OWN = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf"];
const pack = {
  course: "c",
  lesson: "l",
  review: false,
  words: OWN.map(word),
  parts: { extra: { talk: [word("quebec"), word("romeo")], hear: [], read: [word("sierra"), word("tango"), word("uniform")] } },
} as unknown as PracticePack;

const keyed = (w: string): KeyedWord => ({ key: vocabKey("c", w), word: word(w) });
const old = (n: number): KeyedWord[] => Array.from({ length: n }, (_, i) => ({ key: vocabKey("d", `old${i}`), word: word(`old${i}`) }));
const taught = (part: LessonPart | null, met: string[], due = 0, added = 0) => {
  const srs: Record<string, SrsCard> = Object.fromEntries(met.map((w) => [vocabKey("c", w), { box: 1, due: "2026-12-25" }]));
  const { own, extra, added: theirs } = freshWords(pack, part, { srs, due: old(due), taught: [], added: Array.from({ length: added }, (_, i) => keyed(`mine${i}`)) });
  return [own, extra, theirs].map((l) => l.map((x) => x.word.w));
};
const FOUR = OWN.slice(0, 4);

describe("the new words of a lesson with words for its conversation", () => {
  it("has them before it, with as many of its own as there is room for: these come again, the conversation does not", () => {
    expect(taught("talk", FOUR)).toEqual([["echo"], ["quebec", "romeo"], []]);
    expect(taught("talk", [...FOUR, "quebec"])).toEqual([["echo", "foxtrot"], ["romeo"], []]);
    // done once more: what is left of its own
    expect(taught("talk", [...FOUR, "echo", "quebec", "romeo"])).toEqual([["foxtrot", "golf"], [], []]);
  });

  it("goes on with its own among the exercises, then with what the conversation had no room for", () => {
    const met = [...FOUR, "echo", "quebec", "romeo"];
    expect(taught("drill", met)).toEqual([["foxtrot", "golf"], [], []]);
    expect(taught("drill", [...FOUR, "echo", "foxtrot", "quebec"])).toEqual([["golf"], ["romeo"], []]);
    // a word the learner added comes when there is room left, as before a text
    expect(taught("drill", FOUR, 0, 3)).toEqual([["echo", "foxtrot", "golf"], [], []]);
    expect(taught("drill", [...OWN, "quebec", "romeo"], 0, 3)).toEqual([[], [], ["mine0", "mine1", "mine2"]]);
  });

  it("has those of the reading text before it, and then what is left of the others", () => {
    expect(taught("read", [...OWN, "quebec", "romeo"])).toEqual([[], ["sierra", "tango", "uniform"], []]);
    expect(taught("read", [...OWN, "quebec", "sierra", "tango"])).toEqual([[], ["uniform", "romeo"], []]);
  });

  it("teaches them all before its reading text: seven or eight of its own, two before the conversation", () => {
    const eight = [...OWN, "hotel"];
    const p = { ...pack, words: eight.map(word) } as PracticePack;
    const met: string[] = [];
    for (const part of ["words", "talk", "drill"] as const) {
      const srs = Object.fromEntries(met.map((w) => [vocabKey("c", w), { box: 1, due: "2026-12-25" }]));
      const { own, extra } = freshWords(p, part, { srs, due: old(5), taught: [], added: [] });
      met.push(...[...own, ...extra].map((x) => x.word.w));
    }
    expect([...met].sort()).toEqual([...eight, "quebec", "romeo"].sort());
  });
});
