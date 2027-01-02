import { describe, expect, it } from "vitest";
import type { Course, Lesson } from "@/content/types";
import { topicsIn } from "./bank";
import { getCourses, summarizeCourse } from "./content";
import { courseStanding, coursePath, currentLevel, isCovered, lessonNeeds, lessonsOf, levelBand, levelOpened, nextCourse, pastTest, REVIEW_HREF, stepAfter, studyStep, wordsMet } from "./learn-path";
import { BUNCH_HREF, knownWords, nextStep, practiceStart, topicsHref } from "./next-step";
import { TAUGHT_AT_ONCE } from "./due";
import { MARKS_OF, PARTS } from "./part-marks";
import { addDays, applyCompleteLesson, applyFinishSession, applyPlacement, customWordKey, emptyState, lessonKey, topicKey, vocabKey, type ProgressState } from "./progress-core";
import { asWhole } from "./test-whole";

const TODAY = "2026-12-23";
const all = (await getCourses()).filter((c) => c.status === "open").map(summarizeCourse);
const by = (slug: string) => all.find((c) => c.slug === slug)!;
const [A1, A2, B1, B2, C1] = ["a1", "a2", "b1", "b2", "c1"].map((l) => by(`tieng-anh-${l}`));
const IPA = all.find((c) => c.goal === "phat-am")!;
const study = (c: Course) => lessonsOf(c).filter((l) => !l.final);
const final = (c: Course) => lessonsOf(c).find((l) => l.final)!;
const at = (day: string, h = 8) => new Date(`${day}T${String(h).padStart(2, "0")}:00:00`);

const EVERY_PART = [...PARTS, ...PARTS.flatMap((p) => MARKS_OF[p])];
/** The lessons behind the learner, all their short sessions done where they have parts. */
const cover = (s: ProgressState, c: Course, lessons: Lesson[], day = "2026-12-01"): ProgressState => ({
  ...s,
  parts: { ...s.parts, ...Object.fromEntries(lessons.filter((l) => l.parts).map((l) => [lessonKey(c.slug, l.slug), EVERY_PART])) },
  practiced: { ...s.practiced, ...Object.fromEntries(lessons.map((l) => [lessonKey(c.slug, l.slug), { n: 2, best: 90, at: at(day).toISOString(), covered: true }])) },
});
const test = (s: ProgressState, c: Course, score: number, weak: string[] = [], day = "2026-12-10") => applyCompleteLesson(s, c.slug, final(c).slug, score, at(day), "final", { weak });
const practise = (s: ProgressState, c: Course, l: Lesson, day = "2026-12-12") => applyFinishSession(s, { course: c.slug, lesson: l.slug, accuracy: 90, correct: 9, bestCombo: 3, words: [], xp: 10 }, at(day));
const where = (s: ProgressState) => {
  const x = studyStep(all, s)!;
  return [x.kind, x.course.slug, x.kind === "done" ? null : x.lesson.slug, x.kind === "lesson" && x.levelUp];
};

describe("the word bank of a course", () => {
  it("opens on the course's own topics, or on the list of courses for one that has none", () => {
    expect(topicsHref(A1)).toBe("/tu-vung/tieng-anh-a1");
    expect(topicsHref(IPA)).toBe("/tu-vung");
  });
});

