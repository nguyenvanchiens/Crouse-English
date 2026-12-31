import { describe, expect, it } from "vitest";
import { COURSES } from "@/content";
import { LESSON_PARTS } from "@/content/parts";
import type { Exercise, Lesson } from "@/content/types";
import { cleanText, slipsIn } from "./slips";

/** "She work" -> "She works": the piece found, and what it should be. */
const seen = (text: string) => slipsIn(text).map((s) => `${s.was} -> ${s.better}`);

describe("what learners write wrong", () => {
  it.each([
    ["She work in a bank.", "She work -> She works"],
    ["My mother have two sisters.", "My mother have -> My mother has"],
    ["He don't like fish.", "He don't -> He doesn't"],
    ["We was at home.", "We was -> We were"],
    ["I didn't went to school.", "didn't went -> didn't go"],
    ["She can speaks English.", "can speaks -> can speak"],
    ["I have 25 years old.", "I have 25 years old -> I am 25 years old"],
    ["I am teacher.", "teacher -> a teacher"],
    ["I very like music.", "I very like -> I really like"],
    ["I enjoy to cook.", "enjoy to cook -> enjoy cooking"],
    ["I look forward to hear from you.", "look forward to hear -> look forward to hearing"],
    ["See you in Monday.", "in Monday -> on Monday"],
    ["I like listen music.", "like listen -> like listening"],
    ["Yesterday I go to the market.", "I go -> I went"],
    ["I have visited Hue last year.", "I have visited -> I visited"],
    ["I have lived here since five years.", "since five years -> for five years"],
    ["Although it was raining, but we went out.", "but -> "],
    ["Because it's rainy, so I take a taxi.", "so -> "],
    ["This phone is more cheaper.", "more cheaper -> cheaper"],
    ["I'm boring.", "I'm boring -> I'm bored"],
    ["I have many homeworks.", "homeworks -> homework"],
    ["One of my friend is a nurse.", "one of my friend -> one of my friends"],
    ["Where you live?", "Where you live -> Where do you live"],
    ["Could you tell me where is the bank?", "where is the bank -> where the bank … is"],
    ["It is an university.", "an university -> a university"],
    ["I go to home at six.", "go to home -> go home"],
    ["Can you call back me later?", "call back me -> call me back"],
    ["He is work now.", "is work -> null"],
  ])("%s", (text, slip) => {
    expect(seen(text).map((x) => x.toLowerCase())).toContain(slip.toLowerCase());
  });

  it("says where it stands, letter for letter, in a text with Vietnamese names", () => {
    const text = "Hải và Đức are my friends. My sister Hải work here. She work in Đà Nẵng.";
    const [slip] = slipsIn(text).filter((s) => s.rule === "third-s");
    expect(cleanText(text).slice(slip.from, slip.to)).toBe("She work");
    // the same name typed letter by letter
    expect(seen("I'm Hải.".normalize("NFD"))).toEqual([]);
  });

  it("asks for capitals, and for no more than that", () => {
    expect(seen("i live in hanoi.")).toEqual(["i -> I", "hanoi -> Hanoi"]);
    expect(seen("my name is Lan and i'm a student.")).toEqual(["my -> My", "i -> I"]);
    expect(seen("I get up at 6 a.m. and go to work.")).toEqual([]);
  });

  it("never speaks twice of the same words", () => {
    const slips = slipsIn("yesterday i go to the market and she don't went with me. She have 20 years old");
    for (const [i, s] of slips.entries()) if (i > 0) expect(s.from).toBeGreaterThanOrEqual(slips[i - 1].to);
    expect(slips.length).toBeGreaterThan(3);
  });
});

// ---- the whole of the site's own English ----
const LEVELS = COURSES.filter((c) => c.goal === "lo-trinh" && c.status === "open");
const lessons = LEVELS.flatMap((c) => c.modules.flatMap((m) => m.lessons.filter((l) => !l.review && !l.final).map((l) => ({ level: c.level, course: c.slug, l }))));
const exercisesOf = (l: Lesson): Exercise[] => l.steps.flatMap((s) => (s.type === "exercise" ? s.items : s.type === "reading" || s.type === "dialogue" ? (s.questions ?? []) : []));

/** English a teacher wrote: models, conversations, texts, examples, and the right sentences of the exercises. */
function rightEnglish(): string[] {
  const all = lessons.flatMap(({ course, l }) => {
    const parts = LESSON_PARTS[course]?.[l.slug];
    const own = parts?.own.write;
    return [
      ...l.steps.flatMap((s) =>
        s.type === "lecture"
          ? s.blocks.flatMap((b) => (b.kind === "example" ? [b.en] : []))
          : s.type === "vocab"
            ? s.words.map((w) => w.example)
            : s.type === "dialogue"
              ? s.lines.map((x) => x.en)
              : s.type === "reading"
                ? s.paragraphs
                : s.type === "speaking"
                  ? [...s.sentences.map((x) => x.text), ...(s.free ? [s.free.model] : [])]
                  : s.type === "task"
                    ? [s.model]
                    : [],
      ),
      ...exercisesOf(l).flatMap((e) => (e.kind === "correct" ? e.answers : e.kind === "listen-choose" ? [e.audioText] : e.kind === "fill-blank" ? e.answers.map((a) => e.prompt.replace(/(^|[.?!] )___/, (_, before) => before + a[0].toUpperCase() + a.slice(1)).replace("___", a).replace(/\s*\([^)]*\)\s*$/, "")) : [])),
      ...(own ? ("model" in own ? [own.model] : own.frames.flatMap((f) => [f.sample, ...f.help.map(([h]) => h)].map((x) => `${f.before} ${x}${f.after}`))) : []),
    ];
  });
  return [...all, ...LEVELS.flatMap((c) => (c.wordBank ?? []).flatMap((t) => t.words.map((w) => w.example)))];
}

describe("the English of the course itself", () => {
  /** wrong on purpose, and shown as such */
  const SHOWN_WRONG = ["I look forward to hear from you.", "unpossible", "unhonest"];

  it("is never called wrong", () => {
    const texts = rightEnglish();
    expect(texts.length).toBeGreaterThan(10_000);
    const alarms = texts.flatMap((text) => (SHOWN_WRONG.some((w) => text.includes(w)) ? [] : slipsIn(text).map((s) => `${s.rule}: «${s.was}» -> ${s.better} in: ${text.slice(Math.max(0, s.from - 40), s.to + 30)}`)));
    expect(alarms).toEqual([]);
  });

  it.each([
    ["A1", 0.7],
    ["A2", 0.7],
    ["B1", 0.55],
  ] as const)("has mistakes to put right that are found: of %s at least %d", (level, least) => {
    const wrong = lessons.filter((x) => x.level === level).flatMap(({ l }) => [...exercisesOf(l).flatMap((e) => (e.kind === "correct" ? [e.wrong] : [])), ...l.steps.flatMap((s) => (s.type === "lecture" ? s.blocks.flatMap((b) => (b.kind === "mistake" ? [b.wrong] : [])) : []))]);
    expect(wrong.length).toBeGreaterThan(100);
    const found = wrong.filter((w) => slipsIn(w).length > 0).length;
    expect(found / wrong.length).toBeGreaterThanOrEqual(least);
  });
});
