import { describe, expect, it } from "vitest";
import type { Exercise } from "@/content/types";
import { getCourses } from "./content";
import { dueWords, spellingOf, TAUGHT_AT_ONCE } from "./due";
import { isScored, itemVoice, itemWords, seeded, type Item, type Mistake, type PackWord, type PracticePack } from "./practice";
import { buildReview, buildSession, type SessionContext } from "./practice-build";
import { buildPack, practiceParams } from "./practice-pack";
import { SESSION_SECONDS, sessionSeconds } from "./practice-time";
import { addDays, vocabKey, type SrsCard } from "./progress-core";
import { courseExercises, courseWords } from "./review-source";
import { listsOf, sharesMeaning, wordBook } from "./word-book";

const TODAY = "2026-12-23";
const courses = (await getCourses()).filter((c) => c.status === "open");
const course = (slug: string) => courses.find((c) => c.slug === slug)!;
const bookOf = (pack?: PracticePack) =>
  wordBook([...(pack ? [{ course: pack.course, lists: [pack.words] }] : []), ...courses.map((c) => ({ course: c.slug, lists: listsOf(courseWords(c)) }))]);
const pack = (c: string, l: string) => buildPack(course(c), l, courses)!;
const A2 = pack("tieng-anh-a2", course("tieng-anh-a2").modules[0].lessons[2].slug);
const book = bookOf(A2);
const A1_KEYS = listsOf(courseWords(course("tieng-anh-a1"))).flat().map((w) => vocabKey("tieng-anh-a1", w.w));

/** `n` words of A1 due, in boxes 0 to 5 by turns, the last ones the strongest. */
const piled = (n: number, boxes = 6): Record<string, SrsCard> =>
  Object.fromEntries(A1_KEYS.slice(0, n).map((k, i) => [k, { box: i % boxes, due: addDays(TODAY, -(i % 9)) }]));
const wrongOnes: Mistake[] = Object.values(courseExercises(course("tieng-anh-a1")))
  .slice(0, 6)
  .map(({ title, items }) => ({ key: `tieng-anh-a1/${items[1].id}`, exercise: items[1], from: title }));
const ctx = (over: Partial<SessionContext> = {}): SessionContext => ({ srs: {}, today: TODAY, seen: [], tts: true, stt: true, sessions: 1, rng: seeded(7), book, ...over });
const asked = (items: Item[]) => new Set(items.filter(isScored).flatMap(itemWords));
/** The lesson's exercises among the items; asked, their options stand in another order. */
const own = (items: Item[], p: PracticePack) => items.flatMap((x) => (x.kind === "exercise" ? p.exercises.filter((e) => e.id === x.exercise.id) : []));
const words = (x: Item): PackWord[] => (x.kind === "pairs" ? x.pairs.map((p) => p.word) : "word" in x ? [x.word] : []);

describe("a choice", () => {
  it("is always among four, though the learner has but a word or two and no other words came", () => {
    const own = [{ w: "invoice", ipa: "", vi: "hóa đơn" }, { w: "house", ipa: "", vi: "căn nhà" }, { w: "nước", ipa: "", vi: "water" }];
    // two words of one meaning are one wrong answer, not two
    const alike = [own[0], { w: "bill", ipa: "", vi: "Hóa đơn." }, { w: "boss", ipa: "", vi: "sếp" }, { w: "deadline", ipa: "", vi: "hạn chót" }];
    for (const theirs of [own.slice(0, 1), own.slice(0, 2), own, alike]) {
      const few = wordBook([{ course: "custom", lists: [theirs] }]);
      const added = theirs.map((word) => ({ key: vocabKey("custom", word.w), word }));
      const wrong = new Set<string>();
      for (let seed = 1; seed <= 20; seed++) {
        const choices = buildReview(ctx({ book: few, added, rng: seeded(seed) })).flatMap((x) => ("options" in x ? [x] : []));
        expect(choices.length).toBeGreaterThan(0);
        for (const x of choices) expect(new Set(x.options.map((o) => o.toLowerCase())).size, `${theirs.length} words, ${x.word.w}: ${x.options.join(", ")}`).toBe(4);
        // a plain word that is theirs too is never a wrong answer: both its meanings are right
        expect(choices.filter((x) => x.word.w === "house").flatMap((x) => x.options)).not.toContain("ngôi nhà");
        for (const x of choices) for (const [i, o] of x.options.entries()) if (i !== x.answer) wrong.add(o);
      }
      // their other words are among the wrong answers, beside the plain ones
      if (theirs.length > 1) for (const { w, vi } of theirs) expect(wrong.has(w) || wrong.has(vi), w).toBe(true);
    }
  });
});

