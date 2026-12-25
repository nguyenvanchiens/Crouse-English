import { afterEach, describe, expect, it, vi } from "vitest";
import { thingsFinished } from "./keep-data";
import { applyCompleteLesson, applyEnroll, applyFinishSession, applyGameRound, applyPlacement, applyStudyTime, emptyState, type ProgressState, type SessionInput } from "./progress-core";
import { BROWSERS } from "./user-agents";

const NOW = new Date("2026-12-25T20:00:00");
const session = (state: ProgressState, over: Partial<SessionInput> = {}) =>
  applyFinishSession(state, { course: "tieng-anh-a1", lesson: "chao-hoi", accuracy: 90, correct: 9, bestCombo: 4, words: [], exercises: [], lessonWords: [], xp: 20, ...over }, NOW);

describe("the things finished in the saved progress", () => {
  it("are none for who has only looked round, played or studied half a session", () => {
    const looked = applyStudyTime(applyGameRound(applyEnroll(emptyState(), "tieng-anh-a1"), 10, NOW), 120, NOW);
    expect(thingsFinished(emptyState())).toBe(0);
    expect(thingsFinished(looked)).toBe(0);
  });

  it("grow with every session: a lesson's, the same one again, a review", () => {
    let state = emptyState();
    let before = 0;
    for (const over of [{}, {}, { course: null, lesson: null }, { course: null, lesson: null }]) {
      state = session(state, over);
      expect(thingsFinished(state)).toBeGreaterThan(before);
      before = thingsFinished(state);
    }
  });

  it("grow with a full lesson and with the level test", () => {
    expect(thingsFinished(applyCompleteLesson(emptyState(), "tieng-anh-a1", "chao-hoi", 80, NOW))).toBe(1);
    expect(thingsFinished(applyPlacement(emptyState(), "A1", "A2", 40, NOW))).toBe(1);
  });
});

describe("asking the browser to keep the data", () => {
  afterEach(() => vi.unstubAllGlobals());

  /** The site opened in the browser `userAgent`, which gives `answer` (null: it knows no such question). */
  const open = async (userAgent = BROWSERS.chromeAndroid, answer: (() => Promise<boolean>) | null = async () => true) => {
    const persist = vi.fn(answer ?? undefined);
    vi.stubGlobal("navigator", { userAgent, storage: answer ? { persist } : undefined });
    vi.resetModules();
    const { askToKeep } = await import("./keep-data");
    /** How often the browser is asked when the learner comes to `path` with so many things finished. */
    return async (path: string, finished: number) => {
      persist.mockClear();
      await askToKeep(finished, path);
      return persist.mock.calls.length;
    };
  };

  it("waits until something is finished, then asks once after each thing more", async () => {
    const at = await open();
    expect(await at("/", 0)).toBe(0);
    expect(await at("/luyen/tieng-anh-a1/chao-hoi", 0)).toBe(0);
    expect(await at("/luyen/tieng-anh-a1/chao-hoi", 1)).toBe(1);
    expect(await at("/", 1)).toBe(0);
    expect(await at("/luyen/on-tap", 2)).toBe(1);
    expect(await at("/luyen/on-tap", 2)).toBe(0);
  });

  it("asks at the start for who comes back with something finished", async () => {
    const at = await open();
    expect(await at("/", 12)).toBe(1);
    expect(await at("/hoc", 12)).toBe(0);
  });

  it("asks nothing over a game, and makes up for it on the next page of the course", async () => {
    const at = await open();
    for (const path of ["/tro-choi", "/tro-choi/nong-trai"]) expect(await at(path, 12), path).toBe(0);
    expect(await at("/", 12)).toBe(1);
  });

  it("leaves out Firefox, which would put the question to the learner; on an iPhone it is Safari inside", async () => {
    const asked = async (name: keyof typeof BROWSERS) => (await open(BROWSERS[name]))("/", 3);
    for (const name of ["firefox", "firefoxAndroid"] as const) expect(await asked(name), name).toBe(0);
    for (const name of ["chromeAndroid", "samsung", "safari", "firefoxIos", "desktop"] as const) expect(await asked(name), name).toBe(1);
  });

  it("disturbs nothing where the browser cannot, refuses or fails", async () => {
    await expect((await open(BROWSERS.safari, null))("/", 1)).resolves.toBe(0);
    await expect((await open(BROWSERS.safari, async () => false))("/", 1)).resolves.toBe(1);
    await expect((await open(BROWSERS.safari, () => Promise.reject(new TypeError("not here"))))("/", 1)).resolves.toBe(1);
  });
});