describe("what to study next", () => {
  it("starts with A1's first lesson, and goes on to the first one not behind the learner", () => {
    expect(where(emptyState())).toEqual(["lesson", A1.slug, study(A1)[0].slug, false]);
    expect(where(cover(emptyState(), A1, study(A1).slice(0, 3)))).toEqual(["lesson", A1.slug, study(A1)[3].slug, false]);
  });

  it("asks for the level's test once every lesson is behind the learner: practice alone never levels up", () => {
    const s = cover(emptyState(), A1, study(A1));
    expect(where(s)).toEqual(["test", A1.slug, final(A1).slug, false]);
  });

  it("a passed test opens the next level at its first lesson, called a level up until a lesson of it is begun", () => {
    const s = test(cover(emptyState(), A1, study(A1)), A1, 70);
    expect(where(s)).toEqual(["lesson", A2.slug, study(A2)[0].slug, true]);
    expect(where(practise(s, A2, study(A2)[0]))).toEqual(["lesson", A2.slug, study(A2)[0].slug, false]);
    // its test tried once is no beginning: nothing was studied there
    expect(where(test(test(emptyState(), A2, 40, [], "2026-12-05"), A1, 80))).toEqual(["lesson", A2.slug, study(A2)[0].slug, true]);
    // but a lesson of it done before the pass is one: B1 looked into, back to A1, then A2's test passed early
    const lookedInto = practise(practise(emptyState(), B1, study(B1)[0], "2026-12-01"), A1, study(A1)[0], "2026-12-05");
    expect(where(test(lookedInto, A2, 85))).toEqual(["lesson", B1.slug, study(B1)[0].slug, false]);
    // nor is it one for who was on that level already, put there by the placement test
    const placedOnB1 = applyPlacement(emptyState(), "A1", "B1", 50, at("2026-12-01"));
    for (const s of [placedOnB1, practise(placedOnB1, IPA, study(IPA)[0], "2026-12-05")]) expect(where(test(s, A2, 85))).toEqual(["lesson", B1.slug, study(B1)[0].slug, false]);
    // nor for who had passed the last level before going back to the one below
    const c1First = practise(test(emptyState(), C1, 80, [], "2026-12-01"), B2, study(B2)[0], "2026-12-02");
    expect(where(test(c1First, B2, 85))).toEqual(["lesson", C1.slug, study(C1)[0].slug, false]);
  });

  it("a test passed early levels up too, with the lessons skipped left open", () => {
    const s = test(cover(emptyState(), A1, study(A1).slice(0, 5)), A1, 85);
    expect(where(s)).toEqual(["lesson", A2.slug, study(A2)[0].slug, true]);
    expect(courseStanding(A1, s)).toMatchObject({ covered: 5, passed: true, next: study(A1)[5] });
  });

  it("looking back at a level already passed does not start the next one over", () => {
    let s = test(cover(emptyState(), A1, study(A1)), A1, 80);
    s = cover(s, A2, study(A2).slice(0, 4), "2026-12-11");
    s = practise(s, A1, study(A1)[0], "2026-12-20");
    expect(where(s)).toEqual(["lesson", A2.slug, study(A2)[4].slug, false]);
  });

  it("after a failed test, goes over the weak chapters one by one, then offers the test again", () => {
    const [c1, c2] = A1.modules.map((m) => m.lessons.find((l) => l.review)!);
    let s = test(cover(emptyState(), A1, study(A1)), A1, 55, [c1.slug, c2.slug]);
    expect(where(s)).toEqual(["chapter", A1.slug, c1.slug, false]);
    s = practise(s, A1, c1);
    expect(where(s)).toEqual(["chapter", A1.slug, c2.slug, false]);
    // the chapter's review done in full counts as well, though it was done before
    s = applyCompleteLesson(s, A1.slug, c2.slug, 80, at("2026-12-13"), "review");
    const next = studyStep(all, s)!;
    expect(next).toMatchObject({ kind: "test", again: true });
    // and failing again starts over with the chapters weak that time
    s = test(s, A1, 60, [c2.slug], "2026-12-14");
    expect(where(s)).toEqual(["chapter", A1.slug, c2.slug, false]);
  });

  it("the test may be left for later: the next level's lessons are a tap away, and it stays to be taken", () => {
    const [c1] = A1.modules.map((m) => m.lessons.find((l) => l.review)!);
    const past = (s: ProgressState) => {
      const x = pastTest(all, s, studyStep(all, s)!);
      return x && [x.course.slug, x.lesson.slug];
    };
    const ready = cover(emptyState(), A1, study(A1));
    expect(past(ready)).toEqual([A2.slug, study(A2)[0].slug]);
    // the first lesson there that is not behind them, and just as well before going over a chapter
    expect(past(cover(ready, A2, study(A2).slice(0, 2), "2026-11-01"))).toEqual([A2.slug, study(A2)[2].slug]);
    const failed = test(ready, A1, 55, [c1.slug]);
    expect([studyStep(all, failed)!.kind, past(failed)]).toEqual(["chapter", [A2.slug, study(A2)[0].slug]]);
    // to a lesson, not to a chapter's review waiting before it: that would leave them on the level they were
    const chapter = A2.modules[0].lessons;
    const reviewNext = cover(ready, A2, chapter.filter((l) => !l.review), "2026-11-01");
    const second = A2.modules[1].lessons[0];
    expect([courseStanding(A2, reviewNext).next!.review, past(reviewNext)]).toEqual([true, [A2.slug, second.slug]]);
    expect(where(practise(reviewNext, A2, second))[1]).toBe(A2.slug);
    expect(past(cover(ready, A2, study(A2).filter((l) => !l.review), "2026-11-01"))).toBeNull();
    // once they are studying there, that is where they are
    expect(where(practise(ready, A2, study(A2)[0]))).toEqual(["lesson", A2.slug, study(A2)[0].slug, false]);
    // nothing to leave on a lesson, and nothing beyond C1
    expect(past(emptyState())).toBeNull();
    const last = cover(emptyState(), C1, study(C1));
    expect([studyStep(all, last)!.kind, past(last)]).toEqual(["test", null]);
    // a level passed already is gone past as well: a lesson there would change nothing
    const a2First = cover(test(emptyState(), A2, 80, [], "2026-11-01"), A1, study(A1));
    expect([where(a2First).slice(0, 2), past(a2First)]).toEqual([["test", A1.slug], [B1.slug, study(B1)[0].slug]]);
    expect(past(cover([B1, B2, C1].reduce((s, c) => test(s, c, 80, [], "2026-11-01"), a2First), A1, study(A1)))).toBeNull();
  });

  it("a test failed before all lessons were behind the learner leaves them the path they were on", () => {
    const s = test(cover(emptyState(), A1, study(A1).slice(0, 5)), A1, 20, A1.modules.flatMap((m) => m.lessons.filter((l) => l.review).map((l) => l.slug)));
    expect(where(s)).toEqual(["lesson", A1.slug, study(A1)[5].slug, false]);
  });

  it("one failed before chapters were kept is offered again", () => {
    const s: ProgressState = { ...cover(emptyState(), A1, study(A1)), lessons: { [lessonKey(A1.slug, final(A1).slug)]: { done: true, score: 45, completedAt: "2026-12-05T00:00:00.000Z" } } };
    expect(studyStep(all, s)).toMatchObject({ kind: "test", again: true, best: 45 });
    // also to who had left the level for the pronunciation course before it, not to who went there after
    expect(where(practise(s, IPA, study(IPA)[0], "2026-12-04"))).toEqual(["test", A1.slug, final(A1).slug, false]);
    expect(where(practise(s, IPA, study(IPA)[0], "2026-12-06"))[1]).toBe(IPA.slug);
    // and one passed then, on a level above, has taken the learner there
    const above: ProgressState = { ...cover(emptyState(), A1, study(A1).slice(0, 5)), lessons: { [lessonKey(A2.slug, final(A2).slug)]: { done: true, score: 85, completedAt: "2026-12-05T00:00:00.000Z" } } };
    expect(where(above)).toEqual(["lesson", B1.slug, study(B1)[0].slug, true]);
  });

  it("has an end: C1 passed, its lessons left, then nothing", () => {
    const s = test(cover(emptyState(), C1, study(C1).slice(0, 20)), C1, 75);
    expect(where(s)).toEqual(["lesson", C1.slug, study(C1)[20].slug, false]);
    expect(where(cover(s, C1, study(C1)))).toEqual(["done", C1.slug, null, false]);
  });
});

