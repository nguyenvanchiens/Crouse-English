import { describe, expect, it } from "vitest";
import { reorder } from "@/content/builders";
import type { LessonPart } from "@/content/types";
import { getCourses } from "./content";
import { coursePath, isCovered, studyStep } from "./learn-path";
import {
  buildable,
  distractors,
  grade,
  notHeard,
  isRetry,
  isScored,
  itemAudio,
  itemWords,
  retriesOf,
  seeded,
  sentenceTiles,
  sessionXp,
  silent,
  summarize,
  withAgain,
  type Answer,
  type Item,
  type Outcome,
  type PackOwn,
  type PackWord,
  type PracticePack,
} from "./practice";
import { NEW_PER_SESSION } from "./due";
import { buildSession, type SessionContext } from "./practice-build";
import { BUILD_LINES, buildPack, practiceParams } from "./practice-pack";
import {
  applyDailyGoal,
  applyFinishSession,
  applyQuestAwards,
  applyReviewWord,
  applyStudyTime,
  emptyState,
  parseState,
  practiceCard,
  vocabKey,
  type ProgressState,
  type SessionInput,
} from "./progress-core";
import { POINTS } from "./points";
import { questsFor } from "./quests";
import { asWhole } from "./test-whole";

const at = (day: string, h = 10) => new Date(`${day}T${String(h).padStart(2, "0")}:00:00`);

const PACK: PracticePack = {
  course: "tieng-anh-a1",
  courseTitle: "Tiếng Anh A1",
  level: "A1",
  lesson: "chao-hoi",
  title: "Chào hỏi",
  minutes: 25,
  review: false,
  british: false,
  words: [
    { w: "hello", ipa: "/heˈləʊ/", vi: "xin chào", ex: "Hello, I'm Lan.", exVi: "Xin chào, tôi là Lan." },
    { w: "name", ipa: "/neɪm/", vi: "tên", ex: "My name is Minh." },
    { w: "student", ipa: "/ˈstjuː.dənt/", vi: "sinh viên" },
    { w: "teacher", ipa: "/ˈtiː.tʃə/", vi: "giáo viên" },
    { w: "country", ipa: "/ˈkʌn.tri/", vi: "đất nước" },
    { w: "nice", ipa: "/naɪs/", vi: "vui, dễ chịu" },
    { w: "friend", ipa: "/frend/", vi: "bạn bè" },
  ],
  earlier: [
    { w: "apple", ipa: "/ˈæp.əl/", vi: "quả táo" },
    { w: "book", ipa: "/bʊk/", vi: "quyển sách" },
  ],
  sentences: [
    { en: "Nice to meet you.", vi: "Rất vui được gặp bạn." },
    { en: "Where are you from?", vi: "Bạn đến từ đâu?" },
    { en: "This is my friend.", vi: "Đây là bạn tôi." },
  ],
  speak: [{ en: "Nice to meet you.", vi: "Rất vui được gặp bạn." }],
  exercises: [
    { kind: "multiple-choice", id: "e1", prompt: "I ___ from Vietnam.", options: ["is", "am", "are"], answer: 1 },
    { kind: "fill-blank", id: "e2", prompt: "She ___ my teacher.", answers: ["is", "'s"] },
    { kind: "reorder", id: "e3", prompt: "Sắp xếp", words: ["Where", "are", "you", "from?"] },
    { kind: "listen-choose", id: "e4", audioText: "Are you a student?", options: ["Bạn là sinh viên?", "Bạn là giáo viên?"], answer: 0 },
    { kind: "correct", id: "e5", wrong: "My sister a student.", answers: ["My sister is a student."] },
    { kind: "correct", id: "e6", wrong: "Tom are my teacher.", answers: ["Tom is my teacher."] },
  ],
  next: null,
};

const ctx = (over: Partial<SessionContext> = {}): SessionContext => ({
  srs: {},
  today: "2026-12-23",
  seen: [],
  tts: true,
  stt: true,
  // the lesson has been practised before: what its first session does is in first-session.test.ts
  sessions: 1,
  rng: seeded(7),
  ...over,
});

const key = (w: string) => vocabKey("tieng-anh-a1", w);

