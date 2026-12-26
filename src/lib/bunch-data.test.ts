import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { inOrder } from "@/content/wordbanks/order";
import type { Course } from "@/content/types";
import { topicsIn } from "./bank";
import { bunchData } from "./bunch-data";
import { getCourses, openOutlines, summarizeCourse } from "./content";
import { isCovered, lessonsOf, studyStep } from "./learn-path";
import { nextStep } from "./next-step";
import { MARKS_OF, PARTS } from "./part-marks";
import type { PackWord } from "./practice";
import { emptyState, lessonKey, topicKey, vocabKey, type ProgressState } from "./progress-core";
import { sessionData, warmReview } from "./review-data";
import { reviewFiles } from "./review-source";
import type { CourseWords } from "./word-book";

const TODAY = "2026-12-23";
const courses = (await getCourses()).filter((c) => c.status === "open");
const outlines = openOutlines(courses);
const [A1, A2] = ["a1", "a2"].map((l) => courses.find((c) => c.slug === `tieng-anh-${l}`)!);
const { index, files } = reviewFiles(courses);

let asked: string[] = [];
let down: (url: string) => boolean = () => false;
beforeEach(() => {
  asked = [];
  down = () => false;
  vi.stubGlobal("fetch", async (url: string) => {
    asked.push(url);
    const body = down(url) ? undefined : files.get(url.split("?")[0]);
    return body === undefined ? new Response("", { status: 404 }) : new Response(body);
  });
});
afterEach(() => vi.unstubAllGlobals());
// a file loaded once is kept: each test has its own addresses
let run = 0;
const fresh = () => {
  run++;
  return Object.fromEntries(Object.entries(index).map(([c, f]) => [c, { ...f, words: `${f.words}?${run}` }]));
};

const EVERY = [...PARTS, ...PARTS.flatMap((p) => MARKS_OF[p])];
const cover = (s: ProgressState, c: Course, n: number): ProgressState => {
  const keys = lessonsOf(c).filter((l) => !l.final).slice(0, n).map((l) => lessonKey(c.slug, l.slug));
  return {
    ...s,
    parts: { ...s.parts, ...Object.fromEntries(keys.map((k) => [k, EVERY])) },
    practiced: { ...s.practiced, ...Object.fromEntries(keys.map((k) => [k, { n: 2, best: 90, at: "2026-12-20T08:00:00.000Z", covered: true }])) },
  };
};
const words = (c: Course): CourseWords => JSON.parse(files.get(index[c.slug].words)!);

describe("the files of a word bank", () => {
  it("list the topics in the order they are learned, each with a file of its own where its words have their examples", () => {
    for (const c of courses.filter((x) => x.wordBank)) {
      const { bank, topics } = words(c);
      expect(bank!.map(({ id, title }) => ({ id, title })), c.slug).toEqual(inOrder(c).map(({ id, title }) => ({ id, title })));
      for (const { id, file } of bank!) {
        const whole: PackWord[] = JSON.parse(files.get(file)!);
        expect(whole.map((w) => w.w), id).toEqual(topics[id].map((w) => w.w));
        for (const w of whole) expect([w.w, Boolean(w.ex), Boolean(w.exVi)]).toEqual([w.w, true, true]);
        // a phone on a slow network opens one in a moment
        expect(files.get(file)!.length, id).toBeLessThan(32_000);
      }
    }
  });
  it("none for the pronunciation course, which has no bank", () => {
    expect(words(courses.find((c) => c.goal === "phat-am")!).bank).toBeUndefined();
  });
});

