import { describe, expect, it } from "vitest";
import { itemWords, seeded, silent, type Item, type PackWord } from "./practice";
import { buildBunch } from "./practice-bunch";
import type { BuildContext } from "./practice-build";
import { sessionSeconds } from "./practice-time";
import { vocabKey, type SrsCard } from "./progress-core";
import { sharesMeaning, wordBook, type KeyedWord } from "./word-book";

const C = "tieng-anh-a1";
const key = (w: string) => vocabKey(C, w);
const of = (list: string): PackWord[] =>
  list.split("|").map((x) => {
    const [w, vi] = x.split("=");
    return { w, vi, ipa: `/${w}/`, ex: `I can see the ${w} now.`, exVi: `Giờ tôi thấy ${vi}.` };
  });
const FAMILY = of("aunt=cô|uncle=chú|cousin=anh em họ|nephew=cháu trai|niece=cháu gái|parent=bố mẹ|husband=chồng|wife=vợ|couple=cặp đôi|twin=anh em sinh đôi|adult=người lớn|teenager=thiếu niên");
const KITCHEN = of("knife=dao|fork=nĩa|spoon=thìa|plate=đĩa|bowl=bát|glass=cốc|bottle=chai|oven=lò nướng");
const book = wordBook([{ course: C, lists: [KITCHEN, FAMILY] }]);
const keyed = (ws: PackWord[]): KeyedWord[] => ws.map((word) => ({ key: key(word.w), word }));
const card = (box = 1): SrsCard => ({ box, due: "2026-12-26" });
const ctx = (over: Partial<BuildContext> = {}): BuildContext => ({ srs: {}, today: "2026-12-26", tts: true, rng: seeded(5), book, ...over });
const due = (ws: PackWord[]) => Object.fromEntries(ws.map((w) => [key(w.w), card()]));
const build = (fresh = FAMILY.slice(0, 8), known: PackWord[] = [], over: Partial<BuildContext> = {}) => buildBunch({ fresh: keyed(fresh), known: keyed(known) }, ctx(over));
const kinds = (items: Item[]) => items.map((x) => x.kind);
const asks = (items: Item[], w: string) => items.flatMap((x, i) => (itemWords(x).includes(key(w)) ? [{ i, kind: x.kind }] : []));

