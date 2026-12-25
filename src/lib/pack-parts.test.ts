import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { LESSON_PARTS } from "@/content/parts";
import { PHRASES } from "@/content/phrases";
import type { Lesson } from "@/content/types";
import { packParts } from "./pack-parts";
import { buildPack } from "./practice-pack";
import { courseExercises } from "./review-source";

const A1 = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
const lesson = A1.modules[0].lessons[0];
const parts = LESSON_PARTS[A1.slug][lesson.slug];
/** The same lesson, not learned part by part. */
const whole: Lesson = { ...lesson, parts: undefined };
const having = (l: Lesson) => ({ ...A1, modules: A1.modules.map((m, i) => (i ? m : { ...m, lessons: [l, ...m.lessons.slice(1)] })) });

describe("what a lesson's short sessions are made of", () => {
  const p = packParts(A1, lesson)!;

  it("is nothing for a lesson without them", () => {
    expect(packParts(A1, whole)).toBeUndefined();
  });

  it("goes by the names of its texts", () => {
    expect(p.names).toEqual({ talk: p.talk.scene.title, hear: p.hear.scene.title, read: p.read.title, own: p.own.title });
  });

  it("has the conversation with its recording, a time for every line, the people by their short names", () => {
    const dialogue = lesson.steps.find((s) => s.type === "dialogue")!;
    expect(p.talk.scene.lines.map((l) => l.en)).toEqual(dialogue.lines.map((l) => l.en));
    expect(p.talk.scene.sound!.times).toHaveLength(dialogue.lines.length);
    expect(p.talk.scene.lines[0].who).toBe("Thầy Tom");
    expect(p.talk.scene.lines[1]).toMatchObject({ who: "Hương", b: true });
    expect(p.talk.scene.real).toBeUndefined();
    // the people of the passage are others
    expect(p.talk.scene.picture).toMatch(/^\/du-lieu\/tranh\/chao-hoi-va-gioi-thieu\./);
    expect(p.hear.scene.picture).toBeUndefined();
  });

  it("asks every question about the lines it belongs to, none left out", () => {
    expect(p.talk.asks.map((a) => [a.from, a.to, a.exercise.id])).toEqual([
      [0, 6, "a1-1-d3"],
      [6, 11, "a1-1-d1"],
      [6, 11, "a1-1-d2"],
    ]);
    expect(p.hear.asks.map((a) => [a.from, a.to, a.exercise.id])).toEqual([
      [0, 6, "a1-1-h1"],
      [6, 10, "a1-1-h2"],
    ]);
    expect(p.hear.scene).toMatchObject({ real: true, title: parts.hear.title });
    expect(p.hear.scene.sound!.src).toMatch(/voa/);
  });

  it("has the five words from the bank, with their sound, meaning and example", () => {
    expect(p.extra.hear.map((w) => w.w)).toEqual(parts.words.hear);
    expect(p.extra.read.map((w) => w.w)).toEqual(parts.words.read);
    for (const w of [...p.extra.hear, ...p.extra.read]) expect([w.vi, w.ipa, w.ex].every(Boolean), w.w).toBe(true);
  });

  it("explains words that go together in one, and every such phrase stands in a text", () => {
    const texts = A1.modules.flatMap((m) => m.lessons).flatMap((l) => (l.parts ? packParts(A1, l)!.read.glossed.flat() : []));
    const tapped = new Map(texts.flatMap((x) => (x.vi ? [[x.t.toLowerCase(), x.vi] as const] : [])));
    expect(Object.keys(PHRASES).filter((phrase) => tapped.get(phrase) === undefined)).toEqual([]);
    expect(tapped.get("gets up")).toBe("thức dậy");
    // apart they would be "to look" and "to like"
    expect(tapped.has("look")).toBe(false);
  });

  it("says what every word of its texts means, but for names and the smallest words of the grammar", () => {
    const small = new Set(
      "i i'm you you're he he's she she's it it's its we we're they they're my your his her our their me him us them this that these those is isn't are aren't am was were be do does don't doesn't did a an the and but or so of to in on at for from with by not no yes there have has had can can't".split(" "),
    );
    const silent = A1.modules
      .flatMap((m) => m.lessons)
      .filter((l) => l.parts)
      .flatMap((l) =>
        packParts(A1, l)!
          .read.glossed.flat()
          .filter((x) => !x.vi)
          .flatMap((x) => x.t.replace(/\S+@\S+/g, "").match(/\p{L}+(?:['’-]\p{L}+)*/gu) ?? [])
          .filter((w) => !/^\p{Lu}/u.test(w) && !small.has(w.replace("’", "'")))
          .map((w) => `${l.slug}: ${w}`),
      );
    expect(silent).toEqual([]);
  });

  it("lets the words of the reading text be tapped, its glossary among them", () => {
    const reading = lesson.steps.find((s) => s.type === "reading")!;
    expect(p.read.glossed.map((g) => g.map((x) => x.t).join(""))).toEqual(reading.paragraphs);
    const tapped = p.read.glossed.flat().flatMap((x) => (x.vi ? [x.t.toLowerCase()] : []));
    expect(tapped).toEqual(expect.arrayContaining(["member", "teacher", "nurse", "friendly"]));
  });

  it("puts the words said in the conversation before the lesson's others", () => {
    const said = p.talk.scene.lines.map((l) => l.en.toLowerCase()).join(" ");
    const words = buildPack(A1, lesson.slug)!.words.map((w) => w.w);
    const plain = buildPack(having(whole), lesson.slug)!.words.map((w) => w.w);
    expect([...words].sort()).toEqual([...plain].sort());
    const inTalk = words.map((w) => new RegExp(`\\b${w}\\b`, "i").test(said));
    expect(inTalk).toEqual([...inTalk].sort((a, b) => Number(b) - Number(a)));
    expect(inTalk.filter(Boolean).length).toBeGreaterThan(2);
    expect(words).not.toEqual(plain);
  });

  it("has its answers and its message among what can be asked again after a mistake", () => {
    const ids = courseExercises(A1)[lesson.slug].items.map((x) => x.id);
    expect(ids).toEqual(expect.arrayContaining(["a1-1-p1", "a1-1-p2", "a1-1-m1"]));
    expect(ids).not.toContain("a1-1-h1");
    expect(courseExercises(having(whole))[lesson.slug].items.map((x) => x.id)).not.toContain("a1-1-p1");
  });

  it("says what a message means once it was answered", () => {
    expect(p.hear.message.exercise.meaning).toEqual({ en: parts.hear.message.audioText, vi: parts.hear.messageVi });
  });
});
