import { describe, expect, it } from "vitest";
import { applyFinishSession, applyToggleTopic, emptyState, parseState, savedState, type ProgressState, type SessionInput } from "./progress-core";

const now = new Date("2026-12-26T10:00:00");
const k = (w: string) => `tieng-anh-a1/${w}`;
const bunch = (over: Partial<SessionInput> = {}): SessionInput => ({
  course: null,
  lesson: null,
  accuracy: 100,
  correct: 9,
  bestCombo: 9,
  words: [
    { key: k("aunt"), ok: true },
    { key: k("uncle"), ok: false },
    { key: k("sister"), ok: true },
    { key: k("mother"), ok: false },
  ],
  xp: 10,
  bunch: { topics: ["tieng-anh-a1/gia-dinh"], known: [k("sister"), k("mother")] },
  ...over,
});

describe("a session of new words, once it is over", () => {
  const before: ProgressState = { ...emptyState(), reviews: { n: 3, best: 90, at: "2026-12-25T09:00:00.000Z", run: 2 } };
  const after = applyFinishSession(before, bunch(), now);

  it("files its words: those learned for the next day, those known already for two weeks on", () => {
    expect(after.srs[k("aunt")]).toEqual({ box: 1, due: "2026-12-27" });
    expect(after.srs[k("uncle")]).toEqual({ box: 0, due: "2026-12-27" });
    expect(after.srs[k("sister")]).toEqual({ box: 4, due: "2027-01-11" });
  });
  it("does not take a learner's word for it that a word is known when they got it wrong", () => {
    expect(after.srs[k("mother")]).toEqual({ box: 0, due: "2026-12-27" });
  });
  it("puts its topics into the review", () => {
    expect(after.topics).toEqual(["tieng-anh-a1/gia-dinh"]);
    expect(applyFinishSession(after, bunch(), now).topics).toEqual(["tieng-anh-a1/gia-dinh"]);
  });
  it("is no review: none is counted, and the run of reviews is broken as a lesson breaks it", () => {
    expect(after.reviews).toEqual({ n: 3, best: 90, at: "2026-12-25T09:00:00.000Z", run: 0 });
    expect(after.bunch.at).toBe(now.toISOString());
  });
  it("is a day of study like any session, and joins no course", () => {
    expect(after.streak.current).toBe(1);
    expect(after.daily.sessions).toBe(1);
    expect(after.points).not.toEqual(before.points);
    expect(after.enrolled).toEqual([]);
  });
});

describe("a topic taken out of the review", () => {
  const key = "tieng-anh-a1/gia-dinh";
  it("is kept in mind, so that its words are not brought on again; put back, it is wanted again", () => {
    const on = applyToggleTopic(emptyState(), key);
    expect(on).toMatchObject({ topics: [key], bunch: { off: [] } });
    const off = applyToggleTopic(on, key);
    expect(off).toMatchObject({ topics: [], bunch: { off: [key] } });
    expect(applyToggleTopic(off, key)).toMatchObject({ topics: [key], bunch: { off: [] } });
  });
  it("comes back with a session on it", () => {
    const off = applyToggleTopic(applyToggleTopic(emptyState(), key), key);
    expect(applyFinishSession(off, bunch(), now).bunch.off).toEqual([]);
  });
});

describe("what is kept of the sessions of new words", () => {
  const read = (bunch: unknown) => parseState(JSON.stringify({ ...emptyState(), bunch })).bunch;
  it("is read back", () => {
    const state = applyFinishSession(emptyState(), bunch(), now);
    expect(parseState(JSON.stringify(savedState(state))).bunch).toEqual(state.bunch);
  });
  it("is empty for who has none, or something else in its place", () => {
    // undefined is not written: the field is missing from what is read
    const older = { ...emptyState(), bunch: undefined };
    expect(parseState(JSON.stringify(older)).bunch).toEqual({ at: "", off: [] });
    for (const bad of [null, 3, [], { at: 5, off: "x" }, { at: "yesterday", off: [1] }]) expect(read(bad), JSON.stringify(bad)).toEqual({ at: "", off: [] });
    expect(read({ at: "2026-12-26T03:00:00.000Z", off: ["a/b", 2] })).toEqual({ at: "2026-12-26T03:00:00.000Z", off: ["a/b"] });
  });
});