describe("old words in a lesson's session", () => {
  it("asks those due today from any course: all of them up to nine, more as more wait", () => {
    for (let n = 0; n <= 40; n++) {
      const srs = piled(n);
      const queue = dueWords(srs, TODAY);
      const got = asked(buildSession(A2, ctx({ srs, rng: seeded(n + 1) })));
      const old = queue.filter((k) => got.has(k)).length;
      expect(old, `${n} due`).toBeGreaterThanOrEqual(Math.min(n, 13));
    }
  });

  it("always asks the first four of the queue: what was named the day before", () => {
    for (let n = 1; n <= 40; n++)
      for (const boxes of [1, 2, 6]) {
        const srs = piled(n, boxes);
        for (const sessions of [0, 1, 3]) {
          const got = asked(buildSession(A2, ctx({ srs, sessions, rng: seeded(n) })));
          for (const k of dueWords(srs, TODAY).slice(0, 4)) expect(got.has(k), `${n} due, ${k}`).toBe(true);
        }
      }
  });

  it("opens with one of them", () => {
    const srs = piled(6, 1);
    const [first] = buildSession(A2, ctx({ srs }));
    expect(itemWords(first)).toEqual([dueWords(srs, TODAY)[0]]);
    expect(first).toMatchObject({ old: true });
    // the weakest: one never asked before those known well
    const strong = Object.fromEntries(A1_KEYS.slice(0, 3).map((k) => [k, { box: 3, due: TODAY }]));
    expect(itemWords(buildSession(A2, ctx({ srs: strong, taught: waiting(100, 103) }))[0])).toEqual([A1_KEYS[100]]);
  });

  it("teaches fewer new words the more old ones wait, and never none", () => {
    const taught = (n: number) => buildSession(A2, ctx({ srs: piled(n) })).filter((x) => x.kind === "teach").length;
    expect([0, 9, 10, 11, 12, 40].map(taught)).toEqual([4, 4, 3, 3, 2, 2]);
  });

  it("brings none back before its day", () => {
    const srs = Object.fromEntries(A1_KEYS.slice(0, 20).map((k) => [k, { box: 1, due: addDays(TODAY, 1) }]));
    const got = asked(buildSession(A2, ctx({ srs })));
    expect(A1_KEYS.some((k) => got.has(k))).toBe(false);
  });

  describe("written like a word of the lesson", () => {
    /** The lesson's words again, taught by A1 with another meaning. */
    const twins = wordBook([{ course: A2.course, lists: [A2.words] }, { course: "tieng-anh-a1", lists: [A2.words.map((w) => ({ ...w, vi: `nghĩa khác ${w.w}` }))] }]);
    const twin = (i: number) => vocabKey("tieng-anh-a1", A2.words[i].w);
    const mine = (i: number) => vocabKey(A2.course, A2.words[i].w);
    const met = (from: number) => Object.fromEntries(A2.words.slice(from).map((w) => [vocabKey(A2.course, w.w), { box: 1, due: addDays(TODAY, 3) }]));

    it("goes first: it may have been named the day before. The lesson teaches its other new words", () => {
      for (const sessions of [0, 1]) {
        const items = buildSession(A2, ctx({ srs: { [twin(0)]: { box: 0, due: TODAY } }, book: twins, sessions }));
        expect(asked(items).has(twin(0))).toBe(true);
        expect(cardsOf(items)).toEqual([1, 2, 3, 4].map(mine));
      }
    });

    it("waits for another day when the lesson has no other new word", () => {
      const items = buildSession(A2, ctx({ srs: { ...met(1), [twin(0)]: { box: 0, due: TODAY } }, book: twins }));
      expect(cardsOf(items)).toEqual([mine(0)]);
      expect(asked(items).has(twin(0))).toBe(false);
    });

    it("the same when it was taught in a full lesson and never asked", () => {
      const taught = [{ key: twin(0), word: twins.get(twin(0))! }];
      const first = buildSession(A2, ctx({ taught, book: twins }));
      expect(asked(first).has(twin(0))).toBe(true);
      expect(cardsOf(first)).toEqual([1, 2, 3, 4].map(mine));
      const last = buildSession(A2, ctx({ srs: met(1), taught, book: twins }));
      expect(cardsOf(last)).toEqual([mine(0)]);
      expect(asked(last).has(twin(0))).toBe(false);
    });

    it("is never asked beside it", () => {
      for (let known = 0; known <= A2.words.length; known++)
        for (let old = 1; old <= 5; old++) {
          const srs = { ...met(known), ...Object.fromEntries(Array.from({ length: old }, (_, i) => [twin(i), { box: i % 3, due: TODAY }])) };
          const got = [...asked(buildSession(A2, ctx({ srs, book: twins, rng: seeded(known * 7 + old) })))].map(spellingOf);
          expect(new Set(got).size, `${known} new, ${old} old`).toBe(got.length);
        }
    });
  });
});

