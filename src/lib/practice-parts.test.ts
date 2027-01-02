import { describe, expect, it } from "vitest";
import type { LessonPart } from "@/content/types";
import { freshWords } from "./new-words";
import { clipsIn, drawingsIn, grade, heardWhole, isScored, itemWords, readsInstead, retriesOf, returnsAtOnce, seeded, silent, summarize, withAgain, type Item, type PackWord, type PracticePack, type Scene } from "./practice";
import { buildPart } from "./practice-parts";
import { END_SECONDS, PACES, secondsOf, SESSION_SECONDS, sessionSeconds } from "./practice-time";
import type { SessionContext } from "./practice-build";
import { vocabKey, type SrsCard } from "./progress-core";
import { wordBook, type KeyedWord } from "./word-book";

const word = (w: string, vi = `nghĩa ${w}`): PackWord => ({ w, ipa: `/${w}/`, vi, ex: `This is a ${w}.`, exVi: `Đây là ${w}.` });
const line = (who: string, en: string, b = false) => ({ who, en, vi: `(${en})`, ...(b ? { b: true as const } : {}) });
const sound = (n: number, each: number) => ({ src: "/du-lieu/nghe/x.mp3", bytes: 1000, times: Array.from({ length: n }, (_, i): [number, number] => [i * each, (i + 1) * each]) });
const talk: Scene = { title: "Ở quán", context: "Hai người bạn ở quán.", lines: Array.from({ length: 10 }, (_, i) => line(i % 2 ? "Nam" : "Mai", `Line number ${i} here.`, i % 2 === 1)), sound: sound(10, 4.5) };
const hear: Scene = { title: "Người thật", context: "Anna gọi điện.", lines: Array.from({ length: 6 }, (_, i) => line(i % 2 ? "Pete" : "Anna", `Real line ${i}.`)), sound: sound(6, 6), real: true };
const mc = (id: string) => ({ kind: "multiple-choice" as const, id, prompt: `Câu ${id}?`, options: ["a", "b", "c"], answer: 1 });
const reply = (id: string) => ({ kind: "listen-choose" as const, id, question: "Bạn đáp lại thế nào?", audioText: `Heard ${id}`, options: ["x", "y", "z"], answer: 2, explain: "vì vậy" });

const OWN = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel"];
const pack: PracticePack = {
  course: "c",
  courseTitle: "C",
  level: "A1",
  lesson: "l",
  title: "Bài L",
  minutes: 25,
  review: false,
  british: false,
  words: OWN.map((w) => word(w)),
  earlier: [],
  sentences: [{ en: "I am a student here.", vi: "Tôi là học viên ở đây." }],
  speak: [{ en: "I am a student.", vi: "Tôi là học viên." }],
  exercises: [
    ...["e1", "e2", "e3"].map(mc),
    ...["f1", "f2", "f3"].map((id) => ({ kind: "fill-blank" as const, id, prompt: "A ___.", answers: ["b"] })),
    { kind: "correct", id: "g1", wrong: "He are.", answers: ["He is."] },
  ],
  next: null,
  parts: {
    names: { talk: talk.title, hear: hear.title, read: "Bài đọc", own: "Lời của bạn" },
    extra: { talk: [], hear: [word("quebec"), word("romeo")], read: [word("sierra"), word("tango"), word("uniform")] },
    talk: { scene: talk, asks: [{ from: 0, to: 5, exercise: mc("d1") }, { from: 5, to: 10, exercise: mc("d2") }, { from: 5, to: 10, exercise: mc("d3") }], replies: ["p1", "p2", "p3"].map((id) => ({ exercise: reply(id), sound: { src: "/du-lieu/nghe/y.mp3", bytes: 9, from: 1, to: 3 } })) },
    hear: { scene: hear, asks: [{ from: 0, to: 3, exercise: mc("h1") }, { from: 3, to: 6, exercise: mc("h2") }], message: { exercise: { ...reply("m1"), question: "Ai gọi?" }, sound: { src: "/du-lieu/nghe/y.mp3", bytes: 9, from: 4, to: 14 } } },
    read: { title: "Bài đọc", paragraphs: ["A short text about a sierra and a tango in a uniform. It goes on for a while, so that there is something to read, and then it stops."], glossed: [], questions: ["r1", "r2", "r3", "r4", "r5"].map(mc) },
    own: {
      title: "Lời của bạn",
      ask: [
        { card: "NAME?", cue: "Hỏi tên.", en: ["What's your name?"], vi: "Bạn tên gì?", reply: "I'm Anna.", replyVi: "Tôi là Anna." },
        { card: "JOB?", cue: "Hỏi nghề.", en: ["What do you do?"], vi: "Bạn làm nghề gì?", reply: "I'm a nurse.", replyVi: "Tôi là y tá." },
      ],
      write: { frames: ["I'm ", "I'm from ", "I like "].map((before) => ({ before, after: ".", vi: "Tôi …", sample: "a student", help: [["a student", "học viên"]] })) },
      check: ["Một?", "Hai?"],
    },
  },
};

