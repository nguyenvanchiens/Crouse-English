import { describe, expect, it } from "vitest";
import type { Exercise } from "@/content/types";
import { seeded, type Item, type PackWord, type PracticePack } from "./practice";
import type { SessionContext } from "./practice-build";
import { buildPart } from "./practice-parts";
import { sessionSeconds, SESSION_SECONDS } from "./practice-time";
import { exerciseKey, vocabKey, type SrsCard } from "./progress-core";
import { wordBook } from "./word-book";

/* "Luyện câu": the exercises of a lesson as a short session of their own, where one of A1 has real people. */

const word = (w: string): PackWord => ({ w, ipa: `/${w}/`, vi: `nghĩa ${w}`, ex: `This is ${w}.` });
const OWN = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf"];
const mc = (id: string): Exercise => ({ kind: "multiple-choice", id, prompt: `${id}?`, options: ["a", "b", "c"], answer: 0, explain: "vì vậy" });
const fill = (id: string): Exercise => ({ kind: "fill-blank", id, prompt: `${id} ___.`, answers: ["b"] });
const correct = (id: string): Exercise => ({ kind: "correct", id, wrong: `${id} are.`, answers: [`${id} is.`] });
const listen: Exercise = { kind: "listen-choose", id: "l1", audioText: "Hello there.", question: "?", options: ["a", "b", "c"], answer: 1, explain: "vì vậy" };
const pack = {
  course: "c",
  level: "A2",
  lesson: "l",
  title: "Bài L",
  review: false,
  british: false,
  words: OWN.map(word),
  earlier: [],
  sentences: [{ en: "I went to the market yesterday.", vi: "Hôm qua tôi đi chợ." }, { en: "She saw a golf ball there.", vi: "Cô ấy thấy một quả bóng gôn ở đó." }],
  speak: [{ en: "I went to the market.", vi: "Tôi đã đi chợ." }],
  exercises: [...["e1", "e2", "e3", "e4", "e5"].map(mc), ...["f1", "f2", "f3", "f4", "f5"].map(fill), correct("g1"), correct("g2"), listen],
  tip: { title: "Quá khứ đơn", points: ["Thêm -ed."] },
  next: null,
  parts: { names: { drill: "Quá khứ đơn" }, extra: { talk: [word("quebec")], hear: [], read: [] }, talk: { scene: { title: "", context: "", lines: [] }, asks: [], replies: [] } },
} as unknown as PracticePack;

const TODAY = "2026-12-24";
const OLD = Array.from({ length: 40 }, (_, i) => word(`old${String.fromCharCode(97 + (i % 26))}${i}`));
const cards = (due: number, met: readonly string[]): Record<string, SrsCard> => ({
  ...Object.fromEntries(OLD.slice(0, due).map((w, i) => [vocabKey("d", w.w), { box: 1 + (i % 3), due: TODAY }])),
  ...Object.fromEntries(met.map((w) => [vocabKey("c", w), { box: 1, due: "2026-12-25" }])),
});
const book = wordBook([{ course: "c", lists: [pack.words, pack.parts!.extra.talk] }, { course: "d", lists: [OLD] }]);
const MET = [...OWN.slice(0, 5), "quebec"];
const build = (due = 5, met: readonly string[] = MET, more: Partial<SessionContext> = {}, of = pack) =>
  buildPart(of, "drill", { srs: cards(due, met), today: TODAY, tts: true, stt: true, rng: seeded(7), seen: [], sessions: 2, book, ...more });
const at = (items: Item[], kind: Item["kind"]) => items.flatMap((x, i) => (x.kind === kind ? [i] : []));
const exercises = (items: Item[]) => items.flatMap((x) => (x.kind === "exercise" ? [x.exercise] : []));
const PICKED = ["multiple-choice", "listen-choose", "reorder"];

describe("the short session of a lesson's exercises", () => {
  it("teaches the words left, then the grammar point, then asks five exercises or more with a sentence to build among them", () => {
    const items = build();
    expect(items.flatMap((x) => (x.kind === "teach" ? [x.word.w] : []))).toEqual(["foxtrot", "golf"]);
    const [tip] = at(items, "tip");
    expect(at(items, "tip")).toHaveLength(1);
    expect(Math.max(...at(items, "teach"))).toBeLessThan(tip);
    const asked = at(items, "exercise");
    expect(asked.length).toBeGreaterThanOrEqual(5);
    expect(asked[0]).toBe(tip + 1);
    const [tiles] = at(items, "build");
    expect(tiles).toBeGreaterThan(asked[0]);
    expect(tiles).toBeLessThan(asked[asked.length - 1]);
    // old words are matched at its start and at its end
    expect(items[0].kind).toBe("pairs");
    expect(items[items.length - 1].kind).toBe("pairs");
  });

  it("goes from choosing to writing, with one mistake to correct at most", () => {
    for (const n of [1, 2, 3, 4, 5, 6]) {
      const asked = exercises(build(5, MET, { rng: seeded(n) }));
      const typed = asked.map((x) => !PICKED.includes(x.kind));
      expect(typed, String(n)).toEqual([...typed].sort((a, b) => Number(a) - Number(b)));
      expect(typed.filter((t) => t).length, String(n)).toBeGreaterThanOrEqual(2);
      expect(typed.filter((t) => !t).length, String(n)).toBeGreaterThanOrEqual(2);
      expect(asked.filter((x) => x.kind === "correct").length, String(n)).toBeLessThanOrEqual(1);
      expect(new Set(asked.map((x) => x.id)).size).toBe(asked.length);
    }
  });

  it("asks first what was not met before, of each kind", () => {
    const seen = ["e1", "e2", "e3", "f1", "f2"];
    const asked = exercises(build(5, MET, { seen })).map((x) => x.id);
    expect(asked.filter((id) => seen.includes(id))).toEqual([]);
  });

  it("is about five minutes, whatever is due", () => {
    for (const due of [0, 3, 8, 15, 40])
      for (const met of [[], OWN.slice(0, 4), MET, [...OWN, "quebec"]]) {
        const seconds = sessionSeconds(build(due, met));
        expect(seconds, `${due} due, ${met.length} met`).toBeLessThanOrEqual(SESSION_SECONDS);
        expect(seconds, `${due} due, ${met.length} met`).toBeGreaterThan(200);
      }
  });

  it("needs neither a voice nor a card", () => {
    expect(exercises(build(5, MET, { tts: false })).some((x) => x.kind === "listen-choose")).toBe(false);
    expect(at(build(5, MET, {}, { ...pack, tip: undefined }), "tip")).toEqual([]);
    expect(at(build(5, MET, { stt: false }), "speak")).toEqual([]);
  });

  it("asks once an exercise that was done wrong and is due", () => {
    const mistakes = [{ key: exerciseKey("c", "e1"), exercise: mc("e1"), from: "Bài L" }];
    for (const n of [1, 2, 3, 4]) expect(exercises(build(0, [...OWN, "quebec"], { mistakes, rng: seeded(n) })).filter((x) => x.id === "e1").length).toBe(1);
  });
});