/** Words never asked, as a session gets them. */
const waiting = (from: number, to: number, keys = A1_KEYS) => keys.slice(from, to).map((key) => ({ key, word: book.get(key)! }));
const cardsOf = (items: Item[]) => items.flatMap((x) => (x.kind === "teach" ? [x.key] : []));

describe("words taught in a full lesson and never asked", () => {
  it("take the places the words due leave in a lesson's session, one lesson's worth at most, without a card to read", () => {
    const taught = waiting(100, 130);
    // thirteen old words are all a session has places for
    for (const n of [0, 3, 6, 9, 13, 20]) {
      const items = buildSession(A2, ctx({ srs: piled(n), taught, rng: seeded(n + 1) }));
      const got = asked(items);
      const count = taught.filter((x) => got.has(x.key)).length;
      expect(cardsOf(items).some((k) => k.startsWith("tieng-anh-a1/")), `${n} due`).toBe(false);
      expect(count, `${n} due`).toBeLessThanOrEqual(TAUGHT_AT_ONCE);
      if (n <= 1) expect(count).toBe(TAUGHT_AT_ONCE);
      if (n >= 13) expect(count).toBe(0);
      // the first of the list first, and none of those due is put off for them
      expect(taught.slice(0, count).every((x) => got.has(x.key)), `${n} due`).toBe(true);
      expect(dueWords(piled(n), TODAY).slice(0, 9).every((k) => got.has(k)), `${n} due`).toBe(true);
      expect(items.filter(isScored).length).toBeLessThanOrEqual(14);
      expect(items.length).toBeLessThanOrEqual(18);
    }
  });

  it("are asked at once in a practice of their own lesson, all of them", () => {
    const mine = A2.words.map((w) => ({ key: vocabKey(A2.course, w.w), word: w }));
    const items = buildSession(A2, ctx({ taught: [...waiting(100, 110), ...mine], sessions: 1 }));
    expect(cardsOf(items)).toEqual([]);
    for (const x of mine) expect(asked(items).has(x.key), x.word.w).toBe(true);
    // words of the lesson are not called old ones
    expect(items.some((x) => "old" in x && x.old && x.key.startsWith(A2.course))).toBe(false);
  });

  it("come after the words due in a review, the weakest still first on the board", () => {
    const taught = waiting(100, 130);
    // words known well are asked alone, those never asked matched
    const strong = Object.fromEntries(A1_KEYS.slice(0, 10).map((k) => [k, { box: 3, due: TODAY }]));
    expect(itemWords(buildReview(ctx({ srs: strong, taught }))[0]).filter((k) => k in strong)).toEqual([]);
    for (const n of [0, 8, 14, 20, 25, 28, 40]) {
      const items = buildReview(ctx({ srs: piled(n), taught, rng: seeded(n + 1) }));
      const got = asked(items);
      const room = Math.max(0, Math.min(TAUGHT_AT_ONCE, 30 - n));
      expect(taught.filter((x) => got.has(x.key)).map((x) => x.key), `${n} due`).toEqual(taught.slice(0, room).map((x) => x.key));
      for (const k of dueWords(piled(n), TODAY).slice(0, 30)) expect(got.has(k), `${n} due`).toBe(true);
      expect(cardsOf(items)).toEqual([]);
      expect(items.filter(isScored).length).toBeLessThanOrEqual(18);
    }
  });
});

