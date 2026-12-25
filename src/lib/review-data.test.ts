import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCourses } from "./content";
import { seeded } from "./practice";
import { buildReview } from "./practice-build";
import { buildPack } from "./practice-pack";
import { addDays, applyAddCustomWord, applyToggleTopic, emptyState, exerciseKey, lessonKey, vocabKey, type ProgressState } from "./progress-core";
import { sessionData, warmReview } from "./review-data";
import { reviewFiles } from "./review-source";

const TODAY = "2026-12-23";
const courses = (await getCourses()).filter((c) => c.status === "open");
const A1 = courses.find((c) => c.slug === "tieng-anh-a1")!;
const A2 = courses.find((c) => c.slug === "tieng-anh-a2")!;
const { index, files } = reviewFiles(courses);
const lesson1 = A1.modules[0].lessons[0];
const words1 = lesson1.steps.flatMap((s) => (s.type === "vocab" ? s.words : [])).map((w) => vocabKey(A1.slug, w.word));
const ex1 = lesson1.steps.flatMap((s) => (s.type === "exercise" ? s.items : []));
const due = (keys: string[], day = TODAY) => Object.fromEntries(keys.map((k) => [k, { box: 1, due: day }]));

let asked: string[] = [];
let down: (url: string) => boolean = () => false;
beforeEach(() => {
  asked = [];
  down = () => false;
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    if (down(url)) throw new TypeError("offline");
    const body = files.get(url);
    return body === undefined ? new Response("", { status: 404 }) : new Response(body);
  });
});
afterEach(() => vi.unstubAllGlobals());
// each test gets its own addresses, as a file loaded once is kept
let run = 0;
const fresh = () => {
  run++;
  const at = (url: string) => {
    const mine = `${url}?${run}`;
    files.set(mine, files.get(url)!);
    return mine;
  };
  return Object.fromEntries(Object.entries(index).map(([c, f]) => [c, { words: at(f.words), exercises: at(f.exercises) }]));
};

describe("the files a review loads", () => {
  it("have an address that changes with what is in them, one pair a course", () => {
    expect(Object.keys(index).sort()).toEqual(courses.map((c) => c.slug).sort());
    for (const c of courses) {
      expect(index[c.slug].words).toMatch(new RegExp(`^/du-lieu/on-tap/${c.slug}\\.[0-9a-f]{10}\\.json$`));
      expect(index[c.slug].exercises).toMatch(new RegExp(`^/du-lieu/on-tap/${c.slug}-bai-tap\\.[0-9a-f]{10}\\.json$`));
    }
    const changed = { ...A1, wordBank: A1.wordBank!.map((t, i) => (i ? t : { ...t, words: t.words.slice(1) })) };
    const other = reviewFiles([changed]).index[A1.slug];
    expect(other.words).not.toBe(index[A1.slug].words);
    expect(other.exercises).toBe(index[A1.slug].exercises);
  });
});

