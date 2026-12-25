import { describe, expect, it } from "vitest";
import type { Course, Lesson, Level } from "@/content/types";
import { getCourseSummaries } from "./content";
import { lessonsOf } from "./learn-path";
import { factsOf, myCourses, myNumbers, wordsLine } from "./my-page";
import { grewLine } from "./part-text";
import { addDays, applyCompleteLesson, applyEnroll, applyFinishSession, applyPlacement, emptyState, vocabKey, type ProgressState } from "./progress-core";

const courses = await getCourseSummaries();
const [IPA, A1, A2, B1, B2, C1] = ["phat-am-ipa", "tieng-anh-a1", "tieng-anh-a2", "tieng-anh-b1", "tieng-anh-b2", "tieng-anh-c1"].map((s) => courses.find((c) => c.slug === s)!);
const study = (c: Course) => lessonsOf(c).filter((l) => !l.final);
const TODAY = "2026-12-25";
const at = (day: string) => new Date(`${day}T08:00:00`);

/** A session on a lesson, with the words it asked. */
const practise = (s: ProgressState, c: Course, lesson: Lesson, day = TODAY, words: { w: string; ok: boolean }[] = []): ProgressState =>
  applyFinishSession(s, { course: c.slug, lesson: lesson.slug, accuracy: 90, correct: 5, bestCombo: 2, words: words.map(({ w, ok }) => ({ key: vocabKey(c.slug, w), ok })), xp: 10 }, at(day));
const inFull = (s: ProgressState, c: Course, lessons: Lesson[], day = TODAY): ProgressState => lessons.reduce((x, l) => applyCompleteLesson(x, c.slug, l.slug, 90, at(day)), s);
const tested = (s: ProgressState, c: Course, score: number, day = TODAY): ProgressState => applyCompleteLesson(s, c.slug, lessonsOf(c).find((l) => l.final)!.slug, score, at(day), "final");
const placed = (s: ProgressState, level: Level, day = TODAY): ProgressState => applyPlacement(s, level, level, 60, at(day));
const slugs = (s: ProgressState) => myCourses(courses, s).map((c) => c.slug);

describe("the courses on the learner's own page", () => {
  it("the one of the next step first, whatever was joined first", () => {
    const both = practise(practise(emptyState(), A1, study(A1)[0], "2026-12-20"), B1, study(B1)[0], "2026-12-22");
    expect(slugs(both)).toEqual([B1.slug, A1.slug]);
    expect(slugs(practise(both, A1, study(A1)[1], "2026-12-24"))).toEqual([A1.slug, B1.slug]);
  });

  it("a level passed gives its place to the next one, which was not joined yet", () => {
    expect(slugs(tested(inFull(emptyState(), A1, study(A1)), A1, 90))).toEqual([A2.slug, A1.slug]);
  });

  it("the pronunciation course is first while it is studied, and behind the level once it is gone through", () => {
    const begun = practise(practise(emptyState(), A1, study(A1)[0], "2026-12-20"), IPA, study(IPA)[0], "2026-12-22");
    expect(slugs(begun)).toEqual([IPA.slug, A1.slug]);
    expect(slugs(inFull(emptyState(), IPA, study(IPA)))).toEqual([A1.slug, IPA.slug]);
  });

  it("none for who has joined none, a placement test taken or not: there is a first step to offer instead", () => {
    expect(slugs(emptyState())).toEqual([]);
    expect(slugs(placed(emptyState(), "A2"))).toEqual([]);
    // a lesson's page opened is a course joined
    expect(slugs(applyEnroll(emptyState(), A1.slug))).toEqual([A1.slug]);
  });

  it("one begun is theirs, joined or not", () => {
    const begun = practise(emptyState(), A2, study(A2)[0]);
    expect(slugs({ ...begun, enrolled: [] })).toEqual([A2.slug]);
  });
});