describe("words the learner added", () => {
  const added = waiting(200, 240);

  it("have one of a lesson's new places, and all its own words leave", () => {
    const cards = (srs: Record<string, SrsCard>) => cardsOf(buildSession(A2, ctx({ srs, added })));
    const own = A2.words.map((w) => vocabKey(A2.course, w.w));
    const met = (n: number) => Object.fromEntries(own.slice(0, n).map((k) => [k, { box: 2, due: addDays(TODAY, 3) }]));
    expect(cards({})).toEqual([own[0], own[1], own[2], added[0].key]);
    expect(cards(met(own.length - 1))).toEqual([own.at(-1), ...added.slice(0, 3).map((x) => x.key)]);
    expect(cards(met(own.length))).toEqual(added.slice(0, 4).map((x) => x.key));
    // with much to go over, the lesson keeps its two places
    expect(cards(piled(20))).toEqual([own[0], own[1]]);
  });

  it("are shown before they are asked, however little else there is to go over", () => {
    const mine = new Set(added.map((x) => x.key));
    for (let n = 1; n <= 6; n++)
      for (const old of [0, 1, 2, 3, 5])
        for (const tts of [true, false]) {
          const shown = new Set<string>();
          for (const x of buildReview(ctx({ srs: piled(old, 1), added: added.slice(0, n), tts, rng: seeded(10 * n + old) }))) {
            if (x.kind === "teach") shown.add(x.key);
            else for (const k of itemWords(x)) if (mine.has(k)) expect(shown.has(k), `${n} added, ${old} old: ${k}`).toBe(true);
          }
          expect(shown.size).toBe(Math.min(n, 4));
        }
  });

  it("wait for another day when written like a new word of the lesson", () => {
    const twin = { key: "tu-cua-toi/x", word: { ...added[0].word, w: A2.words[0].w } };
    const same = { ...twin, key: `tu-cua-toi/${A2.words[0].w.toLowerCase()}` };
    expect(cardsOf(buildSession(A2, ctx({ added: [same, added[0]] })))).toEqual([...A2.words.slice(0, 3).map((w) => vocabKey(A2.course, w.w)), added[0].key]);
  });
});