describe("the level the learner is on", () => {
  const placed = (s: ProgressState, start: "A2" | "B1", day: string) => applyPlacement(s, "A1", start, 50, at(day));

  it("is where they studied last, or what a placement test taken since says", () => {
    const tried = practise(emptyState(), A1, study(A1)[0], "2026-12-05");
    expect(where(placed(tried, "B1", "2026-12-06"))).toEqual(["lesson", B1.slug, study(B1)[0].slug, false]);
    // studying another level after the test counts over it
    expect(where(practise(placed(emptyState(), "B1", "2026-12-06"), A2, study(A2)[0], "2026-12-07"))[1]).toBe(A2.slug);
  });

  it("does not follow a chapter review, which goes over what was learned: a placement test sends learners to those of lower levels", () => {
    const review = A2.modules[0].lessons.find((l) => l.review)!;
    const b1 = placed(emptyState(), "B1", "2026-12-06");
    expect(where(practise(b1, A2, review, "2026-12-07"))).toEqual(["lesson", B1.slug, study(B1)[0].slug, false]);
    const studying = practise(b1, B1, study(B1)[0], "2026-12-07");
    expect(where(practise(studying, A2, review, "2026-12-08"))[1]).toBe(B1.slug);
    expect(where(applyCompleteLesson(studying, A2.slug, review.slug, 80, at("2026-12-08"), "review"))[1]).toBe(B1.slug);
    // nor one of the pronunciation course, which is studied by its lessons
    const sounds = IPA.modules[0].lessons.find((l) => l.review)!;
    expect(where(practise(studying, IPA, sounds, "2026-12-08"))[1]).toBe(B1.slug);
    expect(where(practise(practise(studying, IPA, study(IPA)[0], "2026-12-08"), IPA, sounds, "2026-12-09"))[1]).toBe(IPA.slug);
    // one of their own level does no more than any other day of study there, and with nothing else done it is a start
    expect(where(practise(studying, B1, B1.modules[0].lessons.find((l) => l.review)!, "2026-12-09"))[1]).toBe(B1.slug);
    expect(where(practise(emptyState(), A2, review, "2026-12-07"))[1]).toBe(A2.slug);
  });

  it("the pronunciation course leads back to the level studied before it, else the placement's, else A1", () => {
    const done = (s: ProgressState) => cover(s, IPA, study(IPA), "2026-12-15");
    expect(where(done(emptyState()))).toEqual(["lesson", A1.slug, study(A1)[0].slug, false]);
    expect(where(done(cover(emptyState(), B1, study(B1).slice(0, 8), "2026-12-02")))).toEqual(["lesson", B1.slug, study(B1)[8].slug, false]);
    expect(where(done(placed(emptyState(), "A2", "2026-12-02")))[1]).toBe(A2.slug);
    // opening a lesson's page joins its course: a look at a higher level says nothing about the learner's
    expect(where({ ...done(emptyState()), enrolled: [IPA, A1, A2, C1].map((c) => c.slug) })).toEqual(["lesson", A1.slug, study(A1)[0].slug, false]);
    expect(nextCourse(all, A1)!.slug).toBe(A2.slug);
    expect(nextCourse(all, C1)).toBeNull();
  });

  it("a test tried below it does not move the learner, passed or failed", () => {
    const b1 = practise(emptyState(), B1, study(B1)[0], "2026-12-05");
    for (const score of [30, 90]) {
      expect(where(test(b1, A1, score, [], "2026-12-10")), `${score}%`).toEqual(["lesson", B1.slug, study(B1)[0].slug, false]);
      // nor a learner the placement test put there, who has not begun
      expect(where(test(placed(emptyState(), "B1", "2026-12-06"), A1, score, [], "2026-12-10"))[1], `${score}%, placed`).toBe(B1.slug);
    }
    // nor does the pronunciation course's, which is no level
    for (const score of [30, 90]) expect(where(test(b1, IPA, score, [], "2026-12-10"))[1], `${score}%, sounds`).toBe(B1.slug);
    // above it, only a pass does: a test failed there says they are not
    expect(where(test(b1, B2, 30, [], "2026-12-10"))[1]).toBe(B1.slug);
    expect(where(test(b1, B2, 90, [], "2026-12-10"))).toEqual(["lesson", C1.slug, study(C1)[0].slug, true]);
    // the test of their own level does, from the pronunciation course as well
    const mine = test(practise(cover(emptyState(), A1, study(A1)), IPA, study(IPA)[0], "2026-12-05"), A1, 40, ["on-tap-chuong-1"], "2026-12-10");
    expect(where(mine)).toEqual(["chapter", A1.slug, "on-tap-chuong-1", false]);
    // each time it is taken: the lesson's own date stays that of the first
    expect(where(test(practise(mine, IPA, study(IPA)[1], "2026-12-12"), A1, 50, ["on-tap-chuong-2"], "2026-12-14"))).toEqual(["chapter", A1.slug, "on-tap-chuong-2", false]);
    // and going back to study the lower level counts, as anywhere
    expect(where(practise(test(b1, A1, 30, [], "2026-12-10"), A1, study(A1)[0], "2026-12-11"))[1]).toBe(A1.slug);
  });

  it("nor does one tried below a level just passed, the next one not begun", () => {
    const weak = ["on-tap-chuong-1"];
    const b1Passed = test(cover(placed(emptyState(), "B1", "2026-12-01"), B1, study(B1), "2026-12-05"), B1, 85);
    const c1Passed = test(cover(emptyState(), C1, study(C1)), C1, 85);
    const a1FailedA2Passed = test(cover(test(cover(emptyState(), A1, study(A1)), A1, 50, weak, "2026-12-05"), A2, study(A2), "2026-12-08"), A2, 85);
    const learners = { b1Passed, c1Passed, a1FailedA2Passed };
    const tried = (score: number) => Object.fromEntries(Object.entries(learners).map(([name, s]) => [name, where(test(s, A1, score, weak, "2026-12-11"))]));
    const stays = {
      b1Passed: ["lesson", B2.slug, study(B2)[0].slug, true],
      c1Passed: ["done", C1.slug, null, false],
      a1FailedA2Passed: ["lesson", B1.slug, study(B1)[0].slug, true],
    };
    expect([tried(30), tried(90)]).toEqual([stays, stays]);
    // going back to study a level below is something else
    const back = practise(b1Passed, A2, study(A2)[0], "2026-12-11");
    expect(where(back)[1]).toBe(A2.slug);
    expect(where(test(back, A1, 90, [], "2026-12-12"))[1]).toBe(A2.slug);
  });

  it("nor does a lesson gone over on a level already passed", () => {
    const passed = test(cover(emptyState(), A1, study(A1)), A1, 80);
    const b1 = practise(placed(passed, "B1", "2026-12-11"), B1, study(B1)[0], "2026-12-12");
    expect(where(practise(b1, A1, study(A1)[3], "2026-12-20"))).toEqual(["lesson", B1.slug, study(B1)[0].slug, false]);
    // the pronunciation course is no level: passed or not, its lessons are studied to the end
    const ipa = practise(test(practise(emptyState(), A1, study(A1)[0], "2026-12-04"), IPA, 90, [], "2026-12-05"), IPA, study(IPA)[0], "2026-12-06");
    expect(where(ipa)[1]).toBe(IPA.slug);
  });

  it("any lesson of a level, one just passed too, any pass and their own test bring them back from the pronunciation course", () => {
    const [day1, day2, day3, day4] = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"];
    const sounds = (s: ProgressState) => practise(s, IPA, study(IPA)[0], day3);
    // B1 passed early, then one of its lessons never opened before, as the certificate asks
    const early = sounds(test(placed(emptyState(), "B1", day1), B1, 80, [], day2));
    expect(where(early)[1]).toBe(IPA.slug);
    expect(where(practise(early, B1, study(B1)[1], day4))).toEqual(["lesson", B2.slug, study(B2)[0].slug, true]);
    // a lower level's test passed
    expect(where(test(sounds(practise(emptyState(), A2, study(A2)[0], day1)), A1, 80, [], day4))[1]).toBe(A2.slug);
    // their own test failed or a chapter of theirs gone over, on the level a pass has opened; another level's leave them where they are
    const a2 = sounds(test(emptyState(), A1, 80, [], day1));
    const chapter = (c: Course) => c.modules[0].lessons.find((l) => l.review)!;
    for (const tried of [(c: Course) => test(a2, c, 40, [], day4), (c: Course) => practise(a2, c, chapter(c), day4)]) {
      expect(where(tried(A2))[1]).toBe(A2.slug);
      expect([A1, B2].map((c) => where(tried(c))[1])).toEqual([IPA.slug, IPA.slug]);
    }
  });

  it("goes on past a level passed when one of its lessons is studied from below it: the last lesson decides", () => {
    const b1 = practise(test(cover(emptyState(), B2, study(B2).slice(0, 5)), B2, 80, [], "2026-12-02"), B1, study(B1)[0], "2026-12-03");
    expect(where(b1)[1]).toBe(B1.slug);
    expect(where(practise(b1, B2, study(B2)[6], "2026-12-04"))).toEqual(["lesson", C1.slug, study(C1)[0].slug, true]);
  });

  it("stays on the level a pass opened though the lessons before it are gone over again: the day each was first done is kept", () => {
    const [day1, day2, day3, day4] = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"];
    const a1 = (s: ProgressState) => practise(test(practise(s, A1, study(A1)[0], day2), A1, 80, [], day3), A1, study(A1)[0], day4);
    for (const above of [practise(emptyState(), B1, study(B1)[0], day1), placed(emptyState(), "B1", day1)]) expect(where(a1(above))).toEqual(["lesson", A2.slug, study(A2)[0].slug, true]);
  });

  it("goes on from the level just passed to the very next one, though a higher one was tried before it", () => {
    const [day1, day2] = ["2026-12-01", "2026-12-02"];
    const a1 = (s: ProgressState) => test(cover(s, A1, study(A1), day2), A1, 85);
    const opensA2 = ["lesson", A2.slug, study(A2)[0].slug, true];
    // found B1 too hard after a session, or was put there and would rather begin at the beginning
    expect(where(a1(practise(emptyState(), B1, study(B1)[0], day1)))).toEqual(opensA2);
    expect(where(a1(placed(emptyState(), "B1", day1)))).toEqual(opensA2);
    // nor does the pronunciation course left before it come back
    expect(where(a1(practise(practise(emptyState(), B1, study(B1)[0], "2026-11-01"), IPA, study(IPA)[0], day1)))).toEqual(opensA2);
  });

  it("goes back to C1 with its lessons left, though it is passed: no level comes after it", () => {
    const passed = test(cover(emptyState(), C1, study(C1).slice(0, 4), "2026-12-01"), C1, 80, [], "2026-12-05");
    for (const [course, lesson] of [[IPA, study(IPA)[0]], [B2, study(B2)[0]]] as const) {
      const away = practise(passed, course, lesson, "2026-12-06");
      expect(where(away)[1]).toBe(course.slug);
      expect(where(practise(away, C1, study(C1)[4], "2026-12-07"))[1], course.slug).toBe(C1.slug);
    }
  });

  it("follows a placement test taken again, to a level passed as well", () => {
    const onA2 = practise(test(emptyState(), B1, 85, [], "2026-12-01"), A2, study(A2)[0], "2026-12-02");
    expect(where(onA2)[1]).toBe(A2.slug);
    expect(where(placed(onA2, "B1", "2026-12-03"))).toEqual(["lesson", B2.slug, study(B2)[0].slug, true]);
    // from above it too: the next level not passed
    const onC1 = practise(test(emptyState(), B1, 85, [], "2026-12-01"), C1, study(C1)[0], "2026-12-02");
    expect(where(placed(onC1, "B1", "2026-12-03"))).toEqual(["lesson", B2.slug, study(B2)[0].slug, true]);
  });

  it("is what following every step as it is made gives, in whatever order they come", () => {
    // the first chapter and the test of each course are enough, and far quicker
    const few = all.map((c): Course => ({ ...c, modules: [c.modules[0], c.modules[c.modules.length - 1]] }));
    const thin = (course: Course) => few.find((c) => c.slug === course.slug)!;
    const path = [A1, A2, B1, B2, C1].map(thin);
    const [a1, a2, b1, b2, c1] = path;
    const ipa = thin(IPA);
    /** The level, by its place on the path (-1: none yet), whether a pass opened it, whether the pronunciation course came after it, and the levels passed. */
    type Now = { level: number; opened: boolean; ipa: boolean; passed: number[] };
    type Act = { name: string; to: (now: Now) => Now; make: (s: ProgressState, day: string) => ProgressState; pass?: Course };
    /** On this level, or on the next one not passed; back from the pronunciation course. */
    const on = (now: Now, level: number): Now => {
      let to = level;
      while (now.passed.includes(to) && to < path.length - 1) to++;
      return { ...now, level: to, opened: to !== level && !now.passed.includes(to), ipa: false };
    };
    /** Past this level, for who is not above it already. */
    const past = (now: Now, level: number): Now => {
      const then = on(now, Math.max(now.level, level));
      return then.level === now.level && level !== now.level ? { ...then, opened: now.opened } : then;
    };
    const actsOn = (levels: Course[]): Act[] => [
      ...levels.flatMap((c): Act[] => {
        const n = path.indexOf(c);
        const review = c.modules[0].lessons.find((l) => l.review)!;
        return [
          { name: `go over ${c.level}`, make: (s, day) => practise(s, c, review, day), to: (now) => (n === now.level ? { ...now, ipa: false } : now) },
          { name: `study ${c.level}`, make: (s, day) => practise(s, c, study(c)[0], day), to: (now) => (now.passed.includes(n) ? past(now, n) : on(now, n)) },
          { name: `pass ${c.level}`, pass: c, make: (s, day) => test(s, c, 85, [], day), to: (now) => (now.passed.includes(n) ? now : past({ ...now, passed: [...now.passed, n] }, n)) },
          { name: `fail ${c.level}`, make: (s, day) => test(s, c, 40, [], day), to: (now) => (now.passed.includes(n) || n !== now.level ? now : { ...now, ipa: false }) },
        ];
      }),
      { name: "study IPA", make: (s, day) => practise(s, ipa, study(ipa)[0], day), to: (now) => ({ ...now, ipa: true }) },
      { name: "go over IPA", make: (s, day) => practise(s, ipa, ipa.modules[0].lessons.find((l) => l.review)!, day), to: (now) => now },
      { name: "pass IPA", make: (s, day) => test(s, ipa, 85, [], day), to: (now) => now },
      { name: "placed at B1", make: (s, day) => placed(s, "B1", day), to: (now) => on(now, path.indexOf(b1)) },
    ];
    const wrong: string[] = [];
    let steps = 0;
    const follow = (acts: Act[], most: number, s: ProgressState, now: Now, names: string[]) => {
      if (names.length === most) return;
      for (const act of acts) {
        const [next, then, done] = [act.make(s, `2026-12-0${names.length + 1}`), act.to(now), [...names, act.name]];
        const expected = then.ipa ? ipa : path[then.level];
        // the level a test promises beforehand is the one a pass then brings, and a level that opens was promised
        if (act.pass) {
          const [said, was, is] = [levelOpened(few, act.pass, s), currentLevel(few, s), studyStep(few, next)!.course];
          const opened = is !== was && is === nextCourse(few, act.pass) && !courseStanding(is, s).passed;
          if (opened ? said !== is.level : said !== null) wrong.push(`${done.join(", ")}: said ${said}, came to ${is.slug}`);
        }
        // who only ever failed tests or went over chapters is on no level: the course joined last is offered
        if (then.level >= 0 || then.ipa) {
          steps++;
          const got = studyStep(few, next)!;
          if (got.course !== expected) wrong.push(`${done.join(", ")}: ${got.course.slug} instead of ${expected.slug}`);
          // a level up is said of a level that a pass opened, until something is done there
          const begun = done.some((n) => n === `study ${expected.level}` || n === `go over ${expected.level}`);
          if ((got.kind === "lesson" && got.levelUp) !== (then.opened && !then.ipa && !begun)) wrong.push(`${done.join(", ")}: a level up or not, on ${expected.slug}`);
        }
        follow(acts, most, next, then, done);
      }
    };
    const from = (acts: Act[], most: number) => follow(acts, most, emptyState(), { level: -1, opened: false, ipa: false, passed: [] }, []);
    from(actsOn([a1, a2, b1]), 3);
    from(actsOn([a2, b2, c1]), 3);
    from(actsOn([b1, c1]), 3);
    from(actsOn([a1, b1]), 4);
    expect(steps).toBeGreaterThan(20_000);
    expect(wrong).toEqual([]);
  }, 60_000);

  it("a course only joined counts when nothing was studied", () => {
    expect(where({ ...emptyState(), enrolled: [A1.slug, B2.slug] })[1]).toBe(B2.slug);
  });

  it("every level shows how it was passed, and what is still unproven below", () => {
    const bandOf = (s: ProgressState) => levelBand(all, s).map((b) => b.state);
    expect(bandOf(emptyState())).toEqual(["current", "ahead", "ahead", "ahead", "ahead"]);
    expect(bandOf(test(cover(emptyState(), A1, study(A1)), A1, 80))).toEqual(["passed", "current", "ahead", "ahead", "ahead"]);
    expect(bandOf(placed(emptyState(), "B1", "2026-12-06"))).toEqual(["placed", "placed", "current", "ahead", "ahead"]);
    // working on B1 with nothing said about the levels below
    expect(bandOf(practise(emptyState(), B1, study(B1)[0]))).toEqual(["open", "open", "current", "ahead", "ahead"]);
    // a pass settles the levels below it
    expect(bandOf(test(practise(emptyState(), A2, study(A2)[0]), A2, 90))).toEqual(["placed", "passed", "current", "ahead", "ahead"]);
    expect(bandOf(test(emptyState(), C1, 90))).toEqual(["placed", "placed", "placed", "placed", "passed"]);
  });

  it("on the pronunciation course, no level is called studied that was not begun", () => {
    const bandOf = (s: ProgressState) => levelBand(all, s).map((b) => b.state);
    const ipa = (s: ProgressState) => practise(s, IPA, study(IPA)[0], "2026-12-20");
    expect(bandOf(ipa(emptyState()))).toEqual(["ahead", "ahead", "ahead", "ahead", "ahead"]);
    expect(bandOf({ ...ipa(emptyState()), enrolled: [IPA.slug, C1.slug] })).toEqual(["ahead", "ahead", "ahead", "ahead", "ahead"]);
    expect(bandOf(ipa(placed(emptyState(), "B1", "2026-12-06")))).toEqual(["placed", "placed", "ahead", "ahead", "ahead"]);
    const a2 = test(cover(emptyState(), A1, study(A1)), A1, 80);
    expect(bandOf(ipa(a2))).toEqual(["passed", "ahead", "ahead", "ahead", "ahead"]);
    expect(bandOf(ipa(test(a2, A2, 40, [], "2026-12-11")))).toEqual(["passed", "ahead", "ahead", "ahead", "ahead"]);
    expect(bandOf(ipa(practise(emptyState(), A2, study(A2)[0])))).toEqual(["open", "current", "ahead", "ahead", "ahead"]);
  });
});