describe("the learner's numbers", () => {
  const numbers = (s: ProgressState, today = TODAY) => myNumbers(courses, s, today);

  it("none while all of them would be zero", () => {
    expect(numbers(emptyState())).toBeNull();
    expect(numbers(placed(emptyState(), "A2"))).toBeNull();
    expect(numbers(applyEnroll(emptyState(), A1.slug))).toBeNull();
    expect(numbers(practise(emptyState(), A1, study(A1)[0]))).not.toBeNull();
  });

  it("days in a row, and lessons behind the learner over all their courses", () => {
    const s = inFull(inFull(emptyState(), A1, study(A1).slice(0, 2), addDays(TODAY, -1)), IPA, study(IPA).slice(0, 1));
    expect(numbers(s)).toMatchObject({ streak: 2, lessons: 3 });
    // the days were interrupted: what is behind the learner still is
    expect(numbers(s, addDays(TODAY, 9))).toMatchObject({ streak: 0, lessons: 3 });
  });

  it("words met as the end of a session counts them, and as remembered those right twice in a row on two days", () => {
    const [lesson] = study(A1);
    const first = practise(emptyState(), A1, lesson, "2026-12-20", [{ w: "hello", ok: true }, { w: "name", ok: true }, { w: "student", ok: false }]);
    expect(numbers(first)).toMatchObject({ met: 3, remembered: 0 });
    expect(grewLine(first, A1, lesson, "words")).toBe("Vốn từ của bạn: 3 từ");
    // asked again the same day: no second time
    expect(numbers(practise(first, A1, lesson, "2026-12-20", [{ w: "hello", ok: true }]))).toMatchObject({ met: 3, remembered: 0 });
    const second = practise(first, A1, lesson, "2026-12-21", [{ w: "hello", ok: true }, { w: "name", ok: false }]);
    expect(numbers(second)).toMatchObject({ met: 3, remembered: 1 });
  });

  it("the level to study is the one a test led to, however long ago, and moves up with each level passed", () => {
    const level = (s: ProgressState) => numbers(practise(s, IPA, study(IPA)[0]))!.level;
    expect(level(placed(emptyState(), "B1"))).toBe("B1");
    // who studies below it is still told what the test said
    expect(level(practise(placed(emptyState(), "B1", "2026-12-20"), A2, study(A2)[0]))).toBe("B1");
    expect(level(tested(placed(emptyState(), "A1", "2026-10-01"), A1, 85))).toBe("A2");
    expect(level(tested(placed(emptyState(), "B1", "2026-10-01"), A1, 85))).toBe("B1");
    expect(level(tested(emptyState(), A2, 85))).toBe("B1");
    // a test not passed says nothing
    expect(level(tested(placed(emptyState(), "A2", "2026-10-01"), B2, 40))).toBe("A2");
    // there is nothing above C1
    expect(level(tested(emptyState(), C1, 95))).toBe("C1");
  });

  it("with no test taken, the level the learner is on, and that it was never tested", () => {
    const s = practise(emptyState(), B1, study(B1)[0]);
    expect(numbers(s)).toMatchObject({ level: "B1", tested: false });
    expect(numbers(placed(s, "B1"))).toMatchObject({ level: "B1", tested: true });
    expect(numbers(tested(s, A1, 90))).toMatchObject({ tested: true });
    expect(numbers(tested(s, B1, 40))).toMatchObject({ level: "B1", tested: false });
  });
});

describe("the row of numbers", () => {
  const row = (s: ProgressState, today = TODAY) => factsOf(myNumbers(courses, s, today)!).map((f) => `${f.value} ${f.label}`);
  const threeDays = [0, 1, 2].reduce((s, i) => inFull(s, A1, [study(A1)[i]], addDays(TODAY, i - 2)), emptyState());

  it("has the days in a row, the lessons and the level", () => {
    expect(row(threeDays)).toEqual(["3 ngày liền", "3 bài đã qua", "A1 cấp nên học"]);
  });

  it("counts all the days of study for who has lost the chain, and the new chain once they are back", () => {
    const later = addDays(TODAY, 9);
    expect(row(threeDays, later)).toEqual(["3 ngày học", "3 bài đã qua", "A1 cấp nên học"]);
    expect(row(inFull(threeDays, A1, [study(A1)[3]], later), later)).toEqual(["1 ngày liền", "4 bài đã qua", "A1 cấp nên học"]);
  });

  it("shows no zero after a first session, with no lesson behind them yet", () => {
    expect(row(practise(emptyState(), A1, study(A1)[0], TODAY, [{ w: "hello", ok: true }]))).toEqual(["1 ngày liền", "A1 cấp nên học"]);
  });

  it("is there for who has only days of study to show, the chain lost or not", () => {
    const days: ProgressState = { ...emptyState(), streak: { current: 2, lastDay: TODAY }, bestStreak: 2 };
    expect(row(days)).toEqual(["2 ngày liền", "A1 cấp nên học"]);
    expect(row(days, addDays(TODAY, 9))).toEqual(["2 ngày học", "A1 cấp nên học"]);
  });
});

describe("the words met and remembered, in a line", () => {
  it("says both, and does not say that none is remembered", () => {
    expect(wordsLine({ met: 58, remembered: 50 })).toBe("58 từ đã gặp, 50 từ đã nhớ");
    expect(wordsLine({ met: 4, remembered: 0 })).toBe("4 từ đã gặp");
    expect(wordsLine({ met: 1204, remembered: 1003 })).toBe("1.204 từ đã gặp, 1.003 từ đã nhớ");
  });
});