describe("a quick-practice session", () => {
  it("teaches each new word on a card before asking it, at most four", () => {
    const items = buildSession(PACK, ctx());
    const taught = items.filter((x) => x.kind === "teach");
    expect(taught.length).toBe(NEW_PER_SESSION);
    for (const t of taught) {
      if (t.kind !== "teach") continue;
      const at = items.indexOf(t);
      const asked = items.findIndex((x) => "key" in x && x.key === t.key && x.kind !== "teach");
      expect(asked).toBeGreaterThan(at);
    }
  });

  it("mixes the kinds: pairs, exercises, a sentence to build, a word to spell, a sentence to say", () => {
    const kinds = new Set(buildSession(PACK, ctx()).map((x) => x.kind));
    for (const k of ["teach", "meaning", "recall", "listen", "pairs", "exercise", "build", "spell", "speak"]) expect(kinds.has(k as Item["kind"])).toBe(true);
  });

  it("asks about 9 to 14 things", () => {
    for (let seed = 1; seed < 30; seed++) {
      const n = buildSession(PACK, ctx({ rng: seeded(seed) })).filter(isScored).length;
      expect(n).toBeGreaterThanOrEqual(9);
      expect(n).toBeLessThanOrEqual(14);
    }
  });

  it("needs no voice and no microphone when the device has neither", () => {
    const items = buildSession(PACK, ctx({ tts: false, stt: false }));
    expect(items.some((x) => x.kind === "listen" || x.kind === "speak")).toBe(false);
    expect(items.some((x) => x.kind === "exercise" && x.exercise.kind === "listen-choose")).toBe(false);
  });

  it("teaches nothing once the words are known, and brings back earlier words that are due", () => {
    const srs = Object.fromEntries(PACK.words.map((w) => [key(w.w), { box: 2, due: "2026-12-30" }]));
    srs[key("apple")] = { box: 1, due: "2026-12-22" };
    const items = buildSession(PACK, ctx({ srs }));
    expect(items.some((x) => x.kind === "teach")).toBe(false);
    expect(items.some((x) => "key" in x && x.key === key("apple"))).toBe(true);
    // a word not due yet is not brought back from an earlier lesson
    expect(items.some((x) => "key" in x && x.key === key("book"))).toBe(false);
  });

  it("puts exercises not met before first, and never two sentences to correct", () => {
    for (let seed = 1; seed < 20; seed++) {
      const items = buildSession(PACK, ctx({ rng: seeded(seed), seen: ["e1", "e2", "e3"] }));
      const ex = items.flatMap((x) => (x.kind === "exercise" ? [x.exercise] : []));
      expect(ex.filter((x) => x.kind === "correct").length).toBeLessThanOrEqual(1);
      expect(ex[0] && ["e4", "e5", "e6"].includes(ex[0].id)).toBe(true);
    }
  });

  it("gives every choice its right answer once, among different options", () => {
    for (let seed = 1; seed < 30; seed++) {
      for (const x of buildSession(PACK, ctx({ rng: seeded(seed) }))) {
        if (x.kind !== "meaning" && x.kind !== "recall" && x.kind !== "listen") continue;
        expect(new Set(x.options).size).toBe(x.options.length);
        expect(x.options[x.answer]).toBe(x.kind === "meaning" ? x.word.vi : x.word.w);
        expect(x.options.length).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("builds a sentence from all its words, with a few wrong tiles", () => {
    const b = buildSession(PACK, ctx()).find((x) => x.kind === "build");
    expect(b?.kind).toBe("build");
    if (b?.kind !== "build") return;
    const right = sentenceTiles(b.sentence.en);
    for (const t of right) expect(b.tiles).toContain(t);
    expect(b.tiles.length).toBeGreaterThan(right.length);
    expect(grade(b, { kind: "tiles", words: right }).ok).toBe(true);
    expect(grade(b, { kind: "tiles", words: [...right].reverse() }).ok).toBe(false);
  });
});

describe("checking answers", () => {
  it("takes a request with its please at either end", () => {
    const built = (en: string, words: string) => grade({ id: "b", kind: "build", sentence: { en, vi: "" }, tiles: [] }, { kind: "tiles", words: words.split(" ") }).ok;
    expect(built("Please close the door.", "please close the door")).toBe(true);
    expect(built("Please close the door.", "close the door please")).toBe(true);
    expect(built("Can I have some water, please?", "please can I have some water")).toBe(true);
    expect(built("Open your mouth, please.", "please open your mouth")).toBe(true);
    // not where nothing is asked to be done
    expect(built("A cup of coffee, please.", "a cup of coffee please")).toBe(true);
    expect(built("A cup of coffee, please.", "please a cup of coffee")).toBe(false);
    expect(built("Where is the toilet, please?", "please where is the toilet")).toBe(false);
    expect(built("Please close the door.", "close please the door")).toBe(false);
  });

  it("takes a sentence with its time or its place at either end, as Vietnamese says it first", () => {
    const built = (en: string, words: string) => grade({ id: "b", kind: "build", sentence: { en, vi: "" }, tiles: [] }, { kind: "tiles", words: words.split(" ") }).ok;
    const pairs: [string, string][] = [
      ["I was at home last weekend.", "last weekend I was at home"],
      ["Last weekend we were at the zoo.", "we were at the zoo last weekend"],
      ["I'm going to the airport tomorrow morning.", "tomorrow morning I'm going to the airport"],
      ["I'm studying English at the moment.", "at the moment I'm studying English"],
      ["We're having lunch now.", "now we're having lunch"],
      ["I walk to work every day.", "every day I walk to work"],
      ["I go to the gym twice a week.", "twice a week I go to the gym"],
      ["I read the news in the morning.", "in the morning I read the news"],
      ["I get up at six o'clock.", "at six o'clock I get up"],
      ["On Sundays I visit my parents.", "I visit my parents on Sundays"],
      ["There is a big table in my kitchen.", "in my kitchen there is a big table"],
      ["There are two beds in the room.", "in the room there are two beds"],
      ["There isn't a lift in my building.", "in my building there isn't a lift"],
    ];
    for (const [en, other] of pairs) {
      expect(built(en, other), other).toBe(true);
      expect(built(en, en.replace(/[.,]/g, "")), en).toBe(true);
    }
    // a wrong order is still wrong
    expect(built("I was at home last weekend.", "last weekend was I at home")).toBe(false);
    expect(built("I was at home last weekend.", "I last weekend was at home")).toBe(false);
    expect(built("There is a big table in my kitchen.", "in my kitchen a big table there is")).toBe(false);
    // nor is a question turned round, nor a place without "there is"
    expect(built("Were you at home last weekend?", "last weekend were you at home")).toBe(false);
    expect(built("My keys are in the kitchen.", "in the kitchen my keys are")).toBe(false);
    // what only looks like a time stays where it is
    expect(built("Now is a good time.", "is a good time now")).toBe(false);
  });

  it("moves no word out of the half of the sentence it belongs to", () => {
    const built = (en: string, words: string) => grade({ id: "b", kind: "build", sentence: { en, vi: "" }, tiles: [] }, { kind: "tiles", words: words.split(" ") }).ok;
    expect(built("Please turn on the light, it's dark tonight.", "turn on the light it's dark tonight please")).toBe(false);
    expect(built("Please find attached the updated price list.", "find attached the updated price list please")).toBe(false);
    expect(built("There's coffee in the cupboard, too.", "in the cupboard too there's coffee")).toBe(false);
    expect(built("I'm sorry, she isn't available right now.", "right now I'm sorry she isn't available")).toBe(false);
    // next week goes with seeing, tonight with calling
    expect(built("I'm looking forward to seeing you next week.", "next week I'm looking forward to seeing you")).toBe(false);
    expect(built("I promise to call you tonight.", "tonight I promise to call you")).toBe(false);
  });

  it("takes the other right orders a sentence carries", () => {
    const sentence = { en: "The food here is very good.", vi: "Đồ ăn ở đây rất ngon.", also: ["The food is very good here."] };
    const built = (words: string) => grade({ id: "b", kind: "build", sentence, tiles: [] }, { kind: "tiles", words: words.split(" ") });
    expect(built("the food is very good here").ok).toBe(true);
    expect(built("the food here is very good")).toMatchObject({ ok: true, answer: sentence.en });
    expect(built("the food is here very good").ok).toBe(false);
  });

  const items = buildSession(PACK, ctx());
  const pick = <K extends Item["kind"]>(k: K) => items.find((x) => x.kind === k) as Extract<Item, { kind: K }>;

  it("choices", () => {
    const m = pick("meaning");
    expect(grade(m, { kind: "choice", index: m.answer }).ok).toBe(true);
    expect(grade(m, { kind: "choice", index: (m.answer + 1) % m.options.length }).ok).toBe(false);
    expect(grade(m, { kind: "choice", index: (m.answer + 1) % m.options.length }).answer).toBe(m.word.vi);
  });

  it("a typed word ignores case and spaces", () => {
    const s = pick("spell");
    expect(grade(s, { kind: "text", value: `  ${s.word.w.toUpperCase()} ` }).ok).toBe(true);
    expect(grade(s, { kind: "text", value: "xyz" }).ok).toBe(false);
  });

  it("a word heard or spelled wrong is explained by its tip on how to say it; one without a tip, or asked by its meaning, is not", () => {
    const tip = "Nhớ giữ âm /t/ ở cuối, đừng nuốt mất.";
    const explained = (kind: "listen" | "hear" | "spell" | "meaning" | "recall", word: PackWord) => {
      const item: Item = kind === "spell" ? { id: "x", kind, word, key: key(word.w) } : { id: "x", kind, word, key: key(word.w), options: ["a", "b"], answer: 0 };
      const wrong: Answer = kind === "spell" ? { kind: "text", value: "studen" } : { kind: "choice", index: 1 };
      expect(grade(item, wrong).ok).toBe(false);
      return grade(item, wrong).explain;
    };
    const student = { ...PACK.words[2], tip };
    for (const kind of ["listen", "hear", "spell"] as const) {
      expect(explained(kind, student), kind).toBe(`Mẹo: ${tip}`);
      expect(explained(kind, PACK.words[2]), kind).toBeUndefined();
    }
    for (const kind of ["meaning", "recall"] as const) expect(explained(kind, student), kind).toBeUndefined();
  });

  it("a tip on the use of a word explains nothing to who misheard it", () => {
    const shown = (tip: string) => grade({ id: "x", kind: "listen", word: { ...PACK.words[2], tip }, key: "x", options: ["a", "b"], answer: 0 }, { kind: "choice", index: 1 }).explain;
    for (const tip of ["Miệng mở vừa như “e” tiếng Việt; không mở rộng như bad.", "Running gấp đôi chữ n.", "Đọc /kwɪt/ như “quýt” ngắn.", "Trọng âm ở âm tiết đầu: STAM-i-na."]) expect(shown(tip), tip).toBe(`Mẹo: ${tip}`);
    for (const tip of ["Đứng trước tính từ: very good. Rất thích thì nói I like it very much, không nói I very like it.", "Đi với for khi có người hoặc vật được đợi: wait for the bus.", "Haggle over / about + thứ đang mặc cả.", "Luôn ở dạng số nhiều khi chỉ cái kính đeo mắt."]) expect(shown(tip), tip).toBeUndefined();
  });

  it("a spoken sentence passes with most of its words heard", () => {
    const sp = pick("speak");
    expect(grade(sp, { kind: "speech", heard: "nice to meet you" }).ok).toBe(true);
    expect(grade(sp, { kind: "speech", heard: "nice" }).ok).toBe(false);
  });

  it("names the words of a spoken sentence that were not made out, also where it was good enough", () => {
    const said = (heard: string) => notHeard(grade({ id: "x", kind: "speak", sentence: { en: "My cousin lives in Hue, near the river.", vi: "" } }, { kind: "speech", heard }));
    expect(said("my cousin lives in hue near the river")).toEqual([]);
    expect(said("my cosy lives in hue near the liver")).toEqual(["cousin", "river"]);
    expect(notHeard(grade(pick("meaning"), { kind: "choice", index: 0 }))).toEqual([]);
  });

  it("the lesson's exercises, each its own way", () => {
    const ex = (id: string): Item => ({ id, kind: "exercise", exercise: PACK.exercises.find((x) => x.id === id)!, key: `tieng-anh-a1/${id}` });
    expect(grade(ex("e1"), { kind: "choice", index: 1 }).ok).toBe(true);
    expect(grade(ex("e2"), { kind: "text", value: "is" }).ok).toBe(true);
    expect(grade(ex("e3"), { kind: "tiles", words: ["where", "are", "you", "from"] }).ok).toBe(true);
    expect(grade(ex("e5"), { kind: "text", value: "My sister is a student" }).ok).toBe(true);
    expect(grade(ex("e5"), { kind: "text", value: "My sister a student." }).ok).toBe(false);
  });

  it("takes the second right order of a sentence, and no other", () => {
    const x: Item = { id: "o", kind: "exercise", key: "c/o", exercise: reorder("o", "Chocolate melts if you leave it in the sun.", undefined, ["If you leave chocolate in the sun, it melts."]) };
    const put = (en: string) => grade(x, { kind: "tiles", words: en.split(" ") }).ok;
    expect(put("Chocolate melts if you leave it in the sun.")).toBe(true);
    expect(put("if you leave chocolate in the sun it melts")).toBe(true);
    expect(put("it melts if you leave chocolate in the sun")).toBe(false);
    // what is shown as the answer stays the first
    expect(grade(x, { kind: "tiles", words: [] }).answer).toBe("Chocolate melts if you leave it in the sun.");
  });

  it("a wrong item comes back with the same right answer", () => {
    const r = pick("recall");
    const [again, ...more] = retriesOf(r, { kind: "choice", index: -1 }, seeded(3));
    expect(more).toEqual([]);
    expect(again.id).not.toBe(r.id);
    expect(isRetry(again) && !isRetry(r)).toBe(true);
    if (again.kind !== "recall") throw new Error();
    expect(again.options[again.answer]).toBe(r.options[r.answer]);
  });

  it("what comes back waits at the end of the session, but before the sentences about oneself that a first one ends with", () => {
    const own: PackOwn = { title: "", ask: [], write: { frames: [] }, check: ["", ""] };
    const [asked, other, last] = [pick("recall"), pick("spell"), { ...pick("spell"), id: "last" }];
    const [again] = retriesOf(asked, { kind: "choice", index: -1 }, seeded(3));
    const [second] = retriesOf(other, { kind: "text", value: "" }, seeded(3));
    expect(withAgain([asked, other, last], 0, [again])).toEqual([asked, other, last, again]);

    const tell: Item = { id: "tell-1", kind: "tell", own, only: [0] };
    const frame: Item = { id: "frame-1", kind: "frame", n: 0, frame: { before: "I'm", after: ".", vi: "", sample: "Minh", help: [] }, own, only: [0] };
    const queue = withAgain([asked, other, frame, tell], 0, [again]);
    expect(queue).toEqual([asked, other, again, frame, tell]);
    // a second one after the first
    expect(withAgain(queue, 1, [second])).toEqual([asked, other, again, second, frame, tell]);
    // in a lesson's last part, where all the sentences are written, they are no end of their own
    const whole: Item = { id: "tell-1", kind: "tell", own };
    expect(withAgain([asked, whole], 0, [again])).toEqual([asked, whole, again]);
  });

  it("a word heard asks for its meaning once it is known a little, and both can be asked without the sound", () => {
    const w = PACK.words[0];
    const beside = PACK.words.slice(1, 4);
    const hear: Item = { id: "hear-1", kind: "hear", word: w, key: key(w.w), options: [w.vi, ...beside.map((x) => x.vi)], answer: 0, old: true };
    expect(itemAudio(hear)).toBe(w.w);
    expect(itemWords(hear)).toEqual([key(w.w)]);
    expect(grade(hear, { kind: "choice", index: 0 })).toMatchObject({ ok: true, answer: w.vi, say: w.w });
    expect(grade(hear, { kind: "choice", index: 1 }).ok).toBe(false);
    const [again] = retriesOf(hear, { kind: "choice", index: 1 }, seeded(3));
    expect(again).toMatchObject({ kind: "hear", key: key(w.w) });

    // the same question, read instead of heard: its options still hold the right answer
    expect(silent(hear)).toEqual({ ...hear, kind: "meaning" });
    const listen: Item = { id: "listen-1", kind: "listen", word: w, key: key(w.w), options: [w.w, ...beside.map((x) => x.w)], answer: 0 };
    expect(silent(listen)).toEqual({ ...listen, kind: "recall" });
    // an exercise that is nothing without its sound is put aside, the rest stay as they are
    const ex = (id: string): Item => ({ id, kind: "exercise", exercise: PACK.exercises.find((x) => x.id === id)!, key: `tieng-anh-a1/${id}` });
    expect(silent(ex("e4"))).toBeNull();
    for (const x of [ex("e1"), pick("recall"), pick("spell"), pick("pairs")]) expect(silent(x)).toBe(x);
  });

  it("a sentence not said clearly is not asked again", () => {
    expect(retriesOf(pick("speak"), { kind: "speech", heard: "" }, seeded(3))).toEqual([]);
  });

  it("wrong options never repeat the right one", () => {
    const d = distractors("xin chào", ["Xin chào!", "tên", "tên", "bạn bè"], 3, seeded(1));
    expect(d).toEqual(expect.arrayContaining(["tên", "bạn bè"]));
    expect(d.length).toBe(2);
  });

  it("only plain short sentences make tile puzzles", () => {
    expect(buildable("Nice to meet you.")).toBe(true);
    expect(buildable("H-U-O-N-G. Huong.")).toBe(false);
    expect(buildable("Hi!")).toBe(false);
    expect(buildable("I was born in 1998.")).toBe(false);
    expect(buildable("Hello! Are you a new student?")).toBe(false);
  });
});

describe("matching pairs", () => {
  const words = PACK.words.slice(0, 5);
  const board: Item = { id: "pairs-9", kind: "pairs", pairs: words.map((w) => ({ key: key(w.w), word: w })) };
  const mixed: Answer = { kind: "pairs", missed: [key("name"), key("country")] };

  it("one slip counts against the word mixed up, not the whole board", () => {
    const g = grade(board, mixed);
    expect(g.ok).toBe(false);
    expect(g.missed?.map((w) => w.w)).toEqual(["name", "country"]);
    const s = summarize([{ item: board, ok: false, retry: false, missed: [key("name")] }]);
    expect(s.words).toEqual(words.map((w) => ({ key: key(w.w), ok: w.w !== "name" })));
    expect(s.firstTry).toBe(0);
  });

  it("a clean board is right, and nothing on it comes back", () => {
    const clean: Answer = { kind: "pairs", missed: [] };
    expect(grade(board, clean)).toMatchObject({ ok: true });
    expect(retriesOf(board, clean, seeded(1))).toEqual([]);
  });

  it("each word mixed up is asked once more at the end, among the board's own meanings", () => {
    const again = retriesOf(board, mixed, seeded(4));
    expect(again.map((x) => (x.kind === "meaning" ? x.word.w : x.kind))).toEqual(["name", "country"]);
    expect(new Set(again.map((x) => x.id)).size).toBe(2);
    for (const x of again) {
      if (x.kind !== "meaning") throw new Error();
      expect(isRetry(x)).toBe(true);
      expect(x.options[x.answer]).toBe(x.word.vi);
      expect(x.options.length).toBe(4);
      expect(x.options.every((o) => words.some((w) => w.vi === o))).toBe(true);
    }
  });

  it("the second try does not wipe out the first: the word still goes back to the start of the review", () => {
    const [name] = retriesOf(board, mixed, seeded(4));
    const s = summarize([
      { item: board, ok: false, retry: false, missed: [key("name")] },
      { item: name, ok: true, retry: true },
    ]);
    expect(s.words.find((w) => w.key === key("name"))).toEqual({ key: key("name"), ok: false });
  });
});

describe("a session's summary", () => {
  const word = (k: string, ok: boolean, retry = false): Outcome => ({
    item: { id: k, kind: "spell", word: { w: k, ipa: "", vi: "" }, key: k },
    ok,
    retry,
  });

  it("counts first tries, the best run and each word's result", () => {
    const s = summarize([word("a", true), word("b", false), word("c", true), word("d", true), word("b", true, true), word("a", true)]);
    expect(s.scored).toBe(5);
    expect(s.firstTry).toBe(4);
    expect(s.accuracy).toBe(80);
    expect(s.bestCombo).toBe(4);
    expect(s.words).toEqual(expect.arrayContaining([{ key: "a", ok: true }, { key: "b", ok: false }]));
    expect(sessionXp(s)).toBe(10);
    expect(sessionXp(summarize([word("a", true)]))).toBe(15);
  });
});

describe("the real lessons' packs", async () => {
  const courses = await getCourses();
  const a1 = courses.find((c) => c.slug === "tieng-anh-a1")!;

  it("every lesson but the final tests has a practice page", () => {
    const params = practiceParams(courses);
    expect(params.length).toBeGreaterThan(80);
    for (const c of courses) {
      for (const m of c.modules) for (const l of m.lessons) if (l.final) expect(params).not.toContainEqual({ course: c.slug, lesson: l.slug });
      // every other lesson of an open course has one: the path and the course page link to it
      if (c.status === "open") for (const m of c.modules) for (const l of m.lessons) if (!l.final) expect(params).toContainEqual({ course: c.slug, lesson: l.slug });
    }
  });

  it("the first A1 lesson gives words with examples, sentences to build and its exercises", () => {
    const p = buildPack(a1, "chao-hoi-va-gioi-thieu")!;
    expect(p.words.map((w) => w.w)).toContain("hello");
    expect(p.words.every((w) => w.vi && w.ipa)).toBe(true);
    expect(p.sentences.length).toBeGreaterThan(5);
    expect(p.sentences.every((s) => buildable(s.en) && s.vi)).toBe(true);
    expect(p.exercises.length).toBeGreaterThan(8);
    expect(p.earlier).toEqual([]);
    expect(p.next?.slug).toBeTruthy();
  });

  it("asks no sentence to be built whose meaning alone does not say all of it", () => {
    const line = "It's six pounds fifty.";
    const pack = (en: string) => {
      const lesson = a1.modules.flatMap((m) => m.lessons).find((l) => l.steps.some((s) => s.type === "dialogue" && s.lines.some((x) => x.en === en)))!;
      return buildPack(a1, lesson.slug)!;
    };
    expect(pack(line).sentences.map((s) => s.en)).not.toContain(line);
    // or its meaning says it here in other words than in the lesson
    expect(pack("They're forty dollars.").sentences).toContainEqual({ en: "They're forty dollars.", vi: "Chúng giá bốn mươi đô la." });
  });

  it("a lesson's own words bring their tips on how to say them, those of earlier lessons do not", () => {
    const a1 = courses.find((c) => c.slug === "tieng-anh-a1")!;
    const [one, two] = ["chao-hoi-va-gioi-thieu", "gia-dinh-va-do-vat"].map((slug) => buildPack(a1, slug)!);
    expect(one.words.find((w) => w.w === "student")!.tip).toBe("Nhớ giữ âm /t/ ở cuối, đừng nuốt mất.");
    // a word without a tip has no empty one
    expect(one.words.find((w) => w.w === "name")).not.toHaveProperty("tip");
    expect(two.earlier.find((w) => w.w === "student")).toBeDefined();
    expect(two.earlier.filter((w) => w.tip)).toEqual([]);
  });

  it("the table of built sentences names those of the packs, each with other orders of the same words", () => {
    const built = new Map(practiceParams(courses).flatMap(({ course, lesson }) => buildPack(courses.find((c) => c.slug === course)!, lesson, courses)!.sentences.map((s) => [s.en, s] as const)));
    const words = (s: string) => sentenceTiles(s).map((t) => t.toLowerCase()).sort();
    const missing: string[] = [];
    const wrong: string[] = [];
    for (const [en, x] of Object.entries(BUILD_LINES)) {
      if ("never" in x) {
        if (built.has(en)) wrong.push(`${en}: asked all the same`);
        continue;
      }
      const s = built.get(en);
      if (!s) {
        missing.push(en);
        continue;
      }
      if (x.vi) expect(s.vi).toBe(x.vi);
      expect(s.also).toEqual(x.also);
      for (const other of x.also ?? []) {
        // a word may be left over, none may be missing among the tiles but one that says "if"
        const spare = words(en);
        const more = words(other).filter((w) => {
          const i = spare.indexOf(w);
          if (i >= 0) spare.splice(i, 1);
          return i < 0;
        });
        if (more.some((w) => w !== "if")) wrong.push(`${en} / ${other}: ${more}`);
        const known = grade({ id: "b", kind: "build", sentence: { en, vi: "" }, tiles: [] }, { kind: "tiles", words: sentenceTiles(other) });
        if (known.ok) wrong.push(`${en} / ${other}: taken without the table`);
      }
    }
    expect(missing).toEqual([]);
    expect(wrong).toEqual([]);
  });

  it("no wrong tile completes another right sentence", () => {
    for (const { course, lesson } of practiceParams(courses)) {
      const p = buildPack(courses.find((c) => c.slug === course)!, lesson, courses)!;
      for (let seed = 1; seed <= 4; seed++) {
        const build = buildSession(p, ctx({ rng: seeded(seed) })).find((x) => x.kind === "build");
        if (build?.kind !== "build") continue;
        const own = sentenceTiles(build.sentence.en, new Set(p.names ?? [])).map((t) => t.toLowerCase());
        expect(build.tiles.filter((t) => ["o'clock", "years", "old", "if"].includes(t) && !own.includes(t)), build.sentence.en).toEqual([]);
      }
    }
  });

  it("a chapter review practises its chapter's words", () => {
    const review = a1.modules[0].lessons.find((l) => l.review)!;
    const p = buildPack(a1, review.slug)!;
    expect(p.review).toBe(true);
    expect(p.words.length).toBeGreaterThan(20);
    expect(p.exercises.length).toBeGreaterThan(5);
  });

  it("every pack builds a full session, on any device", () => {
    for (const { course, lesson } of practiceParams(courses)) {
      const p = buildPack(courses.find((c) => c.slug === course)!, lesson)!;
      for (const dev of [{ tts: true, stt: true }, { tts: false, stt: false }]) {
        const items = buildSession(p, ctx({ ...dev, rng: seeded(lesson.length) }));
        expect(items.filter(isScored).length, `${course}/${lesson}`).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it("knows the names that start its sentences, and lets a name keep its capital on a tile", () => {
    const names = new Set<string>();
    for (const { course, lesson } of practiceParams(courses)) {
      const p = buildPack(courses.find((c) => c.slug === course)!, lesson, courses)!;
      for (const n of p.names ?? []) names.add(n);
      // a build's wrong tiles are never a name written small
      for (let seed = 1; seed <= 3; seed++) {
        const build = buildSession(p, ctx({ rng: seeded(seed) })).find((x) => x.kind === "build");
        if (build?.kind !== "build") continue;
        const own = sentenceTiles(build.sentence.en, new Set(p.names ?? [])).map((t) => t.toLowerCase());
        const extra = build.tiles.filter((t) => !own.includes(t.toLowerCase()));
        expect(extra.filter((t) => names.has(t.toLowerCase()) || /^[A-Z]/.test(t)), `${course}/${lesson}`).toEqual([]);
      }
    }
    expect([...names]).toEqual(expect.arrayContaining(["lan", "tom", "hanoi", "english"]));
    for (const common of ["the", "we", "my", "she", "it", "do", "can", "you", "sorry", "this", "if"]) expect(names.has(common), common).toBe(false);
    expect(sentenceTiles("Tom is my teacher.", new Set(["tom"]))).toEqual(["Tom", "is", "my", "teacher"]);
    expect(sentenceTiles("Tom is my teacher.")).toEqual(["tom", "is", "my", "teacher"]);
    expect(sentenceTiles("Kate's bag is red.", new Set(["kate"]))[0]).toBe("Kate's");
    expect(sentenceTiles("OK, see you soon.")[0]).toBe("OK");
    expect(sentenceTiles("I am a student.")[0]).toBe("I");
  });

  it("a later lesson carries earlier words, not its own twice", () => {
    const p = buildPack(a1, "gia-dinh-cua-toi")!;
    expect(p.earlier.length).toBeGreaterThan(0);
    const own = new Set(p.words.map((w) => w.w.toLowerCase()));
    expect(p.earlier.some((w) => own.has(w.w.toLowerCase()))).toBe(false);
  });
});

describe("the path of lessons", async () => {
  const courses = (await getCourses()).filter((c) => c.status === "open");
  const [a1, b2] = ["a1", "b2"].map((l) => courses.find((c) => c.slug === `tieng-anh-${l}`)!);
  const first = a1.modules[0].lessons[0];
  const finish = (s: ProgressState, lesson: string, course = a1, part?: LessonPart) =>
    applyFinishSession(s, { course: course.slug, lesson, accuracy: 90, correct: 9, bestCombo: 4, words: [], xp: 10, ...(part ? { part, marks: [] } : {}) }, at("2026-12-23"));

  it("moves on after two sessions, or a lesson finished in full", () => {
    // a course whose lessons have no parts
    const whole = asWhole(b2);
    const path = courses.map((c) => (c === b2 ? whole : c));
    const [one, two] = whole.modules[0].lessons;
    let s = finish(emptyState(), one.slug, whole);
    expect(isCovered(s, whole, one)).toBe(false);
    expect(studyStep(path, s)).toMatchObject({ kind: "lesson", lesson: { slug: one.slug } });
    s = finish(s, one.slug, whole);
    expect(isCovered(s, whole, one)).toBe(true);
    expect(studyStep(path, s)).toMatchObject({ kind: "lesson", lesson: { slug: two.slug } });
    const full: ProgressState = { ...emptyState(), lessons: { [`${whole.slug}/${one.slug}`]: { done: true, score: 80, completedAt: "2026-12-20T00:00:00Z" } } };
    expect(isCovered(full, whole, one)).toBe(true);
  });

  it("goes through every part of a lesson that has them, though it is behind the learner after two", () => {
    let s = emptyState();
    const order: string[] = [];
    for (let n = 0; n < 5; n++) {
      const step = studyStep(courses, s)!;
      expect(step).toMatchObject({ kind: "lesson", lesson: { slug: first.slug } });
      const part = (step.kind === "lesson" && step.part) as LessonPart;
      order.push(part);
      s = finish(s, first.slug, a1, part);
      expect(isCovered(s, a1, first)).toBe(n >= 1);
    }
    expect(order).toEqual(["words", "talk", "hear", "read", "own"]);
    expect(studyStep(courses, s)).toMatchObject({ kind: "lesson", lesson: { slug: a1.modules[0].lessons[1].slug }, part: "words" });
  });

  it("draws the course as chapters, today's lesson marked", () => {
    const s = finish(emptyState(), first.slug);
    const path = coursePath(a1, s, first);
    expect(path[0].nodes[0].current).toBe(true);
    expect(path[0].nodes[0].practice).toBe(1);
    expect(path.flatMap((c) => c.nodes).filter((n) => n.current).length).toBe(1);
    expect(path.flatMap((c) => c.nodes).some((n) => n.kind === "review")).toBe(true);
    expect(path.flatMap((c) => c.nodes).some((n) => n.kind === "final")).toBe(true);
  });
});

describe("a finished session in the progress", () => {
  const input = (over: Partial<SessionInput> = {}): SessionInput => ({
    course: "tieng-anh-a1",
    lesson: "chao-hoi",
    accuracy: 100,
    correct: 12,
    bestCombo: 12,
    words: [
      { key: key("hello"), ok: true },
      { key: key("name"), ok: false },
    ],
    xp: 15,
    ...over,
  });

  it("is a day of study, joins the course and records the lesson's practice", () => {
    const s = applyFinishSession(emptyState(), input(), at("2026-12-23"));
    expect(s.streak).toEqual({ current: 1, lastDay: "2026-12-23" });
    expect(s.enrolled).toContain("tieng-anh-a1");
    expect(s.practiced["tieng-anh-a1/chao-hoi"]).toMatchObject({ n: 1, best: 100 });
    const again = applyFinishSession(s, input({ accuracy: 80 }), at("2026-12-23", 11));
    expect(again.practiced["tieng-anh-a1/chao-hoi"]).toMatchObject({ n: 2, best: 100 });
  });

  it("files each word in the spaced review", () => {
    const s = applyFinishSession(emptyState(), input(), at("2026-12-23"));
    expect(s.srs[key("hello")]).toEqual({ box: 1, due: "2026-12-24" });
    expect(s.srs[key("name")]).toEqual({ box: 0, due: "2026-12-24" });
  });

  it("does not move a word on twice in a day", () => {
    const srs = practiceCard({}, "w", true, "2026-12-23");
    expect(practiceCard(srs, "w", true, "2026-12-23")).toBe(srs);
    expect(practiceCard(srs, "w", true, "2026-12-24")).toEqual({ w: { box: 2, due: "2026-12-27" } });
    expect(practiceCard(srs, "w", false, "2026-12-23")).toEqual({ w: { box: 0, due: "2026-12-24" } });
  });

  it("pays its points up to the day's cap", () => {
    let s = emptyState();
    for (let i = 0; i < 8; i++) s = applyFinishSession(s, input(), at("2026-12-23", 8 + i));
    const fromSessions = s.points.log.filter((e) => e.reason === "Luyện nhanh").reduce((n, e) => n + e.amount, 0);
    expect(fromSessions).toBe(POINTS.sessionDailyCap);
    expect(s.daily).toMatchObject({ day: "2026-12-23", sessions: 8, correct: 96, perfect: 8, combo: 12 });
  });

  it("pays the day's quests once each", () => {
    let s = applyDailyGoal(emptyState(), 5);
    s = applyFinishSession(s, input(), at("2026-12-23"));
    s = applyFinishSession(s, input(), at("2026-12-23", 11));
    s = applyStudyTime(s, 300, at("2026-12-23", 12));
    const quests = questsFor("2026-12-23", s.daily, 5, 5);
    const done = quests.filter((q) => q.progress >= q.target);
    expect(done.map((q) => q.id)).toContain("goal");
    const paid = s.points.log.filter((e) => e.reason.startsWith("Nhiệm vụ")).length;
    expect(paid).toBe(done.length);
    const later = applyFinishSession(s, input(), at("2026-12-23", 13));
    expect(later.points.log.filter((e) => e.reason.startsWith("Nhiệm vụ")).length).toBe(questsFor("2026-12-23", later.daily, 5, 5).filter((q) => q.progress >= q.target).length);
  });

  it("starts the day's counts afresh the next day", () => {
    const s = applyFinishSession(emptyState(), input(), at("2026-12-23"));
    const t = applyFinishSession(s, input({ bestCombo: 3 }), at("2026-12-24"));
    expect(t.daily).toMatchObject({ day: "2026-12-24", sessions: 1, combo: 3 });
    expect(t.streak.current).toBe(2);
  });

  it("counts words remembered in the flashcard review too", () => {
    const s = applyReviewWord(emptyState(), key("hello"), true, at("2026-12-23"));
    expect(s.daily.words).toBe(1);
  });

  it("survives a reload", () => {
    const s = applyDailyGoal(applyFinishSession(emptyState(), input(), at("2026-12-23")), 15);
    const back = parseState(JSON.stringify(s));
    expect(back.practiced).toEqual(s.practiced);
    expect(back.daily).toEqual(s.daily);
    expect(back.goalChosen).toBe(true);
    expect(back.points.sessionToday).toEqual(s.points.sessionToday);
    const old = parseState(JSON.stringify({ version: 1, practiced: { x: { n: 0, best: 5, at: "bad" } }, daily: { day: "nope" } }));
    expect(old.practiced).toEqual({});
    expect(old.daily.sessions).toBe(0);
    expect(old.goalChosen).toBe(false);
  });
});

describe("the day's quests", () => {
  it("pays the goal quest at once when the goal is set below today's minutes, once a day", () => {
    const now = at("2026-12-23", 9);
    // seven minutes (one report holds at most five)
    let s = applyStudyTime(applyStudyTime({ ...emptyState(), dailyGoal: 10 }, 240, now), 180, now);
    const before = s.points.earned;
    s = applyQuestAwards(applyDailyGoal(s, 5), now);
    expect(s.points.earned - before).toBe(POINTS.quest);
    s = applyQuestAwards(applyDailyGoal(applyDailyGoal(s, 10), 5), now);
    expect(s.points.earned - before).toBe(POINTS.quest);
  });

  it("always ask for one session and the goal, plus another that changes with the day", () => {
    const days = ["2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"];
    const sets = days.map((d) => questsFor(d, { day: d, sessions: 0, correct: 0, perfect: 0, combo: 0, words: 0 }, 0, 10).map((q) => q.id));
    for (const ids of sets) {
      expect(ids.slice(0, 2)).toEqual(["session", "goal"]);
      expect(new Set(ids).size).toBe(3);
    }
    expect(new Set(sets.map((s) => s.join())).size).toBeGreaterThan(1);
  });

  it("asks for twenty words, about as many as a review: ten would be done half way through one", () => {
    const month = Array.from({ length: 28 }, (_, i) => `2027-02-${String(i + 1).padStart(2, "0")}`);
    const words = month.flatMap((day) => questsFor(day, { day, sessions: 1, correct: 0, perfect: 0, combo: 0, words: 10 }, 0, 10)).filter((q) => q.id === "words");
    expect(words.length).toBeGreaterThan(0);
    for (const q of words) expect(q).toMatchObject({ title: "Nhớ 20 từ khi luyện hoặc ôn", target: 20, progress: 10 });
  });
});