describe("what a lesson's session loads", () => {
  const pack = buildPack(A2, A2.modules[0].lessons[0].slug, courses)!;

  it("nothing for a learner with nothing due elsewhere", async () => {
    const own = due(pack.words.map((w) => vocabKey(A2.slug, w.w)));
    const later = due(words1, addDays(TODAY, 2));
    const d = await sessionData(fresh(), { ...emptyState(), srs: { ...own, ...later } }, TODAY, pack);
    expect(asked).toEqual([]);
    expect(d.book.get(vocabKey(A2.slug, pack.words[0].w))!.w).toBe(pack.words[0].w);
    expect(d.missing).toBe(false);
  });

  it("the words of the courses with some due by tomorrow, which is then named from them", async () => {
    const f = fresh();
    const d = await sessionData(f, { ...emptyState(), srs: due(words1, addDays(TODAY, 1)) }, TODAY, pack);
    expect(asked).toEqual([f[A1.slug].words]);
    expect(d.book.get(words1[0])!.vi).toBeTruthy();
  });

  it("both courses' when a word they both teach is due in both: the one not asked now may come first tomorrow", async () => {
    const f = fresh();
    const [ipa, a1] = [vocabKey("phat-am-ipa", "chair"), vocabKey(A1.slug, "chair")];
    const d = await sessionData(f, { ...emptyState(), srs: { [ipa]: { box: 0, due: TODAY }, [a1]: { box: 1, due: TODAY } } }, TODAY, pack);
    expect(new Set(asked)).toEqual(new Set([f["phat-am-ipa"].words, f[A1.slug].words]));
    expect([ipa, a1].map((k) => d.book.get(k)?.w)).toEqual(["chair", "chair"]);
  });

  it("the exercises of the courses with a mistake due today, and only then", async () => {
    const [a, b, c] = ex1;
    const mistakes = {
      [exerciseKey(A1.slug, a.id)]: { box: 0, due: addDays(TODAY, -1) },
      [exerciseKey(A1.slug, b.id)]: { box: 0, due: addDays(TODAY, -3) },
      [exerciseKey(A1.slug, c.id)]: { box: 0, due: addDays(TODAY, 1) },
      [exerciseKey(A1.slug, "gone")]: { box: 0, due: addDays(TODAY, -9) },
    };
    const f = fresh();
    const d = await sessionData(f, { ...emptyState(), mistakes }, TODAY, pack);
    expect(asked).toEqual([f[A1.slug].exercises]);
    expect(d.mistakes.map((m) => [m.key, m.from])).toEqual([
      [exerciseKey(A1.slug, b.id), lesson1.title],
      [exerciseKey(A1.slug, a.id), lesson1.title],
    ]);
    expect(d.mistakes[0].exercise).toMatchObject({ id: b.id });
    // one its course no longer has is told apart, so that it does not wait for ever
    expect(d.gone).toEqual([exerciseKey(A1.slug, "gone")]);
  });

  it("nor one of a course that is not there any more", async () => {
    const d = await sessionData(fresh(), { ...emptyState(), mistakes: { "khoa-cu/x1": { box: 0, due: TODAY } } }, TODAY, pack);
    expect(d).toMatchObject({ mistakes: [], gone: ["khoa-cu/x1"], missing: false });
  });

  it("does not call a mistake gone because its file did not load", async () => {
    down = () => true;
    const d = await sessionData(fresh(), { ...emptyState(), mistakes: { [exerciseKey(A1.slug, ex1[0].id)]: { box: 0, due: TODAY } } }, TODAY, pack);
    expect(d).toMatchObject({ mistakes: [], gone: [], missing: true });
  });

  it("goes on without what does not load, and tries again the next time", async () => {
    const f = fresh();
    const s: ProgressState = { ...emptyState(), srs: due(words1) };
    down = () => true;
    const d = await sessionData(f, s, TODAY, pack);
    expect(d.missing).toBe(true);
    expect(d.book.get(words1[0])).toBeUndefined();
    down = () => false;
    expect((await sessionData(f, s, TODAY, pack)).missing).toBe(false);
    // and keeps what came then
    await sessionData(f, s, TODAY, pack);
    expect(asked).toHaveLength(2);
  });

  it("waits only so long for a slow network", async () => {
    vi.useFakeTimers();
    try {
      vi.stubGlobal("fetch", () => new Promise(() => {}));
      const waiting = sessionData(fresh(), { ...emptyState(), srs: due(words1) }, TODAY, pack);
      await vi.advanceTimersByTimeAsync(5000);
      expect((await waiting).missing).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("trying again, a file that did not come in time", () => {
  const s: ProgressState = { ...emptyState(), srs: due(words1) };
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  /** Each request answers after its own time in `after`, or never; asks for the review's words until they are there. */
  const triesUntilThere = async (after: number[], most = 6) => {
    const f = fresh();
    const modes: (string | undefined)[] = [];
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
      const ms = after[modes.push(init?.cache) - 1];
      return new Promise((done) => Number.isFinite(ms) && setTimeout(() => done(new Response(files.get(url))), ms));
    });
    for (let n = 1; n <= most; n++) {
      const asked = sessionData(f, s, TODAY);
      await vi.advanceTimersByTimeAsync(4100);
      if (!(await asked).missing) {
        // kept from then on
        const before = modes.length;
        expect((await sessionData(f, s, TODAY)).missing).toBe(false);
        expect(modes).toHaveLength(before);
        return { tries: n, modes };
      }
    }
    return { tries: null, modes };
  };

  it("asks anew: the first request may be lost for good", async () => {
    // past the browser's cache, which may hold a second request back until the first one ends
    expect(await triesUntilThere([Infinity, 300])).toEqual({ tries: 2, modes: [undefined, "no-store"] });
  });

  it("and goes on with the new one when the first ends in an error", async () => {
    const f = fresh();
    const answers = [new Promise((_, no) => setTimeout(() => no(new TypeError("timed out")), 4500)), new Promise((done) => setTimeout(() => done(new Response(files.get(f[A1.slug].words))), 7000))];
    vi.stubGlobal("fetch", () => answers.shift());
    const tries = [];
    for (let n = 0; n < 2; n++) {
      const asked = sessionData(f, s, TODAY);
      await vi.advanceTimersByTimeAsync(4100);
      tries.push((await asked).missing);
    }
    expect(tries).toEqual([true, false]);
  });

  it("and still takes the first one's answer: the network may only be slow", async () => {
    expect((await triesUntilThere([6000, 6000, 6000, 6000])).tries).toBe(2);
    expect((await triesUntilThere([9000, 9000, 9000, 9000])).tries).toBe(3);
  });

  it("keeps what the second one brought, though the first fails after it", async () => {
    const f = fresh();
    let requests = 0;
    vi.stubGlobal("fetch", (url: string) => {
      const first = requests++ === 0;
      return new Promise((done, fail) => setTimeout(() => (first ? fail(new TypeError("lost")) : done(new Response(files.get(url)))), first ? 9000 : 300));
    });
    const session = async () => {
      const data = sessionData(f, s, TODAY);
      await vi.advanceTimersByTimeAsync(4100);
      return (await data).missing;
    };
    expect([await session(), await session(), await session(), await session()]).toEqual([true, false, false, false]);
    expect(requests).toBe(2);
  });
});

describe("a file asked for ahead by the home page", () => {
  const s: ProgressState = { ...emptyState(), srs: due(words1) };
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  /** Each request answers after its own time in `after`, or never; the session opens ten seconds after the home page. */
  const opened = async (after: number[]) => {
    const f = fresh();
    let requests = 0;
    vi.stubGlobal("fetch", (url: string) => {
      const ms = after[requests++];
      return new Promise((done) => Number.isFinite(ms) && setTimeout(() => done(new Response(files.get(url))), ms));
    });
    let warmed: string[] | null = null;
    void warmReview(f, s, TODAY).then((needed) => (warmed = needed));
    await vi.advanceTimersByTimeAsync(10_000);
    const data = sessionData(f, s, TODAY);
    await vi.advanceTimersByTimeAsync(4100);
    return { missing: (await data).missing, requests, warmed: warmed !== null };
  };

  it("is asked for anew when that request was lost, and the home page waits for it no longer than a session", async () => {
    expect(await opened([Infinity, 300])).toEqual({ missing: false, requests: 2, warmed: true });
  });

  it("is there when it came in the end, however slowly", async () => {
    expect(await opened([6000, 300])).toEqual({ missing: false, requests: 1, warmed: true });
  });
});

describe("a review for who has learned nothing yet", () => {
  it("takes the wrong answers beside their own words from A1", async () => {
    const f = fresh();
    const s = applyAddCustomWord(emptyState(), { word: "invoice", meaning: "hóa đơn" }, new Date());
    const d = await sessionData(f, s, TODAY);
    expect(asked).toEqual([f[A1.slug].words]);
    const items = buildReview({ srs: {}, today: TODAY, tts: true, rng: seeded(3), book: d.book, ...d.waiting(s) });
    const options = items.flatMap((x) => ("options" in x ? [x.options.length] : []));
    expect(options.length).toBeGreaterThan(0);
    expect(new Set(options)).toEqual(new Set([4]));
    // those of its first chapter, not the few built-in ones there are for when it does not come
    const first = A1.modules[0].lessons.flatMap((l) => l.steps.flatMap((x) => (x.type === "vocab" ? x.words.flatMap((w) => [w.word, w.meaning]) : [])));
    const wrong = items.flatMap((x) => ("options" in x ? x.options.filter((_, i) => i !== x.answer) : []));
    expect(wrong.filter((o) => !first.includes(o))).toEqual([]);
  });

  it("goes over their own words though A1 does not come: every one of them is on the device", async () => {
    down = () => true;
    const s = applyAddCustomWord(emptyState(), { word: "invoice", meaning: "hóa đơn" }, new Date());
    const d = await sessionData(fresh(), s, TODAY);
    expect(d.missing).toBe(false);
    const items = buildReview({ srs: {}, today: TODAY, tts: true, rng: seeded(3), book: d.book, missing: d.missing, ...d.waiting(s) });
    expect(items.flatMap((x) => (x.kind === "teach" ? [x.word.w] : []))).toEqual(["invoice"]);
    // a word met in a lesson is another matter
    const met = { ...s, srs: { [vocabKey(A1.slug, "hello")]: { box: 1, due: TODAY } } };
    expect((await sessionData(fresh(), met, TODAY)).missing).toBe(true);
  });

  it("asks for A1 only then, and ahead of time too: not for a lesson, nor for who has met words elsewhere", async () => {
    const own = applyAddCustomWord(emptyState(), { word: "invoice", meaning: "hóa đơn" }, new Date());
    const ahead = fresh();
    expect(await warmReview(ahead, own, TODAY)).toEqual([ahead[A1.slug].words]);
    asked = [];
    await sessionData(fresh(), own, TODAY, buildPack(A2, A2.modules[0].lessons[0].slug, courses)!);
    const f = fresh();
    await sessionData(f, { ...own, srs: { [vocabKey(A2.slug, "yesterday")]: { box: 1, due: TODAY } } }, TODAY);
    expect(asked).toEqual([f[A2.slug].words]);
  });

  it("loads nothing without any", async () => {
    await sessionData(fresh(), emptyState(), TODAY);
    expect(asked).toEqual([]);
  });
});

describe("a lesson's session and the words never asked", () => {
  const pack = buildPack(A2, A2.modules[0].lessons[0].slug, courses)!;
  const done = { [lessonKey(A1.slug, lesson1.slug)]: { done: true, score: 90, completedAt: "2026-12-01T00:00:00.000Z" } };

  it("gets those of lessons done in full in any course, and those the learner added", async () => {
    const topic = A1.wordBank![0];
    const f = fresh();
    let s: ProgressState = { ...emptyState(), srs: due(words1.slice(0, 2), addDays(TODAY, 9)), lessons: done };
    s = applyAddCustomWord(applyToggleTopic(s, `${A1.slug}/${topic.id}`), { word: "gadget", meaning: "đồ công nghệ" }, new Date());
    const d = await sessionData(f, s, TODAY, pack);
    expect(asked).toEqual([f[A1.slug].words]);
    const { taught, added } = d.waiting(s);
    expect(taught.map((x) => x.key)).toEqual(words1.slice(2));
    expect(taught[0].word.vi).toBeTruthy();
    expect(added.slice(0, 2).map((x) => x.key)).toEqual(["tu-cua-toi/gadget", vocabKey(A1.slug, topic.words[0].word)]);
    // and tells them anew once some were asked
    expect(d.waiting({ ...s, srs: { ...s.srs, ...due([words1[2]]) } }).taught.map((x) => x.key)).toEqual(words1.slice(3));
  });

  it("and those a practised lesson has left, on the level the learner is on", async () => {
    const [last, ...before] = [...words1].reverse();
    const key = lessonKey(A1.slug, lesson1.slug);
    const state: ProgressState = {
      ...emptyState(),
      practiced: { [key]: { n: 4, best: 80, at: "2026-12-20T00:00:00.000Z", covered: true } },
      before: [key],
      srs: Object.fromEntries(before.map((k) => [k, { box: 3, due: "2027-02-01" }])),
    };
    const here = buildPack(A1, A1.modules[0].lessons[1].slug, courses)!;
    const waiting = async (level: string | null) => (await sessionData(fresh(), state, TODAY, here, level)).waiting(state).added.map((x) => x.key);
    // the last of its words, never met; then those of its texts, if it has any
    expect((await waiting(A1.slug))[0]).toBe(last);
    expect(await waiting(A2.slug)).toEqual([]);
    // the one place that names the level is the page
    expect(await waiting(null)).toEqual([]);
  });

  it("goes on without them when their file does not load", async () => {
    down = () => true;
    const s: ProgressState = { ...emptyState(), lessons: done };
    const d = await sessionData(fresh(), s, TODAY, pack);
    expect(d.waiting(s).taught).toEqual([]);
  });
});

describe("what a review loads", () => {
  it("every course met: its words due, and those of its finished lessons and added topics never asked", async () => {
    const topic = A2.wordBank![0];
    const f = fresh();
    let s: ProgressState = { ...emptyState(), srs: due(words1.slice(0, 2)), lessons: { [lessonKey(A1.slug, lesson1.slug)]: { done: true, score: 90, completedAt: "2026-12-01T00:00:00.000Z" } } };
    s = applyToggleTopic(s, `${A2.slug}/${topic.id}`);
    s = applyAddCustomWord(s, { word: "gadget", meaning: "đồ công nghệ" }, new Date());
    const d = await sessionData(f, s, TODAY);
    expect(new Set(asked)).toEqual(new Set([f[A1.slug].words, f[A2.slug].words]));
    const { taught, added } = d.waiting(s);
    expect(taught.map((x) => x.key)).toEqual(words1.slice(2));
    expect(added.slice(0, 2).map((x) => x.key)).toEqual(["tu-cua-toi/gadget", vocabKey(A2.slug, topic.words[0].word)]);
    expect(d.book.get("tu-cua-toi/gadget")!.vi).toBe("đồ công nghệ");
  });

  it("the pieces to hear again of the courses with a part behind the learner, the latest level first however they came to them", async () => {
    const part = (c: { slug: string; modules: { lessons: { slug: string }[] }[] }) => [lessonKey(c.slug, c.modules[0].lessons[0].slug), ["words", "talk"]];
    const learned = (...cs: Parameters<typeof part>[0][]): ProgressState => ({ ...emptyState(), parts: Object.fromEntries(cs.map(part)) });
    const ipa = courses.find((c) => c.slug === "phat-am-ipa")!;
    const { pieces } = await sessionData(index, learned(A1, ipa, A2), TODAY);
    expect(Object.keys(pieces)).toEqual([A2.slug, A1.slug, ipa.slug]);
    expect(pieces[A2.slug].length).toBeGreaterThan(50);
    expect(Object.keys((await sessionData(index, learned(A2, A1), TODAY)).pieces)).toEqual([A2.slug, A1.slug]);
    // real people heard on their own page: no part of that lesson was done
    const heard = { ...learned(A1), parts: { ...learned(A1).parts, [lessonKey(A2.slug, A2.modules[0].lessons[0].slug)]: ["heard:hear"] } };
    asked = [];
    expect(Object.keys((await sessionData(index, heard, TODAY)).pieces)).toEqual([A1.slug]);
    warmReview(index, heard, TODAY);
    expect(asked.filter((url) => url.includes(A2.slug))).toEqual([]);
  });

  it("leaves out the words of a topic taken out again, their cards kept for the day it is added back", async () => {
    const topic = A1.wordBank![0];
    const keys = topic.words.map((w) => vocabKey(A1.slug, w.word));
    const off: ProgressState = { ...emptyState(), srs: due([...keys, ...words1]) };
    const on = applyToggleTopic(off, `${A1.slug}/${topic.id}`);
    expect((await sessionData(fresh(), off, TODAY)).book.get(keys[0])).toBeUndefined();
    expect((await sessionData(fresh(), off, TODAY)).book.get(words1[0])).toBeDefined();
    expect((await sessionData(fresh(), on, TODAY)).book.get(keys[0])).toBeDefined();
  });

  it("has the exercise of a mistake due tomorrow, fetched the evening before", async () => {
    const f = fresh();
    const s: ProgressState = { ...emptyState(), mistakes: { [exerciseKey(A1.slug, ex1[0].id)]: { box: 0, due: addDays(TODAY, 1) } } };
    expect(await warmReview(f, s, TODAY)).toEqual([f[A1.slug].exercises]);
  });

  it("asks again for what the home page could not fetch ahead", async () => {
    const f = fresh();
    const s: ProgressState = { ...emptyState(), srs: due(words1) };
    down = () => true;
    await warmReview(f, s, TODAY);
    down = () => false;
    expect((await sessionData(f, s, TODAY)).missing).toBe(false);
  });

  it("a sentence of the pronunciation course with its British voice", async () => {
    const ipa = courses.find((c) => c.goal === "phat-am")!;
    const [x] = ipa.modules[0].lessons.flatMap((l) => l.steps.flatMap((st) => (st.type === "exercise" ? st.items : [])));
    const s: ProgressState = { ...emptyState(), mistakes: { [exerciseKey(ipa.slug, x.id)]: { box: 0, due: TODAY } } };
    expect((await sessionData(fresh(), s, TODAY)).mistakes).toMatchObject([{ gb: true }]);
  });

  it("is ready before it is opened: the home page fetches the same files, once", async () => {
    const f = fresh();
    const s: ProgressState = { ...emptyState(), srs: due(words1), mistakes: { [exerciseKey(A1.slug, ex1[0].id)]: { box: 0, due: TODAY } } };
    // and says which they are, for the service worker to keep
    expect(new Set(await warmReview(f, s, TODAY))).toEqual(new Set([f[A1.slug].words, f[A1.slug].exercises]));
    expect(new Set(asked)).toEqual(new Set([f[A1.slug].words, f[A1.slug].exercises]));
    await sessionData(f, s, TODAY);
    expect(asked.length).toBe(2);
  });

  it("asks once for a file that a review opens on while the home page is still fetching it", async () => {
    const f = fresh();
    const s: ProgressState = { ...emptyState(), srs: due(words1) };
    const [, data] = await Promise.all([warmReview(f, s, TODAY), sessionData(f, s, TODAY)]);
    expect(asked).toEqual([f[A1.slug].words]);
    expect(data.missing).toBe(false);
  });
});
