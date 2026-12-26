import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCourses, openOutlines } from "./content";
import { flashWords } from "./flash-words";
import { applyFinishSession, emptyState, topicKey, vocabKey, type ProgressState } from "./progress-core";
import { buildReviewPlan } from "./review-queue";
import { reviewFiles } from "./review-source";

const TODAY = "2026-12-23";
const courses = (await getCourses()).filter((c) => c.status === "open");
const outlines = openOutlines(courses);
const A1 = courses.find((c) => c.slug === "tieng-anh-a1")!;
const { index, files } = reviewFiles(courses);
let down: (url: string) => boolean = () => false;
beforeEach(() => {
  down = () => false;
  vi.stubGlobal("fetch", async (url: string) => (down(url) || !files.has(url) ? new Response("", { status: 404 }) : new Response(files.get(url))));
});
afterEach(() => vi.unstubAllGlobals());

const lesson = A1.modules[0].lessons[0];
const taught = lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words : []));
const inTexts = new Set(A1.modules.flatMap((m) => m.lessons).flatMap((l) => l.extras ?? []).map((w) => w.toLowerCase()));
/** One whose first words no lesson teaches. */
const topic = A1.wordBank!.find((t) => t.late && t.words.slice(0, 3).every((w) => !inTexts.has(w.word.toLowerCase())))!;
const due = (keys: string[]): ProgressState["srs"] => Object.fromEntries(keys.map((k) => [k, { box: 1, due: TODAY }]));
const key = (w: { word: string }) => vocabKey(A1.slug, w.word);

describe("the words of the flash cards", () => {
  it("are none for a newcomer, and nothing is loaded", async () => {
    const f = await flashWords(index, emptyState(), outlines);
    expect(f).toMatchObject({ words: [], missing: false });
  });

  it("are those met: a lesson's, and of a topic only the words learned from it, not the rest of it", async () => {
    const state = { ...emptyState(), topics: [topicKey(A1.slug, topic.id)], srs: due([key(taught[0]), key(topic.words[0]), key(topic.words[1])]) };
    const { words } = await flashWords(index, state, outlines);
    const plan = buildReviewPlan(words, state, TODAY);
    expect(plan.learned.map((w) => w.word.word)).toEqual([taught[0].word, topic.words[0].word, topic.words[1].word]);
    expect(plan.queue.length).toBe(3);
    // taken out of the review, a topic's words are no more in it
    expect(buildReviewPlan(words, { ...state, topics: [] }, TODAY).learned.map((w) => w.word.word)).toEqual([taught[0].word]);
  });

  it("but a word that a lesson's text taught stays, though its topic was never added", async () => {
    const extra = A1.modules.flatMap((m) => m.lessons).flatMap((l) => l.extras ?? [])[0];
    const state = { ...emptyState(), srs: due([vocabKey(A1.slug, extra)]) };
    const { words } = await flashWords(index, state, outlines);
    expect(buildReviewPlan(words, state, TODAY).learned.map((w) => w.word.word.toLowerCase())).toEqual([extra.toLowerCase()]);
  });

  it("have their examples and syllables once they are asked; without a network they go on as they are", async () => {
    const state = { ...emptyState(), topics: [topicKey(A1.slug, topic.id)], srs: due([key(taught[0]), key(topic.words[0])]) };
    const f = await flashWords(index, state, outlines);
    const { queue } = buildReviewPlan(f.words, state, TODAY);
    expect(queue.map((w) => w.word.example)).toEqual(["", ""]);
    down = () => true;
    expect(await f.inFull(queue)).toEqual(queue);
    down = () => false;
    expect((await f.inFull(queue)).map(({ word }) => [word.word, word.example, word.syllables])).toEqual([taught[0], topic.words[0]].map((w) => [w.word, w.example, w.syllables]));
  });

  it("are the words of a session of new words once it is over", async () => {
    const keys = topic.words.slice(0, 3).map(key);
    const done = applyFinishSession(emptyState(), { course: null, lesson: null, accuracy: 100, correct: 3, bestCombo: 3, words: keys.map((k) => ({ key: k, ok: true })), lessonWords: [], xp: 10, bunch: { topics: [topicKey(A1.slug, topic.id)], known: [] } }, new Date(`${TODAY}T08:00:00`));
    const { words } = await flashWords(index, done, outlines);
    expect(buildReviewPlan(words, done, TODAY).learned.map((w) => w.key)).toEqual(keys);
  });
});
