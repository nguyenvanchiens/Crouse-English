import { describe, expect, it } from "vitest";
import { WORD_PICS } from "@/content/word-pics";
import { getCourses } from "./content";
import { isScored, seeded, type Item, type PracticePack } from "./practice";
import { buildSession, sessionsBefore, type SessionContext } from "./practice-build";
import { buildPack, practiceParams } from "./practice-pack";
import { courseWords } from "./review-source";
import { sessionSeconds } from "./practice-time";
import { emptyState, suggestedGoal } from "./progress-core";
import { questsFor } from "./quests";
import { normalize } from "./scoring";
import { wordBook } from "./word-book";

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

  it("is no longer for the grammar point it adds: at most sixteen screens, and three more where it ends with the learner's own sentences", () => {
    each({}, (items, p, name) => expect(items.length, name).toBeLessThanOrEqual(p.parts?.own.first ? 19 : 16));
  });

  it("asks nothing its lesson keeps for later, as an exercise or as a sentence to build; the sessions after it do", () => {
    const keeping = packs.filter((p) => p.exercises.some((x) => x.notFirst));
    expect(keeping.map((p) => p.lesson)).toContain("chao-hoi-va-gioi-thieu");
    for (const p of keeping) {
      const asked = (sessions: number) =>
        new Set(Array.from({ length: 40 }, (_, i) => buildSession(p, ctx({ sessions, rng: seeded(i + 1) }))).flat().flatMap((x) => (x.kind === "exercise" ? [x.exercise.id] : x.kind === "build" ? [normalize(x.sentence.en)] : [])));
      const [first, next] = [asked(0), asked(1)];
      for (const { id, meaning } of p.exercises.filter((x) => x.notFirst)) {
        expect([id, normalize(meaning?.en ?? "")].filter((x) => first.has(x)), p.lesson).toEqual([]);
        expect(next.has(id), id).toBe(true);
      }
      // enough is left to draw from, on a device without a voice as well
      const left = p.exercises.filter((x) => !x.notFirst && (x.kind === "multiple-choice" || x.kind === "reorder"));
      expect(left.length, p.lesson).toBeGreaterThanOrEqual(4);
    }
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

describe("the very first session of all: the first lesson's", async () => {
  const courses = await getCourses();
  const pack = buildPack(courses.find((c) => c.slug === "tieng-anh-a1")!, "chao-hoi-va-gioi-thieu", courses)!;
  /** `n` of them, a quarter on each kind of device: that can speak and listen, only one of these, or neither. */
  const sessions = (n: number, over: Partial<SessionContext> = {}) =>
    Array.from({ length: n }, (_, i) => buildSession(pack, ctx({ words: true, tts: i % 2 === 0, stt: i % 4 < 2, rng: seeded(i + 1), ...over })));
  const all = sessions(2000);
  const own = (x: Item) => x.kind === "frame" || x.kind === "tell";

  it("does not ask how a name is spelled, which it has not taught; the sessions after it do", () => {
    const spelling = (items: Item[]) =>
      items.some((x) => (x.kind === "exercise" && x.exercise.id === "a1-1-6") || (x.kind === "build" && /spell/i.test([x.sentence.en, ...x.tiles].join(" "))));
    expect(all.filter(spelling).length).toBe(0);
    expect(sessions(100, { sessions: 1 }).some(spelling)).toBe(true);
  });

  it("asks no word before showing it, but the where of Where are you from?, left over once the others stand", () => {
    const names = ["lan", "minh", "tom", "hoa", "vietnam", "hanoi", "japan"];
    /** The words of some texts, a plural as its singular. */
    const wordsOf = (texts: (string | undefined)[]) => (texts.join(" ").toLowerCase().match(/\p{L}+/gu) ?? []).map((w) => (w.length > 3 ? w.replace(/s$/, "") : w));
    const shown = (x: Item) => (x.kind === "teach" ? [x.word.w, x.word.ex] : x.kind === "tip" ? [...x.tip.points.slice(0, 3), x.tip.example?.en, x.tip.mistake?.right] : []);
    const asked = (x: Item) => {
      if (x.kind === "pairs") return x.pairs.map((p) => p.word.w);
      if (x.kind === "build") return [x.sentence.en];
      if (x.kind === "frame") return [x.frame.before, x.frame.after];
      if (x.kind !== "exercise") return isScored(x) && "word" in x ? [x.word.w] : [];
      const e = x.exercise;
      return e.kind === "multiple-choice" ? [e.prompt, ...e.options] : e.kind === "listen-choose" ? [e.audioText] : e.kind === "reorder" ? e.words : [];
    };
    const strange = new Set<string>();
    for (const items of all) {
      const met = new Set(names);
      for (const x of items) {
        for (const w of wordsOf(asked(x))) if (!met.has(w)) strange.add(w);
        for (const w of wordsOf(shown(x))) met.add(w);
      }
    }
    expect([...strange]).toEqual(["where"]);
  });

  it("ends with two sentences about oneself to finish, then to say: nothing of it is right or wrong", () => {
    for (const items of all) {
      const end = items.slice(-3);
      expect(end).toMatchObject([
        { kind: "frame", n: 0, frame: { before: "My name is" }, only: [0, 2] },
        { kind: "frame", n: 2, frame: { before: "I'm" }, only: [0, 2] },
        { kind: "tell", only: [0, 2] },
      ]);
      expect(end.some(isScored)).toBe(false);
      expect(items.filter(own).length).toBe(3);
      // each its own step of the bar at the top
      expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
    }
    // after the sentence to say, on the thousand devices that can listen
    expect(all.filter((items) => items.at(-4)!.kind === "speak").length).toBe(1000);
  });

  it("asks for them once: the next sessions do not, nor the first of who began with another part", () => {
    expect(sessions(100, { sessions: 1 }).flat().filter(own).length).toBe(0);
    expect(sessions(100, { seen: ["a1-1-d3"] }).flat().filter(own).length).toBe(0);
  });

  it("asks for them as well where old words wait, in place of what else it says and builds: five minutes stay five minutes", () => {
    const old = "bread: bánh mì, ship: con tàu, green: xanh lá, dog: con chó, seven: bảy, milk: sữa, chair: cái ghế, sun: mặt trời, fish: con cá, king: nhà vua, road: con đường, bird: con chim".split(", ").map((x) => {
      const [w, vi] = x.split(": ");
      return { word: { w, ipa: "", vi }, key: `phat-am-ipa/${w}` };
    });
    const book = wordBook([{ course: pack.course, lists: [pack.words] }, { course: "phat-am-ipa", lists: [old.map((x) => x.word)] }]);
    for (const n of [1, 3, 5, 7, 12]) {
      const some = old.slice(0, n);
      const due = sessions(80, { book, srs: Object.fromEntries(some.map((x) => [x.key, { box: 1, due: TODAY }])) });
      const never = sessions(80, { book, taught: some });
      for (const items of [...due, ...never]) {
        const words = items.flatMap((x) => (x.kind === "pairs" ? x.pairs.map((p) => p.key) : "key" in x ? [x.key] : []));
        expect(words.some((k) => k.startsWith("phat-am-ipa/"))).toBe(true);
        expect(items.slice(-3).filter(own).length, `${n} words`).toBe(3);
        expect(items.length).toBeLessThanOrEqual(19);
        expect(items.filter((x) => x.kind === "exercise").length).toBeGreaterThanOrEqual(2);
        expect(Math.round(sessionSeconds(items) / 60), `${n} words`).toBe(5);
      }
    }
  });

  it("takes the five minutes it promises", () => {
    const seconds = sessions(1000, { tts: true, stt: true }).map(sessionSeconds);
    expect(Math.min(...seconds)).toBeGreaterThanOrEqual(298);
    expect(Math.max(...seconds)).toBeLessThanOrEqual(312);
    // on a device that cannot listen there is one sentence less to say
    for (const items of all) expect(Math.round(sessionSeconds(items) / 60)).toBe(5);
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
  /** Each lesson with all the words it teaches, those of its conversation, listening and reading parts too. */
  const lessons = practiceParams([a1])
    .map(({ lesson }) => buildPack(a1, lesson)!)
    .filter((p) => !p.review)
    .map((p) => ({ lesson: p.lesson, words: [...p.words, ...p.parts!.extra.talk, ...p.parts!.extra.hear, ...p.parts!.extra.read] }));

  it("are drawings on the cards of its lesson, never the same for two of its words, eight or more in every lesson", () => {
    expect(lessons.length).toBe(22);
    for (const { lesson, words } of lessons) {
      const drawn = words.flatMap((w) => (w.img ? [w.img.at] : []));
      expect(new Set(drawn).size, lesson).toBe(drawn.length);
      expect(drawn.length, lesson).toBeGreaterThanOrEqual(8);
    }
  });

  it("are emojis once it is gone over: each is for a word A1 teaches, never the same for two words of one lesson", () => {
    const { lessons: taught, topics } = courseWords(a1);
    const pics = new Map([...Object.values(topics).flat(), ...Object.values(taught).flat()].map((w) => [w.w.toLowerCase(), w.pic]));
    for (const { lesson, words } of lessons) {
      const own = words.flatMap((w) => (WORD_PICS[w.w.toLowerCase()] ? [w.w.toLowerCase()] : []));
      expect(new Set(own.map((w) => WORD_PICS[w])).size, lesson).toBe(own.length);
      for (const w of own) expect(pics.get(w), `${lesson}: ${w}`).toBe(WORD_PICS[w]);
    }
    const all = new Set(lessons.flatMap((l) => l.words).map((w) => w.w.toLowerCase()));
    expect(Object.keys(WORD_PICS).filter((w) => !all.has(w))).toEqual([]);
  });

  it("stay in A1: the same spelling may mean something else higher up", async () => {
    for (const c of await getCourses()) {
      if (c.slug === a1.slug || c.status !== "open") continue;
      for (const { lesson } of practiceParams([c])) expect(buildPack(c, lesson)!.words.some((w) => w.pic || w.img), `${c.slug}/${lesson}`).toBe(false);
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
