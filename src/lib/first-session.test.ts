import { describe, expect, it } from "vitest";
import { WORD_PICS } from "@/content/word-pics";
import { getCourses } from "./content";
import { isScored, seeded, type Item, type PracticePack } from "./practice";
import { buildSession, sessionsBefore, type SessionContext } from "./practice-build";
import { buildPack, practiceParams } from "./practice-pack";
import { emptyState, suggestedGoal } from "./progress-core";
import { questsFor } from "./quests";

const TODAY = "2026-12-23";
const ctx = (over: Partial<SessionContext> = {}): SessionContext => ({ srs: {}, today: TODAY, seen: [], tts: true, stt: true, sessions: 0, rng: seeded(7), ...over });
const typed = (x: Item) => x.kind === "exercise" && (x.exercise.kind === "fill-blank" || x.exercise.kind === "correct");

describe("the first session of a lesson teaches before it tests", async () => {
  const courses = await getCourses();
  const packs = practiceParams(courses)
    .map(({ course, lesson }) => buildPack(courses.find((c) => c.slug === course)!, lesson, courses)!)
    .filter((p) => !p.review);
  const each = (over: Partial<SessionContext>, check: (items: Item[], p: PracticePack, name: string) => void) => {
    for (const p of packs) for (let seed = 1; seed <= 5; seed++) check(buildSession(p, ctx({ ...over, rng: seeded(seed) })), p, `${p.course}/${p.lesson} #${seed}`);
  };

  it("reads the real lessons", () => expect(packs.length).toBeGreaterThan(90));

  it("shows the lesson's grammar point once, before any of its exercises", () => {
    each({}, (items, _p, name) => {
      const tip = items.findIndex((x) => x.kind === "tip");
      const exercise = items.findIndex((x) => x.kind === "exercise");
      expect(tip, name).toBeGreaterThan(-1);
      expect(exercise, name).toBeGreaterThan(tip);
      expect(items.filter((x) => x.kind === "tip").length, name).toBe(1);
    });
  });

  it("asks no grammar to be typed: exercises are picked or put in order", () => {
    each({}, (items, _p, name) => expect(items.filter(typed).length, name).toBe(0));
    each({ tts: false, stt: false }, (items, _p, name) => expect(items.filter(typed).length, name).toBe(0));
  });

  it("is no longer for the grammar point it adds: at most sixteen screens", () => {
    each({}, (items, _p, name) => expect(items.length, name).toBeLessThanOrEqual(16));
  });

  it("from the second session on, brings typing back and shows the point only when asked", () => {
    let typing = 0;
    each({ sessions: 1 }, (items, _p, name) => {
      expect(items.some((x) => x.kind === "tip"), name).toBe(false);
      typing += items.filter(typed).length;
    });
    expect(typing).toBeGreaterThan(0);
  });

  it("the grammar point is a card to read, not a question", () => {
    const tip = buildSession(packs[0], ctx()).find((x) => x.kind === "tip")!;
    expect(isScored(tip)).toBe(false);
  });

  it("the first A1 lesson's point is am, is, are, short enough for one screen", () => {
    const p = packs.find((x) => x.lesson === "chao-hoi-va-gioi-thieu")!;
    expect(p.tip!.title).toContain("am, is, are");
    expect(p.tip!.points.length).toBeGreaterThanOrEqual(3);
    expect(p.tip!.points.join(" ")).toContain("**am**");
    expect(p.tip!.example).toEqual({ en: "Are you a teacher?", vi: "Bạn có phải là giáo viên không?" });
    expect(p.tip!.mistake).toMatchObject({ wrong: "I from Vietnam.", right: "I'm from Vietnam." });
  });
});