const TODAY = "2026-12-24";
const card = (box: number, due = TODAY): SrsCard => ({ box, due });
/** `n` words of another course due today. */
const OLD = Array.from({ length: 40 }, (_, i) => word(`old${String.fromCharCode(97 + (i % 26))}${i}`));
const cards = (due: number, met: string[] = []) => ({
  ...Object.fromEntries(OLD.slice(0, due).map((w, i) => [vocabKey("d", w.w), card(1 + (i % 3))])),
  ...Object.fromEntries(met.map((w) => [vocabKey("c", w), card(1, "2026-12-25")])),
});
const book = wordBook([{ course: "c", lists: [pack.words, [...pack.parts!.extra.hear, ...pack.parts!.extra.read]] }, { course: "d", lists: [OLD] }]);
const ctx = (srs: Record<string, SrsCard>, more: Partial<SessionContext> = {}): SessionContext => ({ srs, today: TODAY, tts: true, stt: true, rng: seeded(7), seen: [], sessions: 1, book, ...more });
const FOUR = OWN.slice(0, 4);
const build = (part: Exclude<LessonPart, "words">, due = 5, met = FOUR, more: Partial<SessionContext> = {}) => buildPart(pack, part, ctx(cards(due, met), more));
const kinds = (items: Item[]) => items.map((x) => x.kind);
const taught = (items: Item[]) => items.flatMap((x) => (x.kind === "teach" ? [x.word.w] : []));
const asks = (items: Item[]) => items.flatMap((x) => ("exercise" in x ? [x.exercise.id] : []));
const askedWords = (items: Item[]) => items.flatMap(itemWords);

