import { afterEach, describe, expect, it, vi } from "vitest";
import { loadDraft, parseDraft, saveDraft, savedPlace, type ExerciseProgress, type LessonDraft, type TalkDraft } from "./lesson-draft";

const at = (i: number, more: Partial<ExerciseProgress> = {}): ExerciseProgress => ({ i, correct: 1, score: null, answered: false, answers: { q1: true, q2: false }, ...more });

describe("the place kept in a run of questions", () => {
  /** The first question, with what was answered before still known: the review goes by it. */
  const first = { i: 0, correct: 0, score: null, answers: { q1: true, q2: false } };

  it("is where the run goes on, or the score it ended with", () => {
    expect(savedPlace(undefined, 3)).toBeUndefined();
    for (const i of [0, 1, 2]) expect(savedPlace(at(i), 3), String(i)).toEqual(at(i));
    expect(savedPlace(at(2, { score: 67 }), 3)).toEqual(at(2, { score: 67 }));
  });

  it("beyond the questions the lesson has now, it is the first question", () => {
    expect(savedPlace(at(3), 3)).toEqual(first);
    expect(savedPlace(at(9, { score: 80 }), 3)).toEqual(first);
    // from a draft that did not keep how each question went
    expect(savedPlace({ i: 5, correct: 2, score: null }, 3)).toEqual({ i: 0, correct: 0, score: null });
  });

  it("a score over fewer questions than there are now is not theirs", () => {
    expect(savedPlace(at(1, { score: 100 }), 3)).toEqual(first);
  });

  it("anything that is no place at all is the first question too", () => {
    for (const i of [-1, 1.5, NaN, "2", null]) expect(savedPlace(at(i as number), 3), String(i)).toEqual(first);
  });
});

describe("a lesson left in the middle of its conversation", () => {
  const completed = [true, true, false, false, false, false, false];
  const draft = (more: object = {}) => JSON.stringify({ stepIndex: 2, completed, results: {}, exerciseProgress: { 2: at(1) }, taskProgress: {}, ...more });
  afterEach(() => void vi.unstubAllGlobals());

  it("opens on the same question, from a draft of the days its lines were all shown", () => {
    const d = parseDraft<ExerciseProgress, unknown>(draft(), 7)!;
    expect(d.stepIndex).toBe(2);
    expect(savedPlace(d.exerciseProgress[2], 3)).toEqual(at(1));
    expect(d).not.toHaveProperty("talk");
  });

  it("keeps that its lines were shown, and the places after them", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } });
    const talk: TalkDraft = { shown: true, replies: at(1), hearShown: true, hear: at(0) };
    const kept: LessonDraft = { stepIndex: 2, completed, results: {}, exerciseProgress: { 2: at(1) }, taskProgress: {}, talk };
    saveDraft("a", "l1", kept);
    expect([...store.keys()]).toEqual(["ce:lesson:v1:a/l1"]);
    expect(loadDraft("a", "l1", 7)).toEqual(kept);
  });

  it("is not lost for something odd in it", () => {
    for (const talk of ["x", 3, null, ["shown"]]) {
      const d = parseDraft(draft({ talk }), 7)!;
      expect(d.stepIndex).toBe(2);
      expect(d).not.toHaveProperty("talk");
    }
  });
});
