import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { LESSON_PARTS } from "@/content/parts";
import { wordPicture } from "@/content/pictures/words";
import { OFTEN } from "@/content/in-text/often";
import { IN_TEXT, PHRASES } from "@/content/phrases";
import type { Course, Lesson } from "@/content/types";
import { packParts } from "./pack-parts";
import { buildPack } from "./practice-pack";
import { courseExercises, courseWords } from "./review-source";

const A1 = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
const A2 = COURSES.find((c) => c.slug === "tieng-anh-a2")!;
const B1 = COURSES.find((c) => c.slug === "tieng-anh-b1")!;
const B2 = COURSES.find((c) => c.slug === "tieng-anh-b2")!;
const C1 = COURSES.find((c) => c.slug === "tieng-anh-c1")!;
const lesson = A1.modules[0].lessons[0];
const parts = LESSON_PARTS[A1.slug][lesson.slug];
/** The same lesson, not learned part by part. */
const whole: Lesson = { ...lesson, parts: undefined };
const having = (l: Lesson) => ({ ...A1, modules: A1.modules.map((m, i) => (i ? m : { ...m, lessons: [l, ...m.lessons.slice(1)] })) });

describe("what a lesson's short sessions are made of", () => {
  const p = packParts(A1, lesson)!;
  const hear = p.hear!;

  it("is nothing for a lesson without them", () => {
    expect(packParts(A1, whole)).toBeUndefined();
  });

  it("goes by the names of its texts", () => {
    expect(p.names).toEqual({ talk: p.talk.scene.title, hear: hear.scene.title, read: p.read.title, own: p.own.title });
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
    expect(hear.scene.picture).toBeUndefined();
  });

  it("asks every question about the lines it belongs to, none left out", () => {
    expect(p.talk.asks.map((a) => [a.from, a.to, a.exercise.id])).toEqual([
      [0, 6, "a1-1-d3"],
      [6, 11, "a1-1-d1"],
      [6, 11, "a1-1-d2"],
    ]);
    expect(hear.asks.map((a) => [a.from, a.to, a.exercise.id])).toEqual([
      [0, 6, "a1-1-h1"],
      [6, 10, "a1-1-h2"],
    ]);
    expect(hear.scene).toMatchObject({ real: true, title: parts.hear!.title });
    expect(hear.scene.sound!.src).toMatch(/voa/);
  });

  it("has the five words from the bank, with their sound, meaning and example", () => {
    expect(p.extra.talk.map((w) => w.w)).toEqual(parts.words.talk ?? []);
    expect(p.extra.hear.map((w) => w.w)).toEqual(parts.words.hear ?? []);
    expect(p.extra.read.map((w) => w.w)).toEqual(parts.words.read);
    for (const w of [...p.extra.talk, ...p.extra.hear, ...p.extra.read]) expect([w.vi, w.ipa, w.ex].every(Boolean), w.w).toBe(true);
  });

  it("explains words that go together in one, and every such phrase stands in a text", () => {
    const texts = A1.modules.flatMap((m) => m.lessons).flatMap((l) => (l.parts ? packParts(A1, l)!.read.glossed.flat() : []));
    const tapped = new Map(texts.flatMap((x) => (x.vi ? [[x.t.toLowerCase(), x.vi] as const] : [])));
    expect(Object.keys(PHRASES).filter((phrase) => tapped.get(phrase) === undefined)).toEqual([]);
    expect(tapped.get("gets up")).toBe("thức dậy");
    // apart they would be "to look" and "to like"
    expect(tapped.has("look")).toBe(false);
  });

  const SMALL =
    "i i'm you you're he he's she she's it it's its we we're they they're my your his her our their me him us them this that these those is isn't are aren't am was were be do does don't doesn't did a an the and but or so of to in on at for from with by not no yes there have has had can can't";
  // taught in A1 with the grammar, or by the lessons of A2 themselves
  const SMALL_A2 = `${SMALL} when what where why how who as a.m been will won't they'll we'll i'll you'll i've we've hasn't haven't didn't weren't wasn't couldn't can't i'd out goes shall going`.replace("a.m", "m");
  it.each([
    [A1, SMALL],
    [A2, SMALL_A2],
    [B1, SMALL_A2],
    [B2, SMALL_A2],
    [C1, SMALL_A2],
  ])("says what every word of its texts means, but for names and the smallest words of the grammar: $slug", (course, words) => {
    const small = new Set(words.split(" "));
    const silent = course.modules
      .flatMap((m) => m.lessons)
      .filter((l) => l.parts)
      .flatMap((l) =>
        packParts(course, l)!
          .read.glossed.flat()
          .filter((x) => !x.vi)
          .flatMap((x) => x.t.replace(/\S+@\S+/g, "").match(/\p{L}+(?:['’-]\p{L}+)*/gu) ?? [])
          .filter((w) => !/^\p{Lu}/u.test(w) && !small.has(w.replace("’", "'")))
          .map((w) => `${l.slug}: ${w}`),
      );
    expect(silent).toEqual([]);
  });

  it("explains a word as its own text means it, where the course's meaning would mislead", () => {
    const lessons = new Map([A2, B1, B2, C1, COURSES.find((c) => c.slug === "phat-am-ipa")!].flatMap((c) => c.modules.flatMap((m) => m.lessons).map((l) => [l.slug, { c, l }] as const)));
    for (const [slug, meanings] of Object.entries(IN_TEXT)) {
      const { c, l } = lessons.get(slug)!;
      const pieces = packParts(c, l)!.read.glossed.flat();
      const tapped = new Map(pieces.flatMap((x) => (x.vi ? [[x.t.toLowerCase(), x.vi] as const] : [])));
      const silent = pieces.flatMap((x) => (x.vi ? [] : [x.t.toLowerCase()])).join(" ");
      for (const [words, vi] of Object.entries(meanings)) {
        if (vi) expect(tapped.get(words), `${slug}: ${words}`).toBe(vi);
        else expect(silent, `${slug}: ${words}`).toContain(words);
      }
    }
  });

  it("tells who reads at B2 and C1 what a word mostly says there, not the one thing it was taught for", () => {
    const tapped = (courses: Course[]) => new Map(courses.flatMap((c) => c.modules.flatMap((m) => m.lessons).flatMap((l) => (l.parts ? packParts(c, l)!.read.glossed.flat() : []))).flatMap((x) => (x.vi ? [[x.t.toLowerCase(), x.vi] as const] : [])));
    const high = tapped([B2, C1]);
    expect(Object.keys(OFTEN).filter((w) => !high.has(w))).toEqual([]);
    // the words of the levels below know the month
    expect(OFTEN.may).toBe("có thể, có lẽ");
    expect(tapped([A1, A2]).get("may")).not.toBe(OFTEN.may);
    for (const below of [A2, B1]) expect(tapped([below]).get("while"), below.level).not.toBe(OFTEN.while);
    // and none is there that these two levels teach themselves, but for two that they teach as other words: bản án, thành lập
    const taught = new Set([B2, C1].flatMap((c) => Object.values(courseWords(c).lessons).concat(Object.values(courseWords(c).topics)).flat().map((w) => w.w.toLowerCase())));
    expect(Object.keys(OFTEN).filter((w) => taught.has(w))).toEqual(["sentence", "found"]);
  });

  it("knows the words of the levels below", () => {
    const text = packParts(A2, A2.modules[0].lessons[0])!.read.glossed.flat();
    // "restaurant" is a word of A1, "arrive" one of A2
    expect(text.find((x) => x.t === "restaurant")?.vi).toBe("nhà hàng");
    expect(text.find((x) => x.t === "arrived")).toMatchObject({ w: "arrive", vi: "đến nơi" });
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
    expect(hear.message.exercise.meaning).toEqual({ en: parts.hear!.message.audioText, vi: parts.hear!.messageVi });
  });
});

describe("the drawing of a new word", () => {
  const lessons = A1.modules.flatMap((m) => m.lessons);
  const first = buildPack(A1, lesson.slug)!;

  it("comes with a word of the lesson that has one, all from one picture, and no emoji beside it", () => {
    const drawn = first.words.filter((w) => w.img);
    expect(drawn.length).toBeGreaterThan(5);
    for (const w of drawn) {
      expect(w.img, w.w).toEqual(wordPicture(A1.slug, lesson.slug, w.w));
      expect(w.pic, w.w).toBeUndefined();
    }
    for (const l of lessons.filter((l) => !l.review && !l.final)) {
      const { words, parts } = buildPack(A1, l.slug)!;
      const all = [...words, ...Object.values(parts?.extra ?? {}).flat()];
      expect(new Set(all.flatMap((w) => (w.img ? [w.img.src] : []))).size, l.slug).toBeLessThanOrEqual(1);
      // none is left out
      for (const w of all) expect(w.img ?? null, `${l.slug}: ${w.w}`).toEqual(wordPicture(A1.slug, l.slug, w.w));
    }
  });

  it("is there for every word that has an emoji; one that nothing shows plainly has neither", () => {
    const plain = lessons.filter((l) => !l.review && !l.final).flatMap((l) => buildPack(A1, l.slug)!.words.filter((w) => !w.img));
    expect(plain.map((w) => w.w)).toEqual(expect.arrayContaining(["because", "single", "anything"]));
    expect(plain.flatMap((w) => (w.pic ? [w.w] : []))).toEqual([]);
  });

  it("stays with its lesson: words from many lessons at once would fetch a picture for each", () => {
    const review = lessons.find((l) => l.review)!;
    expect(buildPack(A1, review.slug)!.words.some((w) => w.img)).toBe(false);
    expect(buildPack(A1, lessons[3].slug)!.earlier.some((w) => w.img)).toBe(false);
    const later = Object.values(courseWords(A1).lessons).flat();
    expect(later.some((w) => w.img)).toBe(false);
    // the emoji is there instead
    expect(later.find((w) => w.w === "bag")?.pic).toBe("👜");
  });
});