describe("the next new words, worked out from the files", () => {
  it("are the very ones the home page announces, which reads them from the page", async () => {
    const small = courses.map(summarizeCourse);
    const states = [cover(emptyState(), A1, 4), { ...cover(emptyState(), A1, 9), srs: { [vocabKey(A1.slug, topicsIn(small.find((c) => c.slug === A1.slug)!)[0].words[0])]: { box: 1, due: "2027-01-01" } } }, cover(cover(emptyState(), A1, 99), A2, 5)];
    for (const s of states) {
      const said = nextStep(small, s, TODAY)!.bunch!;
      const { bunch } = (await bunchData(fresh(), s, TODAY, outlines))!;
      expect(bunch!.words).toEqual(said.words);
      expect([bunch!.met, bunch!.total, bunch!.topic]).toEqual([said.met, said.total, said.topic]);
    }
    // a word that a lesson still to come teaches is left to it, though the page's outlines do not say which these are
    const later = lessonsOf(A1).filter((l) => !isCovered(states[0], A1, l)).flatMap((l) => l.extras ?? []);
    expect(later.length).toBeGreaterThan(20);
  });

  it("come with their examples, and the words around them for the wrong answers", async () => {
    const d = (await bunchData(fresh(), cover(emptyState(), A1, 4), TODAY, outlines))!;
    for (const { key } of d.bunch!.words.slice(0, 8)) {
      expect(d.book.get(key)).toMatchObject({ ex: expect.any(String), exVi: expect.any(String) });
      expect(d.book.near(key).length).toBeGreaterThan(10);
    }
    // one level's words and the topics they are in, nothing else
    expect(asked.length).toBeLessThanOrEqual(4);
  });

  it("of a topic asked for, on whatever level", async () => {
    const topic = A2.wordBank![3];
    const d = (await bunchData(fresh(), emptyState(), TODAY, outlines, topicKey(A2.slug, topic.id)))!;
    expect(d.bunch!.words.slice(0, 8).map((x) => x.w)).toEqual(topic.words.slice(0, 8).map((w) => w.word));
    expect(d.book.get(d.bunch!.words[0].key)!.ex).toBe(topic.words[0].example);
  });

  it("without the examples when only those do not load", async () => {
    // a topic no test before this one has loaded
    const { bank } = words(A2);
    down = (url) => bank!.some((t) => url === t.file);
    const d = (await bunchData(fresh(), emptyState(), TODAY, outlines, topicKey(A2.slug, bank!.at(-1)!.id)))!;
    const first = d.book.get(d.bunch!.words[0].key)!;
    expect(first.vi).toBeTruthy();
    expect(first.ex).toBeUndefined();
  });

  it("cannot be told without the level's words; and are none when all were met", async () => {
    down = () => true;
    expect(await bunchData(fresh(), cover(emptyState(), A1, 4), TODAY, outlines)).toBeNull();
    down = () => false;
    const all = courses.flatMap((c) => (c.wordBank ?? []).flatMap((t) => t.words.map((w) => vocabKey(c.slug, w.word))));
    const met = { ...cover(emptyState(), A1, 4), srs: Object.fromEntries(all.map((k) => [k, { box: 5, due: "2027-02-01" }])) };
    expect((await bunchData(fresh(), met, TODAY, outlines))!.bunch).toBeNull();
  });
});

describe("after another session", () => {
  it("what new words come next is known from its own files", async () => {
    const s = cover(emptyState(), A1, 4);
    const d = await sessionData(fresh(), s, TODAY);
    const study = studyStep(outlines, s)!;
    const ahead = { state: s, study, reviewFirst: false, waiting: 0 };
    const small = courses.map(summarizeCourse);
    expect(d.ahead(outlines, ahead)!.words).toEqual(nextStep(small, s, TODAY)!.bunch!.words);
    expect(d.ahead(outlines, ahead)!.now).toBe(true);
    expect(d.ahead(outlines, { ...ahead, waiting: 40 })!.now).toBe(false);
    // the first session of all has loaded nothing: no new words are announced
    const first = await sessionData(fresh(), emptyState(), TODAY);
    expect(first.ahead(outlines, { ...ahead, state: emptyState() })).toBeNull();
  });
  it("the files they need are fetched ahead", async () => {
    const { bank } = words(A1);
    const f = fresh();
    const urls = await warmReview(f, emptyState(), TODAY, A1.slug, [bank!.at(-1)!.file]);
    expect(urls).toEqual([f[A1.slug].words, bank!.at(-1)!.file]);
    expect(asked).toEqual(urls);
  });
});
