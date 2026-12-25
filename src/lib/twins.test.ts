import { describe, expect, it } from "vitest";
import { TAUGHT_BEFORE } from "@/content/twins";
import { getCourses } from "./content";
import { wordsMet } from "./learn-path";
import { seeded } from "./practice";
import { buildSession } from "./practice-build";
import { buildPack } from "./practice-pack";
import { applyFinishSession, cardOf, emptyState, practiceCard, vocabKey, type SrsCard } from "./progress-core";

const TODAY = "2026-12-24";
const NOW = new Date(2026, 11, 24, 9);
const courses = await getCourses();
const A2 = courses.find((c) => c.slug === "tieng-anh-a2")!;
/** The A2 lesson with most words that A1 teaches, and those. */
const twins = new Set(TAUGHT_BEFORE[A2.slug]["tieng-anh-a1"]);
const lesson = A2.modules
  .flatMap((m) => m.lessons)
  .map((l) => ({ l, words: l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word) : [])) }))
  .sort((a, b) => b.words.filter((w) => twins.has(w)).length - a.words.filter((w) => twins.has(w)).length)[0];
const known = lesson.words.filter((w) => twins.has(w));
const rest = lesson.words.filter((w) => !twins.has(w));
const atA1 = (card: SrsCard) => Object.fromEntries(known.map((w) => [vocabKey("tieng-anh-a1", w), card]));
const far = { box: 3, due: "2027-02-01" };

describe("a word that A2 teaches again after A1", () => {
  it("has the card it got at A1, until it has its own", () => {
    const key = vocabKey(A2.slug, known[0]);
    expect(cardOf({}, key)).toBeUndefined();
    expect(cardOf(atA1(far), key)).toEqual(far);
    expect(cardOf({ ...atA1(far), [key]: { box: 0, due: TODAY } }, key)).toEqual({ box: 0, due: TODAY });
    // the same word in two courses, not listed: another meaning, or never met at A1
    expect(cardOf({ "tieng-anh-a1/book": far }, "tieng-anh-a2/book")).toBeUndefined();
  });

  it("the same for one that B1 teaches again after A2", () => {
    expect(cardOf({ "tieng-anh-a2/forget": far }, "tieng-anh-b1/forget")).toEqual(far);
    // bản báo cáo there, đưa tin here
    expect(cardOf({ "tieng-anh-a2/report": far }, "tieng-anh-b1/report")).toBeUndefined();
  });

  it("is asked in its lesson there, not taught, and counts as met", () => {
    expect(known.length).toBeGreaterThan(2);
    const pack = buildPack(A2, lesson.l.slug, courses)!;
    const cards = (srs: Record<string, SrsCard>) =>
      buildSession(pack, { srs, today: TODAY, tts: true, stt: false, seen: [], rng: seeded(1), sessions: 0 }).flatMap((x) => (x.kind === "teach" ? [x.word.w] : []));
    expect(cards({}).some((w) => twins.has(w))).toBe(true);
    // its words come in the order they are heard in its conversation
    expect(cards(atA1(far))).toEqual(pack.words.map((w) => w.w).filter((w) => rest.includes(w)).slice(0, 4));
    const met = (srs: Record<string, SrsCard>) => wordsMet({ ...emptyState(), srs }, A2, lesson.l).met;
    expect(met({})).toBe(0);
    expect(met(atA1(far))).toBe(known.length);
  });

  it("does not hold back a lesson whose other words were all met", () => {
    const own = lesson.words.map((w) => vocabKey(A2.slug, w));
    const session = { course: A2.slug, lesson: lesson.l.slug, accuracy: 90, correct: 9, bestCombo: 3, words: rest.map((w) => ({ key: vocabKey(A2.slug, w), ok: true })), lessonWords: own, xp: 10 };
    const twice = (srs: Record<string, SrsCard>) => applyFinishSession(applyFinishSession({ ...emptyState(), srs }, session, NOW), session, NOW).practiced[`${A2.slug}/${lesson.l.slug}`].covered;
    expect(twice({})).toBe(false);
    expect(twice(atA1(far))).toBe(true);
  });

  it("goes on from where it stood at A1: right on its day it moves on, before its day it stays", () => {
    const key = vocabKey(A2.slug, known[0]);
    expect(practiceCard(atA1({ box: 3, due: TODAY }), key, true, TODAY)[key].box).toBe(4);
    expect(practiceCard(atA1(far), key, true, TODAY)[key]).toBeUndefined();
    expect(practiceCard(atA1(far), key, false, TODAY)[key].box).toBe(0);
  });
});