describe("a lesson's conversation", () => {
  const items = build("talk");

  it("opens with a board of old words, teaches four new ones, then is heard piece by piece and whole", () => {
    expect(items[0].kind).toBe("pairs");
    expect(taught(items)).toEqual(["echo", "foxtrot", "golf", "hotel"]);
    const at = (k: Item["kind"]) => kinds(items).indexOf(k);
    expect(at("teach")).toBeLessThan(at("scene"));
    expect(items.flatMap((x) => (x.kind === "scene" ? [[x.from, x.to, x.exercise.id]] : []))).toEqual([[0, 5, "d1"], [5, 10, "d2"], [5, 10, "d3"]]);
    expect(kinds(items).lastIndexOf("scene")).toBeLessThan(at("lines"));
    expect(items.filter((x) => x.kind === "lines")).toHaveLength(1);
    // then something is said to the learner, and the new words come back on the last board
    expect(asks(items).filter((id) => id.startsWith("p")).length).toBeGreaterThanOrEqual(1);
    const last = items.findLast((x) => x.kind === "pairs")!;
    expect(itemWords(last)).toEqual(expect.arrayContaining(["echo", "foxtrot", "golf", "hotel"].map((w) => vocabKey("c", w))));
  });

  it("does not play a piece again for a second question about it", () => {
    expect(items.flatMap((x) => (x.kind === "scene" ? [x.again === true] : []))).toEqual([false, false, true]);
  });

  it("brings a question answered wrong back at once, with the words in writing, and files no question about it", () => {
    const scene = items.find((x) => x.kind === "scene")!;
    // the options stand in an order of this session's own
    const right = "answer" in scene.exercise ? scene.exercise.answer : -1;
    const [again] = retriesOf(scene, { kind: "choice", index: (right + 1) % 3 }, seeded(1));
    expect(again).toMatchObject({ kind: "scene", from: 0, to: 5, read: true });
    expect(returnsAtOnce(again)).toBe(true);
    expect(grade(scene, { kind: "choice", index: right }).ok).toBe(true);
    expect(grade(scene, { kind: "choice", index: (right + 1) % 3 })).toMatchObject({ ok: false, answer: "b" });
    const board = retriesOf(items[0], { kind: "pairs", missed: itemWords(items[0]).slice(0, 1) }, seeded(1))[0];
    expect(returnsAtOnce(board)).toBe(false);
    const at = items.indexOf(scene);
    expect(withAgain(items, at, [again]).slice(at, at + 3)).toEqual([scene, again, items[at + 1]]);
    const answered = items.filter(isScored).map((item) => ({ item, ok: false, retry: false }));
    const s = summarize(answered);
    expect(s.exercises.map((x) => x.key)).toEqual(asks(items).filter((id) => id.startsWith("p")).map((id) => `c/${id}`));
    // but all of them are known to have been met
    expect(s.exerciseIds).toEqual(expect.arrayContaining(["d1", "d2", "d3"]));
  });

  it("gives other replies the next time", () => {
    const first = asks(items).filter((id) => id.startsWith("p"));
    const next = asks(build("talk", 5, FOUR, { seen: first })).filter((id) => id.startsWith("p"));
    expect(next[0]).not.toBe(first[0]);
  });
});

describe("real people", () => {
  it("come after the last of the lesson's words and two words of what they say, and before a short message", () => {
    const items = build("hear", 5, OWN.slice(0, 7));
    expect(taught(items)).toEqual(["hotel", "quebec", "romeo"]);
    expect(items.flatMap((x) => (x.kind === "scene" ? [x.scene.real] : []))).toEqual([true, true]);
    const message = items.find((x) => x.kind === "exercise" && x.of === "message")!;
    expect(message).toMatchObject({ exercise: { id: "m1" }, sound: { from: 4, to: 14 } });
    expect(items.indexOf(message)).toBeGreaterThan(kinds(items).indexOf("lines"));
  });
});

describe("the reading text", () => {
  it("comes after three words of it, is read before its questions, and asks three, in its order, others the next time", () => {
    const items = build("read", 5, OWN);
    expect(taught(items)).toEqual(["sierra", "tango", "uniform"]);
    const reading = items.flatMap((x) => (x.kind === "reading" ? [x.exercise.id] : []));
    expect(reading).toHaveLength(3);
    expect(reading).toEqual([...reading].sort());
    expect(kinds(items).indexOf("text")).toBeLessThan(kinds(items).indexOf("reading"));
    const again = build("read", 5, OWN, { seen: reading }).flatMap((x) => (x.kind === "reading" ? [x.exercise.id] : []));
    expect(again).toEqual(expect.arrayContaining(["r1", "r2", "r3", "r4", "r5"].filter((id) => !reading.includes(id))));
    expect(asks(items).some((id) => /^[ef]/.test(id))).toBe(true);
  });

  it("asks the statement of the exam after them", () => {
    const statement = { ...mc("s1"), options: ["True", "False", "They don't say"] };
    const items = buildPart({ ...pack, parts: { ...pack.parts!, read: { ...pack.parts!.read, statement } } }, "read", ctx(cards(5, OWN)));
    expect(items.flatMap((x) => (x.kind === "reading" ? [x.exercise.id] : [])).at(-1)).toBe("s1");
  });
});