describe("the way on from a full lesson", () => {
  const after = (s: ProgressState, l: Lesson) => {
    const x = stepAfter(A1, l, s)!;
    return [x.kind, x.kind === "done" ? null : x.lesson.slug];
  };
  const done = (s: ProgressState, l: Lesson) => applyCompleteLesson(s, A1.slug, l.slug, 80, at("2026-12-13"), l.review ? "review" : "lesson");

  it("is the lesson after it, for a learner who began in the middle too", () => {
    expect(after(done(emptyState(), study(A1)[0]), study(A1)[0])).toEqual(["lesson", study(A1)[1].slug]);
    expect(after(done(emptyState(), study(A1)[6]), study(A1)[6])).toEqual(["lesson", study(A1)[7].slug]);
  });

  it("skips those already behind the learner", () => {
    const s = done(cover(emptyState(), A1, study(A1).slice(0, 5)), study(A1)[2]);
    expect(after(s, study(A1)[2])).toEqual(["lesson", study(A1)[5].slug]);
  });

  it("after the last one, is what was skipped, then the test", () => {
    const last = study(A1).at(-1)!;
    expect(after(done(cover(emptyState(), A1, study(A1).slice(1, -1)), last), last)).toEqual(["lesson", study(A1)[0].slug]);
    expect(after(done(cover(emptyState(), A1, study(A1).slice(0, -1)), last), last)).toEqual(["test", final(A1).slug]);
  });
});