describe("a session of new words", () => {
  const items = build(undefined, undefined, { srs: due(KITCHEN) });
  it("shows each word on a card before it asks it, and asks it three times, each time another way", () => {
    for (const { w } of FAMILY.slice(0, 8)) {
      const card = items.findIndex((x) => x.kind === "teach" && x.word.w === w);
      const asked = asks(items, w);
      expect(asked.length, w).toBe(3);
      expect(asked[0].i, w).toBeGreaterThan(card);
      expect(new Set(asked.map((a) => a.kind)).size, w).toBe(3);
      expect(asked[1].kind, w).toBe("pairs");
    }
  });
  it("never has more than four words under way before they are matched", () => {
    let held = 0;
    for (const x of items) {
      if (x.kind === "teach") held++;
      if (x.kind === "pairs") held = 0;
      expect(held).toBeLessThanOrEqual(4);
    }
  });
  it("asks a word some time after its card, not right after it", () => {
    items.forEach((x, i) => {
      if (x.kind === "teach") expect(asks(items, x.word.w)[0].i - i).toBeGreaterThan(1);
    });
  });
  it("opens with old words, and has one on each board of new ones", () => {
    expect(items[0].kind).toBe("pairs");
    expect(itemWords(items[0]).every((k) => KITCHEN.some((w) => key(w.w) === k))).toBe(true);
    const boards = items.filter((x) => x.kind === "pairs");
    expect(boards.map((b) => itemWords(b).length)).toEqual([5, 5, 5]);
    const old = boards.flatMap(itemWords).filter((k) => KITCHEN.some((w) => key(w.w) === k));
    expect(new Set(old).size).toBe(old.length);
  });
  it("takes about six minutes", () => {
    expect(sessionSeconds(items)).toBeGreaterThan(300);
    expect(sessionSeconds(items)).toBeLessThanOrEqual(375);
  });
  it("asks for the word in its sentence, among other words of the session that do not mean the same", () => {
    const gaps = items.filter((x) => x.kind === "gap");
    expect(gaps.length).toBeGreaterThanOrEqual(4);
    for (const g of gaps) {
      expect(g.prompt).toBe("I can see the ___ now.");
      expect(g.options).toHaveLength(4);
      expect(g.options[g.answer]).toBe(g.word.w);
      expect(g.options.every((o) => FAMILY.slice(0, 8).some((w) => w.w === o))).toBe(true);
    }
  });
  it("never offers as wrong a word that means the same", () => {
    const twins = of("mum=mẹ|mother=mẹ|dad=bố|father=bố|baby=em bé|child=đứa trẻ|boy=cậu bé|girl=cô bé");
    const all = [...twins, ...FAMILY];
    const its = buildBunch({ fresh: keyed(twins), known: [] }, ctx({ book: wordBook([{ course: C, lists: [all] }]), srs: due(FAMILY.slice(0, 8)) }));
    for (const x of its) {
      if (x.kind === "gap" || x.kind === "recall" || x.kind === "listen") {
        for (const o of x.options) if (o !== x.word.w) expect(sharesMeaning(all.find((w) => w.w === o)!, x.word), `${x.word.w}: ${o}`).toBe(false);
      }
      if (x.kind === "pairs") expect(new Set(x.pairs.map((p) => p.word.vi)).size).toBe(x.pairs.length);
    }
    // two that mean the same are not on one board: each is asked all the same
    for (const w of twins) expect(asks(its, w.w).length, w.w).toBe(3);
  });
  it("needs no sentence, nor any sound", () => {
    const bare = FAMILY.slice(0, 8).map((w): PackWord => ({ ...w, ex: undefined, exVi: undefined }));
    const quiet = build(bare, [], { tts: false });
    expect(kinds(quiet)).not.toContain("gap");
    for (const x of quiet) expect(silent(x)).toBe(x);
    for (const { w } of bare) expect(new Set(asks(quiet, w).map((a) => a.kind)).size, w).toBe(3);
  });
  it("is made of as many words as are left", () => {
    for (const n of [1, 2, 3, 5]) {
      const its = build(FAMILY.slice(0, n));
      expect(its.filter((x) => x.kind === "teach")).toHaveLength(n);
      for (const { w } of FAMILY.slice(0, n)) expect(asks(its, w).length, `${n} ${w}`).toBeGreaterThanOrEqual(2);
      expect(new Set(its.map((x) => x.id)).size).toBe(its.length);
    }
  });
});

describe("the words the learner knows already", () => {
  it("are matched first, without a card, every one of them", () => {
    const known = FAMILY.slice(8);
    const items = build(undefined, known, { srs: due(KITCHEN) });
    expect(items[0].kind).toBe("pairs");
    for (const { w } of known) {
      expect(asks(items, w), w).toHaveLength(1);
      expect(items.some((x) => x.kind === "teach" && x.word.w === w)).toBe(false);
    }
    expect(kinds(items).indexOf("teach")).toBe(1);
    // the board is filled up with an old one
    expect(itemWords(items[0])).toHaveLength(5);
  });
  it("take as many boards as they need; one or two alone are asked by themselves", () => {
    const many = [...KITCHEN, ...FAMILY.slice(8), ...of("lamp=đèn")];
    const items = build(undefined, many);
    expect(kinds(items).slice(0, 3)).toEqual(["pairs", "pairs", "pairs"]);
    for (const { w } of many) expect(asks(items, w).length, w).toBe(1);
    const one = build(undefined, FAMILY.slice(8, 9));
    expect(one[0]).toMatchObject({ kind: "meaning", word: { w: "couple" } });
  });
  it("two of one meaning are both asked", () => {
    const items = build(undefined, of("mum=mẹ|mother=mẹ|dad=bố|father=bố"));
    for (const w of ["mum", "mother", "dad", "father"]) expect(asks(items, w).length, w).toBe(1);
  });
});

describe("with nothing old to begin with", () => {
  it("starts with the first card", () => {
    expect(build()[0].kind).toBe("teach");
    // two old ones make no board: they wait for those of the new words
    expect(build(undefined, [], { srs: due(KITCHEN.slice(0, 2)) })[0].kind).toBe("teach");
  });
});