describe("the learner's own words", () => {
  const items = build("own", 5, OWN);
  it("teach nothing new: two things to ask, three sentences to write, looked at again and said", () => {
    expect(taught(items)).toEqual([]);
    expect(kinds(items).filter((k) => ["ask", "frame", "compare", "tell"].includes(k))).toEqual(["ask", "ask", "frame", "frame", "frame", "compare", "tell"]);
    expect(kinds(items).at(-1)).toBe("tell");
    // of the exercises, those typed from memory
    expect(asks(items).every((id) => /^[fg]/.test(id))).toBe(true);
    expect(asks(items).length).toBeGreaterThan(0);
  });
  it("are a message in the last chapter", () => {
    const write = { prompt: "Viết tin nhắn.", points: ["một", "hai"], model: "Hi Anna. I am at home.", minWords: 15, help: [] };
    const longer = buildPart({ ...pack, parts: { ...pack.parts!, own: { ...pack.parts!.own, write } } }, "own", ctx(cards(5, OWN)));
    expect(kinds(longer).filter((k) => ["frame", "compose", "compare", "tell"].includes(k))).toEqual(["compose", "compare", "tell"]);
  });
  it("a message of forty words leaves out the exercises and the third board before it runs over five minutes and a bit", () => {
    const write = { prompt: "Viết tin nhắn.", points: ["một", "hai", "ba"], model: Array.from({ length: 42 }, (_, i) => `w${i}`).join(" "), minWords: 25, help: [] };
    for (const due of [0, 3, 8, 20, 40]) {
      const items = buildPart({ ...pack, parts: { ...pack.parts!, own: { ...pack.parts!.own, write } } }, "own", ctx(cards(due, OWN)));
      expect(sessionSeconds(items), String(due)).toBeLessThanOrEqual(SESSION_SECONDS * 1.2);
      expect(kinds(items).filter((k) => ["ask", "compose", "compare", "tell"].includes(k)), String(due)).toEqual(["ask", "ask", "compose", "compare", "tell"]);
    }
  });
});