describe("the way on from a full lesson, once the level is passed", () => {
  const done = (s: ProgressState, l: Lesson) => applyCompleteLesson(s, A1.slug, l.slug, 80, at("2026-12-13"), l.review ? "review" : "lesson");
  const next = (s: ProgressState, l: Lesson) => {
    const x = stepAfter(A1, l, s)!;
    return x.kind === "lesson" ? x.lesson.slug : x.kind;
  };
  const passed = test(cover(emptyState(), A1, study(A1)), A1, 85);

  it("is the next one its certificate still needs, to the last of them", () => {
    let s = passed;
    const met: string[] = [];
    let l = study(A1)[0];
    for (let i = 0; i < study(A1).length; i++) {
      met.push(l.slug);
      s = done(s, l);
      const slug = next(s, l);
      if (i === study(A1).length - 1) expect(slug).toBe("done");
      else l = study(A1).find((x) => x.slug === slug)!;
    }
    expect(met).toEqual(study(A1).map((x) => x.slug));
  });

  it("follows on from the lesson just done, not from the first never opened: a level passed early has some left further on", () => {
    let s = test(cover(emptyState(), A1, study(A1).slice(0, 10)), A1, 85);
    let l = study(A1)[0];
    const met = [l.slug];
    for (let i = 1; i < study(A1).length; i++) {
      s = done(s, l);
      l = study(A1).find((x) => x.slug === next(s, l))!;
      met.push(l.slug);
    }
    expect(met).toEqual(study(A1).map((x) => x.slug));
  });

  it("goes back to those skipped after the last one", () => {
    // from the lesson just done, not from the first
    expect(next(done(passed, study(A1)[6]), study(A1)[6])).toBe(study(A1)[7].slug);
    const last = study(A1).at(-1)!;
    expect(next(done(done(passed, study(A1)[0]), last), last)).toBe(study(A1)[1].slug);
  });
});