describe("a lesson's session stays short", () => {
  it("at most fourteen questions and eighteen screens (nineteen when it ends with a newcomer's own sentences), with two exercises of the lesson or more, whatever waits", () => {
    for (const { course: c, lesson } of practiceParams(courses).filter((_, i) => i % 4 === 0)) {
      const p = pack(c, lesson);
      const b = bookOf(p);
      for (const n of [0, 1, 2, 3, 5, 7, 9, 10, 12, 15, 40])
        for (const sessions of [0, 1]) {
          const items = buildSession(p, ctx({ srs: piled(n), sessions, book: b, mistakes: n % 2 ? wrongOnes : [], rng: seeded(n + 3) }));
          const name = `${c}/${lesson}, ${n} due, session ${sessions + 1}`;
          expect(items.filter(isScored).length, name).toBeLessThanOrEqual(14);
          expect(items.length, name).toBeLessThanOrEqual(items.some((x) => x.kind === "tell") ? 19 : 18);
          expect(own(items, p).length, name).toBeGreaterThanOrEqual(2);
        }
    }
  });

  it("asks no word it has not taught, on a board either", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const items = buildSession(A2, ctx({ sessions: 0, rng: seeded(seed) }));
      const seen = new Set<string>();
      for (const x of items) {
        if (x.kind === "teach") seen.add(x.key);
        else for (const k of itemWords(x)) expect(seen.has(k), k).toBe(true);
      }
    }
  });
});

describe("a chapter's practice", () => {
  it("asks mostly the chapter's own sentences, and still the words named the day before", () => {
    for (const c of courses)
      for (const l of c.modules.flatMap((m) => m.lessons).filter((x) => x.review)) {
        const p = pack(c.slug, l.slug);
        const met = Object.fromEntries(p.words.map((w) => [vocabKey(c.slug, w.w), { box: 3, due: addDays(TODAY, 5) }]));
        const srs = { ...met, ...piled(12) };
        for (const s of [met, srs]) {
          const items = buildSession(p, ctx({ srs: s, book: bookOf(p), sessions: 0 }));
          const name = `${c.slug}/${l.slug}`;
          expect(own(items, p).length, name).toBeGreaterThanOrEqual(7);
          expect(items.filter(isScored).length, name).toBeLessThanOrEqual(14);
          for (const k of dueWords(s, TODAY).slice(0, 4)) expect(asked(items).has(k), `${name}: ${k}`).toBe(true);
        }
      }
  });
});

describe("a chapter's practice and the words the learner added", () => {
  it("teaches none of them: its places are for the chapter's own sentences", () => {
    for (const c of courses)
      for (const l of c.modules.flatMap((m) => m.lessons).filter((x) => x.review)) {
        const p = pack(c.slug, l.slug);
        const met = Object.fromEntries(p.words.map((w) => [vocabKey(c.slug, w.w), { box: 3, due: addDays(TODAY, 5) }]));
        const items = buildSession(p, ctx({ srs: met, added: waiting(200, 240), book: bookOf(p), sessions: 0 }));
        expect(cardsOf(items), l.slug).toEqual([]);
        expect(own(items, p).length, l.slug).toBeGreaterThanOrEqual(7);
      }
  });
});

describe("a chapter's practice and the words never asked", () => {
  it("asks them in their order, its own among them: the first were named the day before", () => {
    const c = course("tieng-anh-a1");
    const p = pack(c.slug, c.modules[1].lessons.find((l) => l.review)!.slug);
    const theirs = p.words.map((word) => ({ key: vocabKey(c.slug, word.w), word }));
    const others = A2.words.map((word) => ({ key: vocabKey(A2.course, word.w), word }));
    const got = asked(buildSession(p, ctx({ taught: [...others, ...theirs], book: bookOf(p), sessions: 0 })));
    for (const x of others.slice(0, 4)) expect(got.has(x.key), x.word.w).toBe(true);
  });
});