describe("a level above the first two", () => {
  const LONG = [Array.from({ length: 340 }, (_, i) => `w${i}`).join(" ")];
  const read = { ...pack.parts!.read, paragraphs: LONG };
  const at = (level?: string) => (level ? { pace: PACES[level] } : {});

  it("reads and writes faster than a beginner, and slower than the next", () => {
    const text = (level?: string) => secondsOf({ id: "t", kind: "text", text: { ...read, ...at(level) } });
    const own = { ...pack.parts!.own, write: { prompt: "", points: [], model: LONG[0], minWords: 40, help: [] } };
    const compose = (level?: string) => secondsOf({ id: "c", kind: "compose", own: { ...own, ...at(level) } });
    for (const f of [text, compose]) {
      const [beginner, b1, b2, c1] = [f(), f("B1"), f("B2"), f("C1")];
      expect(beginner).toBeGreaterThan(b1);
      expect(b1).toBeGreaterThan(b2);
      expect(b2).toBeGreaterThan(c1);
    }
    // nobody is taken to read as fast as a native speaker does, 238 words a minute
    expect((60 * 340) / text("C1")).toBeLessThan(160);
  });
  it("asks the four words that waited longest in a full session too, also two that cannot stand on one board", () => {
    const alike: PracticePack = { ...pack, level: "B1", parts: { ...pack.parts!, read: { ...read, paragraphs: [`${LONG[0]} ${LONG[0]}`], ...at("B1") } } };
    const same = [word("lately", "dạo này, gần đây"), word("recently", "gần đây, mới đây"), word("before", "trước đây"), word("yet", "chưa")];
    const book = wordBook([{ course: "c", lists: [pack.words, pack.parts!.extra.read] }, { course: "d", lists: [same] }]);
    for (let seed = 0; seed < 12; seed++) {
      const srs = { ...cards(0, OWN), ...Object.fromEntries(same.map((w) => [vocabKey("d", w.w), card(2, "2026-12-20")])) };
      const items = buildPart(alike, "read", ctx(srs, { rng: seeded(seed), book }));
      expect(askedWords(items).filter((k) => k.startsWith("d/")).sort(), String(seed)).toEqual(same.map((w) => vocabKey("d", w.w)).sort());
    }
  });
  /** A lesson of B1 with the longest of texts. */
  const longest: PracticePack = { ...pack, level: "B1", parts: { ...pack.parts!, read: { ...read, paragraphs: [`${LONG[0]} ${LONG[0]}`], ...at("B1") } } };
  const fronts = (items: Item[]) => items.filter((x) => x.kind === "pairs").map(itemWords);
  it("asks a word of a full lesson named the day before, also when it cannot share the first board with a word due", () => {
    const due = [word("lately", "dạo này, gần đây")];
    const full = [word("recently", "gần đây, mới đây"), word("ticket", "vé"), word("bridge", "cây cầu")];
    const book = wordBook([{ course: "c", lists: [pack.words, pack.parts!.extra.read] }, { course: "d", lists: [due, full] }]);
    const taught = full.map((w): KeyedWord => ({ key: vocabKey("d", w.w), word: w }));
    for (let seed = 0; seed < 12; seed++) {
      const items = buildPart(longest, "read", ctx({ ...cards(0, OWN), [vocabKey("d", "lately")]: card(2) }, { rng: seeded(seed), book, taught }));
      expect(askedWords(items).filter((k) => k.startsWith("d/")).sort(), String(seed)).toEqual(["d/bridge", "d/lately", "d/recently", "d/ticket"]);
    }
  });
  it("leaves out the few words left over before the board of the words just taught", () => {
    for (let due = 5; due <= 21; due++) {
      const items = buildPart(longest, "read", ctx(cards(due, OWN)));
      const boards = fronts(items);
      const next = items.flatMap((x) => (x.kind === "teach" ? [x.key] : []));
      const alone = items.filter((x) => !["teach", "pairs"].includes(x.kind)).flatMap(itemWords).filter((k) => k.startsWith("d/"));
      if (alone.length > 0) expect(boards.some((b) => next.some((k) => b.includes(k))), String(due)).toBe(true);
    }
  });
  it("asks as many old words as before in the first two levels, however long the session is", () => {
    for (const [level, boards] of [["A1", 3], ["A2", 3], ["B1", 2]] as const) {
      const items = buildPart({ ...longest, level, parts: { ...longest.parts!, read: { ...read, ...at(level) } } }, "read", ctx(cards(20, OWN.slice(0, 5))));
      expect(fronts(items).length, level)[level === "B1" ? "toBeLessThanOrEqual" : "toBe"](boards);
    }
  });
  it("reads a long text in the time of a session: the exercises after it give way", () => {
    for (const due of [0, 3, 8, 20]) {
      const items = buildPart({ ...pack, level: "B1", parts: { ...pack.parts!, read: { ...read, ...at("B1") } } }, "read", ctx(cards(due, OWN)));
      expect(sessionSeconds(items), String(due)).toBeLessThanOrEqual(SESSION_SECONDS * 1.25);
      expect(kinds(items).filter((k) => k === "text" || k === "reading"), String(due)).toEqual(["text", "reading", "reading", "reading"]);
    }
  });
});