describe("a course's standing, the same on every page", () => {
  it("counts the lessons behind the learner, the test apart", () => {
    const s = test(cover(emptyState(), A1, study(A1).slice(0, 11)), A1, 55, []);
    expect(courseStanding(A1, s)).toEqual({ covered: 11, total: study(A1).length, percent: 42, full: 0, next: study(A1)[11], test: final(A1), best: 55, passed: false });
    expect(courseStanding(A1, emptyState())).toMatchObject({ covered: 0, percent: 0, best: null, passed: false });
  });

  it("never reads 100% with a lesson left", () => {
    expect(courseStanding(A1, cover(emptyState(), A1, study(A1).slice(1))).percent).toBeLessThan(100);
    expect(courseStanding(A1, cover(emptyState(), A1, study(A1))).percent).toBe(100);
  });

  it("on the path, a failed test is not behind the learner and its chapter is not done", () => {
    const node = (s: ProgressState) => coursePath(A1, s, null).flatMap((c) => c.nodes).find((n) => n.kind === "final")!;
    expect(node(test(emptyState(), A1, 55))).toMatchObject({ covered: false, best: 55 });
    expect(node(test(emptyState(), A1, 75))).toMatchObject({ covered: true, best: 75 });
    expect(node(test(emptyState(), A1, 70))).toMatchObject({ covered: true, best: 70 });
    expect(node(emptyState())).toMatchObject({ covered: false, best: null });
  });
});

