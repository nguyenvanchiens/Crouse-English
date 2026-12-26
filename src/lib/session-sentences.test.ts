import { describe, expect, it } from "vitest";
import { getCourses } from "./content";
import { PARTS } from "./part-marks";
import { buildable, seeded, sentenceOf, type Item, type PracticePack } from "./practice";
import { buildSession, type SessionContext } from "./practice-build";
import { buildPack, practiceParams } from "./practice-pack";
import { buildPart } from "./practice-parts";
import { normalize } from "./scoring";

/** The sentence a screen asks for, or says once it is answered. */
const sentence = (x: Item) => normalize((x.kind === "build" || x.kind === "speak" ? x.sentence.en : x.kind === "exercise" ? sentenceOf(x.exercise) : undefined) ?? "");

const courses = await getCourses();
const packs = practiceParams(courses).flatMap(({ course, lesson }) => buildPack(courses.find((c) => c.slug === course)!, lesson) ?? []);

describe("the sentences of one session", () => {
  const ctx = (pack: PracticePack, seed: number): SessionContext => ({ rng: seeded(seed), today: "2026-12-25", srs: {}, seen: [], sessions: seed % 2, tts: true, stt: true, words: pack.parts !== undefined });
  const twice = (items: Item[]) => {
    const all = items.map(sentence).filter((s) => s !== "");
    return all.filter((s, i) => all.indexOf(s) !== i);
  };

  it("are each asked once: one to put in order, to fill in or to correct is not there to build or to say too", () => {
    expect(packs.length).toBeGreaterThan(100);
    const found = packs.flatMap((pack) =>
      [1, 2, 3, 4, 5, 6, 7, 8].flatMap((seed) => {
        const now = ctx(pack, seed);
        const parts = pack.parts ? PARTS.filter((p) => p !== "words") : [];
        return [...twice(buildSession(pack, now)), ...parts.flatMap((p) => twice(buildPart(pack, p, { ...now, rng: seeded(seed) })))].map((s) => `${pack.course}/${pack.lesson}: ${s}`);
      }),
    );
    expect(found).toEqual([]);
  }, 60_000);

  it("are not those the card of the lesson's point has just shown whole", () => {
    const shown = packs.filter((p) => p.parts?.names.drill).flatMap((pack) =>
      [1, 2, 3, 4, 5, 6, 7, 8].flatMap((seed) => {
        const items = buildPart(pack, "drill", ctx(pack, seed));
        const card = items.find((x) => x.kind === "tip")!;
        const on = card.kind === "tip" ? [card.tip.example?.en, card.tip.mistake?.right].map((s) => normalize(s ?? "")).filter(Boolean) : [];
        const answers = items.flatMap((x) => (x.kind === "exercise" ? [sentence(x), ...(x.exercise.kind === "correct" ? x.exercise.answers.map(normalize) : [])] : [sentence(x)]));
        return on.filter((s) => answers.includes(s)).map((s) => `${pack.lesson}: ${s}`);
      }),
    );
    expect([...new Set(shown)]).toEqual([]);
  });

  it("are not asked twice by two exercises of a lesson either, where two have the same one", () => {
    const pack = packs.find((p) => p.lesson === "do-an-va-goi-mon")!;
    const found = Array.from({ length: 200 }, (_, seed) => twice(buildPart(pack, "read", ctx(pack, seed)))).flat();
    expect(found).toEqual([]);
  });

  it("have enough of them to build in a lesson learned part by part: three at least that none of its exercises asks for", () => {
    const few = packs.filter((p) => p.parts).flatMap((p) => {
      const asked = new Set(p.exercises.map((x) => normalize(sentenceOf(x) ?? "")));
      const own = p.sentences.filter((s) => buildable(s.en) && !asked.has(normalize(s.en)));
      return own.length < 3 ? [`${p.course}/${p.lesson}: ${own.map((s) => s.en).join(" ")}`] : [];
    });
    expect(few).toEqual([]);
  });

  it("still have one to build", () => {
    for (const pack of packs.filter((p) => p.parts)) expect(buildPart(pack, "drill", ctx(pack, 1)).some((x) => x.kind === "build"), pack.lesson).toBe(true);
  });
});