describe("how many sessions came before", () => {
  it("counts the lesson's sessions, and a lesson done in full as one", () => {
    const s = emptyState();
    expect(sessionsBefore(s, "a", "b")).toBe(0);
    expect(sessionsBefore({ ...s, practiced: { "a/b": { n: 2, best: 90, at: "", covered: false } } }, "a", "b")).toBe(2);
    expect(sessionsBefore({ ...s, lessons: { "a/b": { done: true, score: 90, completedAt: "" } } }, "a", "b")).toBe(1);
    expect(sessionsBefore({ ...s, practiced: { "a/other": { n: 2, best: 90, at: "", covered: false } } }, "a", "b")).toBe(0);
  });

  it("of a lesson learned part by part, its words are new until they were asked, whatever part came first", () => {
    const s = emptyState();
    const practiced = { "a/b": { n: 1, best: 90, at: "", covered: false } };
    const talked = { ...s, practiced, parts: { "a/b": ["talk", "heard:talk"] } };
    expect(sessionsBefore(talked, "a", "b", "words")).toBe(0);
    expect(sessionsBefore(talked, "a", "b", "read")).toBe(1);
    expect(sessionsBefore({ ...talked, parts: { "a/b": ["talk", "words"] } }, "a", "b", "words")).toBe(1);
    // practised before lessons had parts: that session asked its words
    expect(sessionsBefore({ ...s, practiced }, "a", "b", "words")).toBe(1);
    // its grammar was read in the full lesson
    expect(sessionsBefore({ ...talked, lessons: { "a/b": { done: true, score: 90, completedAt: "" } } }, "a", "b", "words")).toBe(1);
  });
});

describe("pictures for a beginner's words", async () => {
  const a1 = (await getCourses()).find((c) => c.slug === "tieng-anh-a1")!;
  const words = new Set(a1.modules.flatMap((m) => m.lessons).flatMap((l) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words : []))).map((w) => w.word.toLowerCase()));

  it("each is for a word A1 teaches, and most of the first chapter's words have one", () => {
    expect(Object.keys(WORD_PICS).filter((w) => !words.has(w))).toEqual([]);
    const pack = buildPack(a1, "chao-hoi-va-gioi-thieu")!;
    expect(pack.words.find((w) => w.w === "teacher")!.pic).toBe(WORD_PICS.teacher);
    expect(pack.words.filter((w) => w.pic).length).toBeGreaterThanOrEqual(5);
  });

  it("never gives two words of one lesson the same picture", () => {
    for (const { course, lesson } of practiceParams([a1])) {
      if (course !== a1.slug) continue;
      const pics = buildPack(a1, lesson)!.words.flatMap((w) => (w.pic ? [w.pic] : []));
      expect(new Set(pics).size, lesson).toBe(pics.length);
    }
  });

  it("stay in A1: the same spelling may mean something else higher up", async () => {
    for (const c of await getCourses()) {
      if (c.slug === a1.slug || c.status !== "open") continue;
      for (const { lesson } of practiceParams([c])) expect(buildPack(c, lesson)!.words.some((w) => w.pic), `${c.slug}/${lesson}`).toBe(false);
    }
  });
});

describe("a day that asks what it promises", () => {
  const stats = (sessions: number) => ({ day: TODAY, sessions, correct: 0, perfect: 0, combo: 0, words: 0 });

  it("suggests five minutes to a learner who never chose, as the home page says, and keeps a goal already set", () => {
    expect(suggestedGoal(emptyState())).toBe(5);
    expect(suggestedGoal({ ...emptyState(), dailyGoal: 15 })).toBe(15);
    // the end screen offers up to twenty minutes
    expect(suggestedGoal({ ...emptyState(), dailyGoal: 60 })).toBe(20);
  });

  it("leaves the stored goal alone: the farm's daily caps are counted from it", () => expect(emptyState().dailyGoal).toBe(10));

  it("one session finishes a quest, every day", () => {
    for (let d = 1; d <= 28; d++) {
      const day = `2027-02-${String(d).padStart(2, "0")}`;
      const none = questsFor(day, { ...stats(0), day }, 0, 5);
      const one = questsFor(day, { ...stats(1), day }, 3, 5);
      expect(none.filter((q) => q.progress >= q.target).length).toBe(0);
      // one quest about sessions is enough: a second would read as the same task twice
      expect(none.filter((q) => q.title.startsWith("Xong 1 lượt")).map((q) => q.title)).toEqual(["Xong 1 lượt luyện hoặc ôn"]);
      expect(one.filter((q) => q.progress >= q.target).map((q) => q.id)).toEqual(["session"]);
    }
  });
});
