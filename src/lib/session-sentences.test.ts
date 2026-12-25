import { describe, expect, it } from "vitest";
import { getCourses } from "./content";
import { seeded, sentenceOf, type Item, type PracticePack } from "./practice";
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
      [1, 2, 3, 4].flatMap((seed) => {
        const now = ctx(pack, seed);
        return [...twice(buildSession(pack, now)), ...(pack.parts ? twice(buildPart(pack, "drill", { ...now, rng: seeded(seed) })) : [])].map((s) => `${pack.course}/${pack.lesson}: ${s}`);
      }),
    );
    expect(found).toEqual([]);
  });

  it("still have one to build", () => {
    for (const pack of packs.filter((p) => p.parts)) expect(buildPart(pack, "drill", ctx(pack, 1)).some((x) => x.kind === "build"), pack.lesson).toBe(true);
  });
});