describe("old things first", () => {
  const words = lessonsOf(A1).flatMap((l) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words : []))).map((w) => vocabKey(A1.slug, w.word));
  const due = (n: number, s: ProgressState = cover(emptyState(), A1, study(A1).slice(0, 3))): ProgressState => ({
    ...s,
    srs: Object.fromEntries(words.slice(0, n).map((k) => [k, { box: 1, due: TODAY }])),
  });

  it("a review comes before the lesson from twenty-two words due, and says what it asks and what it leaves", () => {
    expect(nextStep(all, due(21), TODAY)).toMatchObject({ reviewFirst: false, review: { words: 21, mistakes: 0, left: 0 } });
    expect(nextStep(all, due(22), TODAY)).toMatchObject({ reviewFirst: true, review: { words: 22, mistakes: 0, left: 0 } });
    expect(nextStep(all, due(60), TODAY)).toMatchObject({ reviewFirst: true, review: { words: 30, mistakes: 0, left: 30 } });
    // the lesson stays known: the way on is always beside the review
    expect(nextStep(all, due(60), TODAY)!.study).toMatchObject({ kind: "lesson", lesson: study(A1)[3] });
  });

  it("mistakes count, four of them in a review", () => {
    const s = { ...due(18), mistakes: Object.fromEntries(["a", "b", "c", "d", "e"].map((k) => [`${A1.slug}/${k}`, { box: 0, due: TODAY }])) };
    expect(nextStep(all, s, TODAY)).toMatchObject({ reviewFirst: true, review: { words: 18, mistakes: 4, left: 0 } });
  });

  it("the words of lessons done in full wait to be asked a first time: twenty-two of them bring a review, one lesson's worth at a time", () => {
    const full = (n: number) => study(A1).slice(0, n).reduce((s, l, i) => applyCompleteLesson(s, A1.slug, l.slug, 90, at("2026-12-20", 8 + i)), emptyState());
    // the lessons done before one is a chapter to go over, which has no words of its own
    const some = study(A1).slice(0, study(A1).findIndex((l) => l.review)).length;
    const taught = study(A1).slice(0, some).reduce((n, l) => n + wordsMet(emptyState(), A1, l).total, 0);
    expect(taught).toBeGreaterThan(22);
    expect(nextStep(all, full(1), TODAY)!.reviewFirst).toBe(false);
    const many = nextStep(all, full(some), TODAY)!;
    expect(many).toMatchObject({ reviewFirst: true, review: { words: 0, mistakes: 0, taught: TAUGHT_AT_ONCE, left: taught - TAUGHT_AT_ONCE } });
    expect(many.study).toMatchObject({ kind: "lesson", lesson: study(A1)[some] });
    // right after one, a lesson has its turn
    expect(nextStep(all, { ...full(4), reviews: { n: 1, best: 90, at: "2026-12-22T00:00:00.000Z", run: 1 } }, TODAY)!.reviewFirst).toBe(false);
  });

  it("words the learner added bring no review about, but one that is opened teaches a few", () => {
    const custom = Array.from({ length: 40 }, (_, i) => ({ word: `gadget${i}`, meaning: "đồ", example: "", ipa: "", addedAt: "2026-12-01T00:00:00.000Z" }));
    expect(nextStep(all, { ...due(3), custom }, TODAY)).toMatchObject({ reviewFirst: false, review: { words: 3, taught: 0, added: 4 } });
    // those of a topic come eight at a time in sessions of their own
    const one = { ...emptyState(), topics: [topicKey(A1.slug, topicsIn(A1)[0].id)] };
    expect(nextStep(all, one, TODAY)!.review.added).toBe(0);
  });

  it("two in a row only when many are days late or very many wait, and never five", () => {
    const run = (n: number, r: number) => nextStep(all, { ...due(n), reviews: { n: r, best: 90, at: "2026-12-22T00:00:00.000Z", run: r } }, TODAY)!.reviewFirst;
    expect(run(130, 0)).toBe(true);
    expect(run(45, 1)).toBe(false);
    expect(run(46, 1)).toBe(true);
    expect(run(130, 4)).toBe(false);
    const late = (n: number, r: number) => nextStep(all, { ...due(n), srs: Object.fromEntries(Object.entries(due(n).srs).map(([k, c], i) => [k, i < 8 ? { ...c, due: addDays(TODAY, -3) } : c])), reviews: { n: r, best: 90, at: "2026-12-22T00:00:00.000Z", run: r } }, TODAY)!.reviewFirst;
    expect(late(31, 1)).toBe(false);
    expect(late(32, 1)).toBe(true);
    expect(late(130, 3)).toBe(true);
    expect(late(130, 4)).toBe(false);
  });

  it("words no course teaches any more do not count, the learner's own do", () => {
    const s = { ...due(15), srs: { ...due(15).srs, [`${A1.slug}/gone`]: { box: 0, due: TODAY }, [customWordKey("gadget")]: { box: 0, due: TODAY } } };
    expect(nextStep(all, s, TODAY)!.review.words).toBe(15);
    const own = { ...s, custom: [{ word: "gadget", meaning: "đồ", example: "", ipa: "", addedAt: "2026-12-01T00:00:00.000Z" }] };
    expect(nextStep(all, own, TODAY)!.review.words).toBe(16);
  });

  it("nor do those of a word-bank topic the learner took out of their review", () => {
    const topic = topicsIn(A1)[0];
    const key = vocabKey(A1.slug, topic.words[0]);
    expect(knownWords(all, emptyState())(key)).toBe(false);
    expect(knownWords(all, { ...emptyState(), topics: [topicKey(A1.slug, topic.id)] })(key)).toBe(true);
  });

  it("the practice link opens what comes first, but never a test unasked", () => {
    const open = (s: ProgressState, courses = all) => practiceStart(nextStep(courses, s, TODAY)!);
    expect(open(emptyState())).toBe(`/luyen/${A1.slug}/${study(A1)[0].slug}?phan=words`);
    expect(open(applyPlacement(emptyState(), "A1", "A2", 50, at("2026-12-01")))).toBe(`/luyen/${A2.slug}/${study(A2)[0].slug}?phan=words`);
    // a level whose lessons are not learned part by part
    expect(open(applyPlacement(emptyState(), "B1", "B2", 60, at("2026-12-01")), all.map((c) => (c === B2 ? asWhole(c) : c)))).toBe(`/luyen/${B2.slug}/${study(B2)[0].slug}`);
    expect(open(due(22))).toBe(REVIEW_HREF);
    expect(open(cover(emptyState(), A1, study(A1)))).toBe(REVIEW_HREF);
    // new words, when the learner is behind with them: not before a review that comes first
    expect(open(cover(emptyState(), A1, study(A1).slice(0, 3)))).toBe(BUNCH_HREF);
    expect(open(due(3))).toBe(BUNCH_HREF);
    const weak = A1.modules[1].lessons.find((l) => l.review)!;
    expect(open(test(cover(emptyState(), A1, study(A1)), A1, 40, [weak.slug]))).toBe(`/luyen/${A1.slug}/${weak.slug}`);
    // every level passed: the words left, then only the reviews
    const end = test(cover(emptyState(), C1, study(C1)), C1, 90);
    expect(open(end)).toBe(BUNCH_HREF);
    const every = all.flatMap((c) => topicsIn(c).flatMap((t) => t.words.map((w) => vocabKey(c.slug, w))));
    expect(open({ ...end, srs: Object.fromEntries(every.map((k) => [k, { box: 5, due: "2027-02-01" }])) })).toBe(REVIEW_HREF);
  });

  it("without a network it opens the review, which is kept on the device: a new lesson is not", () => {
    expect(practiceStart(nextStep(all, due(3), TODAY)!, false)).toBe(REVIEW_HREF);
  });

  it("new words come from the bank as it stands on the page, in the order it is learned; none before the second lesson", () => {
    expect(nextStep(all, emptyState(), TODAY)!.bunch).toMatchObject({ now: false, met: 0, topic: { id: topicsIn(A1)[0].id } });
    expect(nextStep(all, cover(emptyState(), A1, study(A1).slice(0, 1)), TODAY)!.bunch!.now).toBe(false);
    const { bunch } = nextStep(all, cover(emptyState(), A1, study(A1).slice(0, 2)), TODAY)!;
    expect(bunch).toMatchObject({ now: true, met: 0, total: topicsIn(A1).reduce((n, t) => n + t.words.length, 0) });
    expect(bunch!.words[0].w).toBe(topicsIn(A1)[0].words[0]);
    // a review first, and they still come after it
    expect(nextStep(all, due(22), TODAY)).toMatchObject({ reviewFirst: true, bunch: { now: true } });
    // more waits than a review asks, just after one: the lesson is next, and no new words
    expect(nextStep(all, { ...due(25), reviews: { n: 1, best: 90, at: "2026-12-22T00:00:00.000Z", run: 1 } }, TODAY)).toMatchObject({ reviewFirst: false, bunch: { now: false } });
  });
});