describe("every part", () => {
  const PARTS = ["talk", "hear", "read", "own"] as const;

  it("asks nothing twice when one of its own questions is among the mistakes due", () => {
    const own = pack.parts!;
    const all = [...own.talk.replies.map((r) => r.exercise), own.hear!.message.exercise, ...pack.exercises];
    const twice: string[] = [];
    let brought = 0;
    for (const part of PARTS)
      for (const exercise of all)
        for (let seed = 0; seed < 8; seed++) {
          const mistakes = [{ key: `c/${exercise.id}`, exercise, from: "Bài L" }];
          const items = buildPart(pack, part, ctx(cards(1, OWN), { rng: seeded(seed), mistakes, seen: all.map((x) => x.id) }));
          if (items.some((x) => x.kind === "exercise" && x.from !== undefined)) brought++;
          if (asks(items).filter((id) => id === exercise.id).length > 1) twice.push(`${part} ${exercise.id}`);
        }
    expect([...new Set(twice)]).toEqual([]);
    // the others do come back
    expect(brought).toBeGreaterThan(100);
  });

  it("asks the four words that waited longest, however many or few are due", () => {
    for (const part of PARTS)
      for (const due of [1, 2, 3, 4, 8, 13, 30])
        for (let seed = 0; seed < 12; seed++) {
          const items = buildPart(pack, part, ctx(cards(due, FOUR), { rng: seeded(seed) }));
          const first = Object.entries(cards(due)).filter(([, c]) => c.box === 1).map(([k]) => k);
          const asked = askedWords(items);
          expect(asked.filter((k) => k.startsWith("d/")).length, `${part} ${due}`).toBeGreaterThanOrEqual(Math.min(4, due));
          if (due < 32) expect(first.filter((k) => asked.includes(k)).length, `${part} ${due}`).toBeGreaterThanOrEqual(Math.min(4, first.length));
        }
  });

  it("asks more old words the more there are, and never the same one twice in a row of boards", () => {
    for (const part of PARTS) {
      const old = (due: number) => new Set(askedWords(build(part, due)).filter((k) => k.startsWith("d/"))).size;
      expect(old(5)).toBe(5);
      expect(old(20)).toBeGreaterThanOrEqual(11);
      const boards = build(part, 20).filter((x) => x.kind === "pairs").flatMap(itemWords);
      expect(new Set(boards).size).toBe(boards.length);
    }
  });

  it("takes about five minutes: what is only good to have is left out before what matters", () => {
    for (const part of PARTS)
      for (const due of [0, 3, 8, 20]) {
        const items = build(part, due);
        expect(sessionSeconds(items), `${part} ${due}`).toBeLessThanOrEqual(SESSION_SECONDS * 1.25);
        expect(sessionSeconds(items), `${part} ${due}`).toBeGreaterThanOrEqual(150);
      }
    expect(sessionSeconds([])).toBe(END_SECONDS);
  });

  it("works with nothing met before, without sound and without a microphone", () => {
    for (const part of PARTS) {
      const items = buildPart(pack, part, ctx({}, { tts: false, stt: false }));
      expect(items.length).toBeGreaterThan(4);
      expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
    }
  });
});

