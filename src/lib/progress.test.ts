import { afterEach, describe, expect, it, vi } from "vitest";

/** A browser's storage: what is saved, every write to it, and what another tab's write makes the page hear. */
function browser() {
  const store = new Map<string, string>();
  const writes: string[] = [];
  let onStorage: ((e: { key: string | null }) => void) | null = null;
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        writes.push(k);
        store.set(k, v);
      },
    },
    addEventListener: (_: string, fn: (e: { key: string | null }) => void) => (onStorage = fn),
    removeEventListener: () => {},
  });
  return { store, writes, hear: (key: string | null) => onStorage!({ key }) };
}

describe("progress store cross-tab sync", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("drops its cache when another tab clears storage (key === null)", async () => {
    const { store, hear } = browser();
    const mod = await import("./progress");
    const { STORAGE_KEY } = await import("./progress-core");
    mod.progress.enroll("tieng-anh-a1");
    const unsubscribe = mod.__test.subscribe(() => {});
    expect(mod.__test.read().enrolled).toEqual(["tieng-anh-a1"]);
    store.delete(STORAGE_KEY); // another tab ran localStorage.clear()
    hear(null);
    expect(mod.__test.read().enrolled).toEqual([]);
    unsubscribe();
  });

  it("keeps the mistakes, the reviews and the tests when a tab still on the code before them writes", async () => {
    const { store, writes, hear } = browser();
    const mod = await import("./progress");
    const { REVIEW_KEY, STORAGE_KEY } = await import("./progress-core");
    const unsubscribe = mod.__test.subscribe(() => {});
    mod.progress.completeLesson("a", "l1", 50, "lesson", { exercises: [{ key: "a/x1", ok: false }] });
    mod.progress.completeLesson("a", "final", 55, "final", { weak: ["ch1"] });
    const { mistakes, tests } = mod.__test.read();
    expect([Object.keys(mistakes), Object.keys(tests)]).toEqual([["a/x1"], ["a"]]);
    // the old tab reads the progress, drops what it does not know, and saves it with its own change
    const old = JSON.parse(store.get(STORAGE_KEY)!);
    for (const field of ["mistakes", "reviews", "tests"]) delete old[field];
    store.set(STORAGE_KEY, JSON.stringify({ ...old, learnerName: "Lan" }));
    hear(STORAGE_KEY);
    expect(mod.__test.read()).toMatchObject({ learnerName: "Lan", mistakes, tests });
    // what leaves them as they are (the games save often) does not write the copy again
    writes.length = 0;
    mod.progress.addStudyTime(30);
    expect(writes).toEqual([STORAGE_KEY]);
    expect(JSON.parse(store.get(STORAGE_KEY)!)).toMatchObject({ mistakes, tests });
    mod.progress.completeLesson("a", "final", 85, "final", { weak: [] });
    expect(writes).toContain(REVIEW_KEY);
    // a review that leaves no mistake is kept there too: how many came in a row
    mod.progress.finishSession({ course: null, lesson: null, accuracy: 100, correct: 8, bestCombo: 8, words: [], xp: 15 });
    expect(JSON.parse(store.get(REVIEW_KEY)!).reviews).toMatchObject({ n: 1, run: 1 });
    unsubscribe();
  });

  it("hears of a part put aside in another tab, where nothing else changed", async () => {
    const { store, hear } = browser();
    const mod = await import("./progress");
    const { PARTS_KEY } = await import("./progress-core");
    const unsubscribe = mod.__test.subscribe(() => {});
    mod.progress.leaveMarks("a", "l1", ["heard:talk"]);
    // the other tab: the progress itself stays the same text, for which a browser tells no one
    const kept = JSON.parse(store.get(PARTS_KEY)!);
    store.set(PARTS_KEY, JSON.stringify({ ...kept, marks: { ...kept.marks, "a/l2": ["later:own"] } }));
    hear(PARTS_KEY);
    expect(mod.__test.read().parts).toEqual({ "a/l1": ["heard:talk"], "a/l2": ["later:own"] });
    mod.progress.leaveMarks("a", "l1", ["hear"]);
    expect(JSON.parse(store.get(PARTS_KEY)!).marks).toEqual({ "a/l1": ["heard:talk", "hear"], "a/l2": ["later:own"] });
    unsubscribe();
  });

  it("remembers from its first change on which lessons were behind the learner when their course changed", async () => {
    const { store, writes } = browser();
    const { emptyState, PARTS_KEY, savedState, STORAGE_KEY } = await import("./progress-core");
    const { CHANGED_COURSES, courseChanged } = await import("./part-marks");
    const last = courseChanged(CHANGED_COURSES.at(-1)!);
    const at = "2026-12-20T08:00:00.000Z";
    // as saved while only the first course had parts
    store.set(STORAGE_KEY, JSON.stringify(savedState({ ...emptyState(), practiced: { [`${last}/x`]: { n: 3, best: 90, at, covered: true } } })));
    store.set(PARTS_KEY, JSON.stringify({ marks: {}, before: [] }));
    const mod = await import("./progress");
    mod.progress.addStudyTime(30);
    expect(JSON.parse(store.get(PARTS_KEY)!)).toEqual({ marks: {}, before: [`${last}/x`], courses: [...CHANGED_COURSES] });
    // once written, it is not written again with everything else
    writes.length = 0;
    mod.progress.addStudyTime(30);
    expect(writes).toEqual([STORAGE_KEY]);
  });

  it("saves the marks a full lesson leaves, and writes nothing when they were there", async () => {
    const { store, writes } = browser();
    const mod = await import("./progress");
    const { PARTS_KEY } = await import("./progress-core");
    mod.progress.leaveMarks("a", "l1", ["heard:talk"]);
    mod.progress.leaveMarks("a", "l1", ["hear", "heard:hear"]);
    expect(mod.__test.read().parts).toEqual({ "a/l1": ["heard:talk", "hear", "heard:hear"] });
    expect(JSON.parse(store.get(PARTS_KEY)!).marks).toEqual({ "a/l1": ["heard:talk", "hear", "heard:hear"] });
    writes.length = 0;
    mod.progress.leaveMarks("a", "l1", ["heard:talk"]);
    expect(writes).toEqual([]);
  });
});
