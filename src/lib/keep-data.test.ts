import { describe, expect, it } from "vitest";
import { thingsFinished } from "./keep-data";
import { applyCompleteLesson, applyEnroll, applyFinishSession, applyGameRound, applyPlacement, applyStudyTime, emptyState, type ProgressState, type SessionInput } from "./progress-core";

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