describe("for who cannot listen now", () => {
  it("once answered, a reply is followed by the right answer and a message by nothing: what was heard is not read again", () => {
    const of = (o: "reply" | "message", x = reply("p1")) => grade({ id: "e", kind: "exercise", exercise: x, key: "k", of: o }, { kind: "choice", index: 1 });
    expect(of("reply").say).toBe(reply("p1").options[reply("p1").answer]);
    expect(of("message").say).toBeUndefined();
    // the same one among the mistakes of a review
    const again = grade({ id: "e", kind: "exercise", exercise: reply("p1"), key: "k", from: "Bài 1", of: "reply" }, { kind: "choice", index: 1 });
    expect(again.say).toBe(reply("p1").options[reply("p1").answer]);
  });

  it("a session left and opened again still knows that its questions are read", () => {
    const items = build("talk");
    expect(readsInstead(items)).toBe(false);
    // from its second question on
    const at = items.findIndex((x) => x.kind === "scene");
    const rest = items.slice(at).flatMap((x) => silent(x) ?? []);
    expect(readsInstead([...items.slice(0, at), ...rest])).toBe(true);
    // a question answered wrong comes back with its words: nobody asked for that
    const back = retriesOf(items[at], { kind: "choice", index: -1 }, seeded(1));
    expect(back[0]).toMatchObject({ read: true });
    expect(readsInstead([...items, ...back])).toBe(false);
  });

  it("a recorded one done wrong comes back as what it was, and can be read again", () => {
    const sound = { src: "/du-lieu/nghe/y.mp3", bytes: 9, from: 1, to: 3 };
    const wrong = (x: ReturnType<typeof reply>, more = {}) => ({ key: `c/${x.id}#exercise`, exercise: x, from: "Bài khác", ...more });
    const back = (m: ReturnType<typeof wrong>) => buildPart(pack, "talk", ctx(cards(0, OWN), { mistakes: [m] })).find((x) => x.kind === "exercise" && x.from === "Bài khác")!;
    expect(back(wrong(reply("p9"), { sound }))).toMatchObject({ of: "reply", sound });
    const message = back(wrong({ ...reply("m9"), question: "Ai gọi?" }, { sound }));
    expect(message).toMatchObject({ of: "message", sound });
    expect(silent(message)).toMatchObject({ read: true });
    // a listening exercise of a lesson, read by the device, is what it always was
    expect(back(wrong(reply("e9")))).not.toHaveProperty("of");
  });

  it("names the recordings a session needs, each once", () => {
    const items = buildPart(pack, "talk", ctx({}));
    expect(clipsIn(items).map((c) => c.src).sort()).toEqual(["/du-lieu/nghe/x.mp3", "/du-lieu/nghe/y.mp3"]);
    expect(clipsIn(buildPart(pack, "read", ctx({})))).toEqual([]);
    const card = { card: "NAME?", cue: "", en: ["What's your name?"], vi: "", reply: "I'm Tom.", replyVi: "", sound: { src: "/z.mp3", bytes: 4, from: 0, to: 1 } };
    expect(clipsIn([{ id: "a", kind: "ask", card }])).toEqual([{ src: "/z.mp3", bytes: 4 }]);
    // and the drawings of the words it shows, each picture once; a word is asked by its sound without one
    const word = (src?: string) => ({ w: "bag", ipa: "", vi: "túi", ...(src ? { img: { src, cols: 4, rows: 3, at: 1 } } : {}) });
    const choice = { key: "k", options: ["bag", "box"], answer: 0 };
    expect(drawingsIn([{ id: "a", kind: "teach", word: word("/a.webp"), key: "k" }, { id: "b", kind: "recall", word: word("/a.webp"), ...choice }, { id: "c", kind: "recall", word: word("/b.webp"), ...choice }])).toEqual(["/a.webp", "/b.webp"]);
    expect(drawingsIn([{ id: "a", kind: "teach", word: word(), key: "k" }, { id: "b", kind: "listen", word: word("/a.webp"), ...choice }])).toEqual([]);
  });

  it("knows whether a conversation was heard from its first line to its last", () => {
    const all = Array.from({ length: 10 }, (_, i) => i);
    expect(heardWhole(talk, all)).toBe(true);
    expect(heardWhole(talk, all.slice(1))).toBe(false);
    expect(heardWhole(talk, [])).toBe(false);
  });

  it("a piece is read, and so are a reply and a message; a sentence of a lesson's exercise is nothing without its sound", () => {
    const items = build("hear", 5, OWN);
    const scene = items.find((x) => x.kind === "scene")!;
    expect(silent(scene)).toMatchObject({ kind: "scene", read: true });
    expect(silent({ ...scene, read: true } as Item)).toMatchObject({ read: true });
    const message = items.find((x) => x.kind === "exercise" && x.of === "message")!;
    expect(silent(message)).toMatchObject({ kind: "exercise", read: true });
    expect(silent({ id: "x", kind: "exercise", key: "c/x", exercise: reply("x") })).toBeNull();
    const lines = items.find((x) => x.kind === "lines")!;
    expect(silent(lines)).toBe(lines);
  });
});