describe("what a lesson still needs", () => {
  const record = (n: number, best: number, covered = false) => ({ n, best, at: "2026-12-01T00:00:00.000Z", covered });

  it("is its words first, then a second session, then a good one", () => {
    expect(lessonNeeds(undefined, 0, 8)).toBe("words");
    expect(lessonNeeds(record(1, 90), 4, 8)).toBe("words");
    expect(lessonNeeds(record(3, 40), 6, 8)).toBe("words");
    expect(lessonNeeds(record(1, 90), 8, 8)).toBe("session");
    // one more session is not enough after a poor one: it must be a good one
    expect(lessonNeeds(record(1, 40), 8, 8)).toBe("score");
    expect(lessonNeeds(record(1, 60), 8, 8)).toBe("session");
    // a chapter review has no words of its own
    expect(lessonNeeds(undefined, 0, 0)).toBe("session");
    expect(lessonNeeds(record(2, 40), 8, 8)).toBe("score");
    expect(lessonNeeds(record(2, 90, true), 6, 8)).toBeNull();
  });

  it("agrees with what puts a lesson behind the learner", () => {
    const lesson = study(A1)[1];
    const words = lesson.steps.flatMap((x) => (x.type === "vocab" ? x.words : [])).map((w) => vocabKey(A1.slug, w.word));
    for (const accuracy of [30, 59, 60, 95])
      for (const perSession of [2, 4, 8]) {
        let s = emptyState();
        for (let n = 1; n <= 5; n++) {
          s = applyFinishSession(s, { course: A1.slug, lesson: lesson.slug, accuracy, correct: 5, bestCombo: 1, words: words.slice((n - 1) * perSession, n * perSession).map((key) => ({ key, ok: true })), lessonWords: words, xp: 10 }, at("2026-12-12"));
          const { met, total } = wordsMet(s, A1, lesson);
          expect(lessonNeeds(s.practiced[lessonKey(A1.slug, lesson.slug)], met, total) === null, `${accuracy}% ${perSession}/session, ${n}`).toBe(isCovered(s, A1, lesson));
        }
      }
  });
});