describe("a mistake asked again", () => {
  const mine = (items: Item[]) => items.flatMap((x) => (x.kind === "exercise" && x.from ? [x] : []));

  it("one a session, the longest waiting, with the lesson it comes from", () => {
    const got = mine(buildSession(A2, ctx({ mistakes: wrongOnes })));
    expect(got.map((x) => [x.key, x.from])).toEqual([[wrongOnes[0].key, wrongOnes[0].from]]);
  });

  it("not in a lesson's first session: its own exercises come right after its grammar point", () => {
    expect(mine(buildSession(A2, ctx({ sessions: 0, mistakes: wrongOnes })))).toEqual([]);
  });

  it("but in a chapter's first practice: that goes over what was learned", () => {
    const c = course("tieng-anh-a2");
    const p = pack(c.slug, c.modules[0].lessons.find((l) => l.review)!.slug);
    expect(mine(buildSession(p, ctx({ sessions: 0, mistakes: wrongOnes, book: bookOf(p) }))).map((x) => x.key)).toEqual([wrongOnes[0].key]);
  });

  it("is not asked twice when it is one of this lesson's exercises", () => {
    const x = A2.exercises[0];
    for (let seed = 1; seed <= 20; seed++) {
      const items = buildSession(A2, ctx({ mistakes: [{ key: `${A2.course}/${x.id}`, exercise: { ...x }, from: A2.title }], rng: seeded(seed) }));
      expect(items.filter((i) => i.kind === "exercise" && i.exercise.id === x.id).length).toBe(1);
    }
  });

  it("waits when it has to be heard and the device has no voice", () => {
    const listen = courseExercises(course("tieng-anh-a1"));
    const heard = Object.values(listen).flatMap((l) => l.items).find((x): x is Extract<Exercise, { kind: "listen-choose" }> => x.kind === "listen-choose")!;
    const m: Mistake = { key: `tieng-anh-a1/${heard.id}`, exercise: heard, from: "x" };
    expect(mine(buildSession(A2, ctx({ tts: false, mistakes: [m, wrongOnes[0]] }))).map((x) => x.key)).toEqual([wrongOnes[0].key]);
    expect(mine(buildReview(ctx({ srs: piled(20), tts: false, mistakes: [m, wrongOnes[0]] }))).map((x) => x.key)).toEqual([wrongOnes[0].key]);
  });
});

describe("the options beside a right answer", () => {
  const all = (check: (x: Item, name: string) => void) => {
    for (let seed = 1; seed <= 60; seed++) {
      const srs = Object.fromEntries(A1_KEYS.filter((_, i) => i % 60 === seed % 60 || (i + seed) % 23 === 0).map((k, i) => [k, { box: i % 6, due: TODAY }]));
      for (const x of buildSession(A2, ctx({ srs, rng: seeded(seed) }))) check(x, `lesson, seed ${seed}`);
      for (const x of buildReview(ctx({ srs, rng: seeded(seed) }))) check(x, `review, seed ${seed}`);
    }
  };

  it("are never right too: no meaning shared, no word that sounds the same when it is heard", () => {
    const by = (text: string, near: PackWord[], kind: string) => near.find((w) => (kind === "meaning" || kind === "hear" ? w.vi : w.w) === text)!;
    all((x, name) => {
      if (x.kind !== "meaning" && x.kind !== "recall" && x.kind !== "listen" && x.kind !== "hear") return;
      const near = [...book.near(x.key), x.word];
      x.options.forEach((o, i) => {
        if (i === x.answer) return;
        const w = by(o, near, x.kind);
        expect(w, `${name}: ${o}`).toBeDefined();
        if (x.kind === "listen" || x.kind === "hear") expect(w.ipa, name).not.toBe(x.word.ipa);
        // read instead of heard (see silent), a question is one about the meaning
        expect(sharesMeaning(w, x.word), `${name}: ${w.w} / ${x.word.w}`).toBe(false);
      });
      expect(x.options.length, name).toBe(4);
    });
  });

  it("a board has no two words that could be swapped", () => {
    all((x, name) => {
      if (x.kind !== "pairs") return;
      const ws = words(x);
      expect(ws.length, name).toBeGreaterThanOrEqual(3);
      for (let i = 0; i < ws.length; i++) for (let j = 0; j < i; j++) expect(sharesMeaning(ws[i], ws[j]) || ws[i].w.toLowerCase() === ws[j].w.toLowerCase(), `${name}: ${ws[i].w} / ${ws[j].w}`).toBe(false);
    });
  });
});