describe("the seconds a screen takes", () => {
  it("count what is heard: a piece as long as it is in the recording, or as its words take", () => {
    const scene = { id: "s", kind: "scene" as const, scene: talk, from: 0, to: 5, exercise: mc("d1") };
    expect(secondsOf(scene) - secondsOf({ ...scene, again: true })).toBeCloseTo(22.5 + 4);
    const spoken = secondsOf({ ...scene, scene: { ...talk, sound: undefined } });
    expect(spoken).toBeGreaterThan(15);
    expect(spoken).toBeLessThan(60);
  });
  it("count a message as half-way between the fewest words asked for and the one shown afterwards", () => {
    const write = (words: number, minWords: number) => ({ prompt: "", points: [], model: Array.from({ length: words }, () => "word").join(" "), minWords, help: [] });
    const compose = (words: number, minWords: number) => secondsOf({ id: "c", kind: "compose", own: { ...pack.parts!.own, write: write(words, minWords) } });
    expect(compose(40, 20)).toBe(compose(30, 30));
    expect(compose(40, 20)).toBeGreaterThan(150);
  });
});

describe("the new words of a session", () => {
  const keyed = (w: PackWord): KeyedWord => ({ key: vocabKey("c", w.w), word: w });
  const at = (due: number, met: string[], added = 0) => ({
    srs: cards(due, met),
    due: OLD.slice(0, due).map((w) => ({ key: vocabKey("d", w.w), word: w })),
    taught: [],
    added: OLD.slice(30, 30 + added).map(keyed),
  });
  const names = (x: KeyedWord[]) => x.map((k) => k.word.w);

  it("are four before what is heard, three before the text, none among the learner's own words", () => {
    expect(names(freshWords(pack, "words", at(0, [])).own)).toEqual(OWN.slice(0, 4));
    expect(names(freshWords(pack, "words", at(10, [])).own)).toEqual(OWN.slice(0, 3));
    expect(names(freshWords(pack, "talk", at(20, FOUR)).own)).toEqual(OWN.slice(4, 8));
    // three where there are no real people to hear in a part of their own
    const others = { ...pack.parts!, hear: undefined };
    expect(names(freshWords({ ...pack, parts: others }, "talk", at(20, FOUR)).own)).toEqual(OWN.slice(4, 7));
    expect(freshWords(pack, "own", at(0, FOUR, 3))).toEqual({ own: [], extra: [], added: [] });
  });

  it("are the lesson's before those of the text, and the learner's added ones after both", () => {
    const hearing = freshWords(pack, "hear", at(5, OWN.slice(0, 6), 5));
    expect([names(hearing.own), names(hearing.extra), names(hearing.added)]).toEqual([OWN.slice(6), ["quebec", "romeo"], []]);
    const reading = freshWords(pack, "read", at(5, [...OWN, "quebec", "romeo", "sierra"], 5));
    expect([names(reading.own), names(reading.extra), names(reading.added)]).toEqual([[], ["tango", "uniform"], ["olde30"]]);
    // one that the part before had no place for comes after them
    expect(names(freshWords(pack, "read", at(5, [...OWN, "quebec", "sierra"], 5)).extra)).toEqual(["tango", "uniform", "romeo"]);
    // one place of the first session's four is kept for them
    expect(freshWords(pack, "words", at(0, [], 5))).toMatchObject({ own: { length: 3 }, added: { length: 1 } });
  });

  it("are as before in a lesson without parts", () => {
    const plain = { ...pack, parts: undefined };
    expect(freshWords(plain, null, at(5, [])).own).toHaveLength(4);
    expect(freshWords(plain, null, at(10, [])).own).toHaveLength(3);
    expect(freshWords(plain, null, at(12, [])).own).toHaveLength(2);
    expect(freshWords(plain, null, at(5, [], 9))).toMatchObject({ own: { length: 3 }, added: { length: 1 } });
    expect(freshWords({ ...plain, review: true }, null, at(5, [], 9)).added).toEqual([]);
  });
});