describe("a review of everything learned", () => {
  const review = (over: Partial<Parameters<typeof buildReview>[0]> = {}) => buildReview(ctx(over));

  it("asks thirty words due, or two fewer for each two mistakes, never more than four of those", () => {
    for (let n = 14; n <= 60; n++) {
      const srs = piled(n);
      for (const m of [0, 2, 6]) {
        const items = review({ srs, mistakes: wrongOnes.slice(0, m), rng: seeded(n) });
        const queue = dueWords(srs, TODAY);
        const e = Math.min(m, 4);
        expect(items.filter((x) => x.kind === "exercise").length).toBe(e);
        const got = asked(items);
        // the top of the queue, none skipped
        for (const k of queue.slice(0, Math.min(n, 30 - e))) expect(got.has(k), `${n} due, ${m} mistakes: ${k}`).toBe(true);
        expect(items.filter(isScored).length).toBeLessThanOrEqual(18);
        expect(items.length).toBeLessThanOrEqual(18);
        expect(sessionSeconds(items)).toBeLessThanOrEqual(SESSION_SECONDS);
      }
    }
  });

  it("starts with a board of the weakest: the words named the day before", () => {
    const srs = piled(20);
    const [board] = review({ srs });
    expect(board.kind).toBe("pairs");
    for (const k of dueWords(srs, TODAY).slice(0, 4)) expect(itemWords(board)).toContain(k);
  });

  it("asks harder the better a word is known: chosen, then recalled, then written", () => {
    const srs = piled(30);
    let written = 0;
    for (const x of review({ srs })) {
      if (!("key" in x) || x.kind === "teach" || x.kind === "exercise") continue;
      const { box } = srs[x.key];
      if (x.kind === "meaning" || x.kind === "listen") expect(box).toBeLessThanOrEqual(1);
      if (x.kind === "recall" || x.kind === "hear") expect(box).toBeGreaterThanOrEqual(2);
      if (x.kind === "spell") {
        expect(box).toBeGreaterThanOrEqual(4);
        written++;
      }
    }
    expect(written).toBeGreaterThan(0);
    expect(written).toBeLessThanOrEqual(4);
  });

  it("asks every third word by ear, of those asked alone, however well they are known", () => {
    for (let n = 14; n <= 40; n++) {
      // no box is strong enough to be written out: all are asked by picking
      const items = review({ srs: piled(n, 4), rng: seeded(n) });
      const byEar = items.filter((x) => x.kind === "listen" || x.kind === "hear").length;
      const byEye = items.filter((x) => x.kind === "meaning" || x.kind === "recall").length;
      expect(byEar + byEye, `${n} due`).toBeGreaterThanOrEqual(8);
      expect(byEar, `${n} due`).toBe(Math.round((byEar + byEye) / 3));
    }
    // a lesson's session too, with a few old words in it
    for (let seed = 1; seed <= 20; seed++) expect(buildSession(A2, ctx({ srs: piled(12), rng: seeded(seed) })).some((x) => x.kind === "listen" || x.kind === "hear"), `seed ${seed}`).toBe(true);
  });

  it("with little due, teaches words the learner added, then goes over those coming up", () => {
    const srs = piled(5);
    const added = waiting(40, 50);
    const items = review({ srs, added });
    const taught = cardsOf(items);
    expect(taught).toEqual(added.slice(0, 4).map((f) => f.key));
    for (const k of taught) expect(items.findIndex((x) => x.kind !== "teach" && itemWords(x).includes(k))).toBeGreaterThan(items.findIndex((x) => x.kind === "teach" && x.key === k));
    const soon = { ...srs, ...Object.fromEntries(A1_KEYS.slice(60, 90).map((k, i) => [k, { box: 2, due: addDays(TODAY, 1 + i) }])) };
    const got = asked(review({ srs: soon }));
    expect(got.has(A1_KEYS[60])).toBe(true);
    expect(got.has(A1_KEYS[89])).toBe(false);
    // new ones take only the room old ones leave
    expect(cardsOf(review({ srs: piled(26), added })).length).toBe(2);
    expect(cardsOf(review({ srs: piled(30), added }))).toEqual([]);
  });

  it("asks only what is due when some of it did not load: nothing takes the place of words that wait", () => {
    const soon = Object.fromEntries(A1_KEYS.slice(60, 90).map((k) => [k, { box: 2, due: addDays(TODAY, 1) }]));
    const added = waiting(40, 50);
    const some = review({ srs: { ...piled(3), ...soon }, added, missing: true });
    expect([...asked(some)].sort()).toEqual(A1_KEYS.slice(0, 3).sort());
    expect(cardsOf(some)).toEqual([]);
    // words of full lessons never asked wait as well
    expect([...asked(review({ srs: soon, added, taught: waiting(100, 103), missing: true }))].sort()).toEqual(A1_KEYS.slice(100, 103).sort());
    // with nothing here to ask there is no review: the page says why, and offers to try again
    expect(review({ srs: soon, added, missing: true })).toEqual([]);
  });

  it("is worth opening after the first four words, and empty before any", () => {
    const four = Object.fromEntries(A1_KEYS.slice(0, 4).map((k) => [k, { box: 1, due: addDays(TODAY, 1) }]));
    for (let seed = 1; seed <= 10; seed++) expect(review({ srs: four, rng: seeded(seed) }).filter(isScored).length).toBeGreaterThanOrEqual(8);
    expect(review()).toEqual([]);
    // one word alone, and mistakes alone
    expect(review({ srs: { [A1_KEYS[0]]: { box: 0, due: TODAY } } }).filter(isScored).length).toBeGreaterThanOrEqual(1);
    expect(review({ mistakes: wrongOnes }).map((x) => x.kind)).toEqual(["exercise", "exercise", "exercise", "exercise"]);
  });

  it("needs no voice", () => {
    expect(review({ srs: piled(30), tts: false }).some((x) => x.kind === "listen" || x.kind === "hear")).toBe(false);
  });

  it("gives every question its own id", () => {
    const ids = review({ srs: piled(30), mistakes: wrongOnes }).map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("the voice of a question", () => {
  const ipa = courses.find((c) => c.goal === "phat-am")!;
  const british = courseWords(ipa);

  it("is British for what the pronunciation course taught, wherever it is asked", () => {
    const own = pack(ipa.slug, ipa.modules[0].lessons.find((l) => l.steps.some((s) => s.type === "vocab"))!.slug);
    expect(own.words.every((w) => w.gb)).toBe(true);
    for (const x of buildSession(own, ctx({ book: bookOf(own) }))) expect(itemVoice(x, own.british), x.kind).toBe("GB");
    const [w] = listsOf(british).flat();
    expect(itemVoice({ id: "m", kind: "meaning", word: w, key: "k", options: [], answer: 0 }, false)).toBe("GB");
    const [lesson] = Object.values(courseExercises(ipa));
    expect(lesson.gb).toBe(true);
    expect(itemVoice({ id: "e", kind: "exercise", key: "k", exercise: lesson.items[0], from: "", gb: true }, false)).toBe("GB");
  });

  it("is American for the rest, in a British lesson too", () => {
    const [w] = listsOf(courseWords(course("tieng-anh-a1"))).flat();
    expect(itemVoice({ id: "m", kind: "recall", word: w, key: "k", options: [], answer: 0, old: true }, true)).toBe("US");
    expect(itemVoice({ id: "e", kind: "exercise", key: "k", exercise: wrongOnes[0].exercise, from: "x" }, true)).toBe("US");
    // the lesson's own sentences go with the lesson
    expect(itemVoice({ id: "b", kind: "build", sentence: { en: "", vi: "" }, tiles: [] }, true)).toBe("GB");
    expect(itemVoice({ id: "b", kind: "build", sentence: { en: "", vi: "" }, tiles: [] }, false)).toBe("US");
  });
});
