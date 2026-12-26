import { describe, expect, it } from "vitest";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { topicsIn } from "./bank";
import { getCourses, outlineCourse, summarizeCourse } from "./content";
import { courseStanding, isCovered, lessonsOf, levelOpened, studyStep } from "./learn-path";
import { applyCompleteLesson, applyFinishSession, applyPlacement, applyPutAside, emptyState, lessonKey, vocabKey, type ProgressState } from "./progress-core";
import type { ReviewPlan } from "./due";
import { MARKS_OF, PARTS } from "./part-marks";
import { afterTest, certificateLine, lessonProgress, lessonStatus, passLine, practiceLine, restartText, reviewText, stepButton, stepLink, stepText, testLine, whereLine, wordCount } from "./step-text";
import { asWhole } from "./test-whole";

const all = (await getCourses()).filter((c) => c.status === "open").map(summarizeCourse);
const by = (level: string) => all.find((c) => c.goal === "lo-trinh" && c.level === level)!;
const [A1, A2, B1, B2, C1] = ["A1", "A2", "B1", "B2", "C1"].map(by);
const IPA = all.find((c) => c.goal === "phat-am")!;
/** B2 as a course whose lessons are practised as a whole, and the way with it. */
const WHOLE = asWhole(B2);
const withWhole = all.map((c) => (c === B2 ? WHOLE : c));
const study = (c: Course) => lessonsOf(c).filter((l) => !l.final);
const final = (c: Course) => lessonsOf(c).find((l) => l.final)!;
const size = (c: Course) => topicsIn(c).reduce((n, t) => n + t.words.length, 0);
const now = new Date("2026-12-10T08:00:00");
const EVERY_PART = [...PARTS, ...PARTS.flatMap((p) => MARKS_OF[p])];
const cover = (s: ProgressState, c: Course): ProgressState => ({
  ...s,
  parts: { ...s.parts, ...Object.fromEntries(study(c).filter((l) => l.parts).map((l) => [lessonKey(c.slug, l.slug), EVERY_PART])) },
  practiced: { ...s.practiced, ...Object.fromEntries(study(c).map((l) => [lessonKey(c.slug, l.slug), { n: 2, best: 90, at: "2026-12-01T00:00:00.000Z", covered: true }])) },
});
const test = (s: ProgressState, c: Course, score: number, weak: string[] = []) => applyCompleteLesson(s, c.slug, final(c).slug, score, now, "final", { weak });
/** Parts of a lesson done as they are meant to be, one session each. */
const part = (s: ProgressState, l: Lesson, parts: LessonPart[], words: string[] = []) =>
  parts.reduce((x, p) => applyFinishSession(x, { course: A1.slug, lesson: l.slug, part: p, marks: MARKS_OF[p], accuracy: 90, correct: 5, bestCombo: 1, words: words.map((key) => ({ key, ok: true })), lessonWords: words, xp: 10 }, now), s);
const practise = (s: ProgressState, c: Course) => applyFinishSession(s, { course: c.slug, lesson: study(c)[0].slug, accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, new Date("2026-12-20T08:00:00"));
const text = (s: ProgressState, courses = all) => stepText(studyStep(courses, s)!);

describe("how the next step is called", () => {
  it("today's lesson, or the level just reached", () => {
    expect(text(emptyState())).toMatchObject({ kicker: "Bài hôm nay", title: study(A1)[0].title });
    expect(text(test(cover(emptyState(), A1), A1, 80))).toMatchObject({ kicker: "Lên cấp A2!", title: study(A2)[0].title, action: "Học phần 1 · 5 phút" });
    // a level whose lessons are practised as a whole
    expect(text(test(cover(emptyState(), B1), B1, 80), withWhole)).toMatchObject({ kicker: "Lên cấp B2!", title: study(B2)[0].title, action: "Luyện nhanh · 5 phút" });
  });

  it("which part of the lesson it is, on its button", () => {
    const [first] = study(A1);
    expect(text(emptyState()).action).toBe("Học phần 1 · 5 phút");
    const begun = part(emptyState(), first, ["words"]);
    expect(text(begun)).toMatchObject({ kicker: "Bài hôm nay", title: first.title, note: null, action: "Học phần 2 · 5 phút" });
  });

  it("a part left over, before the chapter it is in is gone over", () => {
    const [first] = study(A1);
    const inChapter = A1.modules[0].lessons.filter((l) => l.parts);
    const s = inChapter.reduce((x, l) => part(x, l, l === first ? ["words", "talk", "hear", "read"] : [...PARTS]), emptyState());
    const left = applyPutAside(s, A1.slug, first.slug, "own");
    expect(studyStep(all, left)).toMatchObject({ kind: "lesson", lesson: { slug: first.slug }, part: "own", owed: true });
    expect(text(left)).toMatchObject({ kicker: "Còn để lại", title: first.title, note: "Làm nốt phần này rồi ôn chương nhé.", action: "Học phần 5 · 5 phút" });
  });

  it("the level's test, and where it leads", () => {
    const first = text(cover(emptyState(), A1));
    expect(first).toMatchObject({ kicker: "Sẵn sàng lên A2", title: "Bài kiểm tra cuối khóa A1", action: "Làm bài kiểm tra" });
    expect(first.note).toContain("20 câu");
    expect(first.note).toContain("Đạt 70% là lên A2");
    const again = text(test(cover(emptyState(), A1), A1, 55));
    expect(again.action).toBe("Làm lại bài kiểm tra");
    expect(again.note).toContain("55%");
    // the last level leads nowhere further
    expect(text(cover(emptyState(), C1)).note).toContain("Đạt 70% là qua C1");
    expect(text(cover(emptyState(), C1)).kicker).not.toContain("lên");
    // the pronunciation course is no level
    const ipa = stepText(studyStep([IPA], cover(emptyState(), IPA))!);
    expect(ipa.title).toBe("Bài kiểm tra cuối khóa phát âm");
    expect(ipa.note).toContain("10 câu");
    expect(`${ipa.kicker} ${ipa.note}`).not.toMatch(/A1|A2/);
  });

  it("promises a level only when the test opens it: not one passed already, nor to who is above it", () => {
    const a1WithA2 = cover(test(emptyState(), A2, 75), A1);
    const s = { ...a1WithA2, practiced: Object.fromEntries(Object.entries(a1WithA2.practiced).map(([k, p]) => [k, { ...p, at: "2026-12-11T00:00:00.000Z" }])) };
    expect(text(s)).toMatchObject({ kicker: "Bước cuối của khóa", title: "Bài kiểm tra cuối khóa A1" });
    expect(text(s).note).toContain("Đạt 70% là qua A1.");
    expect(whereLine(all, s)!.then).toContain("Đạt 70% là qua A1.");
    // on the test's own page, which any learner may open
    const page = (c: Course, x: ProgressState) => passLine(c, levelOpened(all, c, x));
    expect(page(A2, practise(emptyState(), by("B1")))).toBe("Đạt 70% là qua A2");
    expect(page(A2, emptyState())).toBe("Đạt 70% là lên B1");
    expect(page(A1, test(emptyState(), A1, 80))).toBe("Đạt 70% là qua A1");
    expect(page(C1, emptyState())).toBe("Đạt 70% là qua C1");
    expect(page(IPA, emptyState())).toBe("Đạt 70% là qua khóa phát âm");
  });

  it("a chapter to go over, how many are left, and what for", () => {
    const [, c2, c3] = A1.modules.map((m) => m.lessons.find((l) => l.review)?.slug ?? "");
    const two = text(test(cover(emptyState(), A1), A1, 55, [c2, c3]));
    expect(two).toMatchObject({ kicker: "Ôn rồi làm lại bài kiểm tra", title: `Chương 2: ${A1.modules[1].title}`, action: "Ôn chương 2 · 5 phút" });
    expect(two.note).toContain("55%");
    expect(two.note).toContain("2 chương");
    expect(text(test(cover(emptyState(), A1), A1, 55, [c3])).note).not.toContain("2 chương");
  });

  it("the end of the way", () => {
    expect(text(test(cover(emptyState(), C1), C1, 90))).toMatchObject({ title: "Bạn đã qua C1, cấp cao nhất!" });
  });

  it("promises no level on a page with that course alone, which cannot tell where the learner is", () => {
    expect(text(cover(emptyState(), A1)).note).toContain("Đạt 70% là lên A2.");
    expect(text(cover(emptyState(), A1), [A1]).note).toContain("Đạt 70% là qua A1.");
  });

  it("reads the same from a course's outline alone", () => {
    const outlines = all.map(outlineCourse);
    for (const s of [emptyState(), cover(emptyState(), A1), test(cover(emptyState(), A1), A1, 80), test(cover(emptyState(), C1), C1, 90)]) expect(text(s, outlines)).toEqual(text(s));
  });
});

describe("a step on a button, beside something of a course", () => {
  const button = (s: ProgressState, beside: Course, courses = all) => stepButton(studyStep(courses, s)!, beside);

  it("is named by its lesson or by what it does", () => {
    expect(button(emptyState(), A1)).toBe(`Học tiếp: ${study(A1)[0].title}`);
    expect(button(cover(emptyState(), A1), A1)).toBe("Làm bài kiểm tra");
    expect(button(test(cover(emptyState(), A1), A1, 55, ["on-tap-chuong-2"]), A1)).toBe("Ôn chương 2 · 5 phút");
  });

  it("says which level it is of, when that is another one", () => {
    expect(button(emptyState(), IPA)).toBe(`Học tiếp A1: ${study(A1)[0].title}`);
    expect(button(test(cover(emptyState(), A1), A1, 80), A1)).toBe(`Bắt đầu A2: ${study(A2)[0].title}`);
    const a2 = cover(emptyState(), A2);
    expect(button(a2, A1)).toBe("Làm bài kiểm tra A2");
    expect(button(test(a2, A2, 55, ["on-tap-chuong-2"]), A1)).toBe("Ôn chương 2 của A2 · 5 phút");
  });
});

describe("a step on a link at the end of a session", () => {
  const [first, second] = study(A1);
  const inChapter = A1.modules[0].lessons.filter((l) => l.parts);
  /** `just`: the lesson practised in it, null after a review. */
  const link = (s: ProgressState, just: Lesson | null, courses = all) => stepLink(studyStep(courses, s)!, just && { course: A1.slug, lesson: just.slug });

  it("a part under way by its name, after another part of its lesson and after a review", () => {
    const begun = part(emptyState(), first, ["words", "talk"]);
    expect(link(begun, first)).toBe("Học luôn phần 3: Nghe người thật");
    expect(link(begun, null)).toBe("Học luôn phần 3: Nghe người thật");
  });

  it("a lesson not begun by its title, and one under way too when another was practised", () => {
    expect(link(emptyState(), null)).toBe(`Bài tiếp: ${first.title}`);
    expect(link(part(emptyState(), first, [...PARTS]), first)).toBe(`Bài tiếp: ${second.title}`);
    expect(link(part(emptyState(), first, ["words"]), second)).toBe(`Bài tiếp: ${first.title}`);
    const a2 = test(cover(emptyState(), A1), A1, 80);
    expect(link(a2, null)).toBe(`Bài tiếp: ${study(A2)[0].title}`);
    // one that has no parts, under way
    const b2 = test(cover(emptyState(), B1), B1, 80);
    expect(link(b2, null, withWhole)).toBe(`Bài tiếp: ${study(B2)[0].title}`);
    expect(link(practise(b2, WHOLE), null, withWhole)).toBe(`Bài tiếp: ${study(B2)[0].title}`);
  });

  it("a part left over with the lesson it is of, unless that was just practised", () => {
    const left = applyPutAside(inChapter.reduce((x, l) => part(x, l, l === first ? ["words", "talk", "hear", "read"] : [...PARTS]), emptyState()), A1.slug, first.slug, "own");
    expect(link(left, inChapter[inChapter.length - 1])).toBe(`Làm nốt phần 5 của bài ${first.title}`);
    expect(link(left, null)).toBe(`Làm nốt phần 5 của bài ${first.title}`);
    expect(link(left, first)).toBe("Học luôn phần 5: Nói và viết");
  });

  it("the rest by what it does", () => {
    const passed = cover(emptyState(), A1);
    expect(link(passed, second)).toBe("Làm bài kiểm tra");
    expect(link(test(passed, A1, 55, ["on-tap-chuong-2"]), null)).toBe(`Ôn tiếp: Chương 2: ${A1.modules[1].title}`);
    expect(link(test(cover(emptyState(), C1), C1, 90), null)).toBe("Ôn từ đã học · 5 phút");
  });
});

describe("what a level test's result says, and leads to", () => {
  /** The result of `c`'s test, once it is recorded; its page had said what a pass brings. */
  const result = (before: ProgressState, c: Course, score: number, weak: string[] = []) => {
    const { title, step } = afterTest(all, c, test(before, c, score, weak), score, levelOpened(all, c, before));
    return [title, step && step.kind, step && step.kind !== "done" ? `${step.course.slug}/${step.lesson.slug}` : null];
  };
  const lesson = (c: Course, i: number) => `${c.slug}/${study(c)[i].slug}`;

  it("passed: the next level, open", () => {
    expect(result(cover(emptyState(), A1), A1, 70)).toEqual(["Lên cấp A2!", "lesson", lesson(A2, 0)]);
    // early, too
    expect(result(emptyState(), A1, 80)).toEqual(["Lên cấp A2!", "lesson", lesson(A2, 0)]);
    // though its test was tried once, and failed: nothing was studied there
    expect(result(test(emptyState(), A2, 40), A1, 80)).toEqual(["Lên cấp A2!", "lesson", lesson(A2, 0)]);
    expect(result(cover(emptyState(), C1), C1, 80)).toEqual(["Bạn đã qua C1, cấp cao nhất!", null, null]);
  });

  it("calls it a level up, as the test's page said, though the next level was looked into before", () => {
    // a lesson of it, or one of its chapters, then back to the level below
    const [first, review] = [study(A2)[0], study(A2).find((l) => l.review)!];
    for (const l of [first, review]) {
      const looked = applyFinishSession(emptyState(), { course: A2.slug, lesson: l.slug, accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, new Date("2026-11-20T08:00:00"));
      const s = cover(looked, A1);
      expect(passLine(A1, levelOpened(all, A1, s))).toBe("Đạt 70% là lên A2");
      expect(result(s, A1, 80), l.slug).toEqual(["Lên cấp A2!", "lesson", lesson(A2, 0)]);
    }
    // or all of it: what is left there is its test
    const early = cover(emptyState(), A2);
    for (const [k, r] of Object.entries(early.practiced)) early.practiced[k] = { ...r, at: "2026-11-20T00:00:00.000Z" };
    expect(result(cover(early, A1), A1, 80)).toEqual(["Lên cấp A2!", "test", `${A2.slug}/${final(A2).slug}`]);
    // a test passed before says nothing new
    expect(result(test(cover(emptyState(), A1), A1, 80), A1, 90)).toEqual(["Bạn đã qua A1!", "lesson", lesson(A2, 0)]);
  });

  it("calls a level reached only by the test that opens it", () => {
    const a2 = { ...cover(emptyState(), A2), enrolled: [A2.slug] };
    // tried below the level they are on
    expect(result(test(a2, A2, 55, ["on-tap-chuong-2"]), A1, 85)).toEqual(["Bạn đã qua A1!", "chapter", `${A2.slug}/on-tap-chuong-2`]);
    // or were put on it by the placement test
    expect(result(applyPlacement(emptyState(), "A1", "B1", 50, new Date("2026-12-05T08:00:00")), A2, 85)).toEqual(["Bạn đã qua A2!", "lesson", lesson(B1, 0)]);
    // or had passed it before they went back below
    const c1First = applyCompleteLesson(emptyState(), C1.slug, final(C1).slug, 80, new Date("2026-11-20T08:00:00"), "final", { weak: [] });
    expect(result(cover(c1First, B2), B2, 85)).toEqual(["Bạn đã qua B2!", "lesson", lesson(C1, 0)]);
    // the pronunciation course opens none
    expect(result(cover(emptyState(), IPA), IPA, 80)).toEqual(["Bạn đã qua khóa phát âm!", "lesson", lesson(A1, 0)]);
    expect(result(cover(test(cover(emptyState(), A1), A1, 80), IPA), IPA, 80)).toEqual(["Bạn đã qua khóa phát âm!", "lesson", lesson(A2, 0)]);
  });

  it("not yet: the first weak chapter of the test just taken, whatever level the learner is on", () => {
    expect(result(cover(emptyState(), A1), A1, 55, ["on-tap-chuong-3"])).toEqual(["Bạn đạt 55%, cần 70%", "chapter", `${A1.slug}/on-tap-chuong-3`]);
    // on A2, back for A1's test
    const a2 = applyPlacement(cover(emptyState(), A1), "A1", "A2", 60, new Date("2026-12-05T08:00:00"));
    expect(result(a2, A1, 60, ["on-tap-chuong-1"])).toEqual(["Bạn đạt 60%, cần 70%", "chapter", `${A1.slug}/on-tap-chuong-1`]);
    const both = test(cover(cover(emptyState(), A1), A2), A2, 55, ["on-tap-chuong-2"]);
    expect(result(both, A1, 60, ["on-tap-chuong-1", "on-tap-chuong-4"])).toEqual(["Bạn đạt 60%, cần 70%", "chapter", `${A1.slug}/on-tap-chuong-1`]);
  });

  it("not yet, before its lessons are learned: back to the learner's own", () => {
    expect(result(emptyState(), A1, 20, ["on-tap-chuong-1"])).toEqual(["Bạn đạt 20%, cần 70%", "lesson", lesson(A1, 0)]);
    const b1 = applyPlacement(emptyState(), "A2", "A2", 60, new Date("2026-12-01T08:00:00"));
    expect(result(b1, A1, 60, ["on-tap-chuong-1"])[2]).toBe(lesson(A2, 0));
    // passed before: a poor try leads nowhere, another one is offered
    expect(result(test(cover(emptyState(), C1), C1, 90), C1, 50, ["on-tap-chuong-1"]).slice(1)).toEqual([null, null]);
  });
});

describe("what a certificate still needs", () => {
  const line = (s: ProgressState) => certificateLine(courseStanding(A1, s));
  const inFull = (s: ProgressState, lessons: Lesson[]) =>
    lessons.reduce((x, l) => applyCompleteLesson(x, A1.slug, l.slug, 80, new Date("2026-12-01T08:00:00"), l.review ? "review" : "lesson"), s);

  it("is said once the level is passed, until every lesson was done in full", () => {
    const passed = test(cover(emptyState(), A1), A1, 80);
    const n = study(A1).length;
    expect(line(cover(emptyState(), A1))).toBeNull();
    expect(line(passed)).toBe(`Chứng chỉ cần học đầy đủ các bước của mọi bài: còn ${n} bài.`);
    expect(line(inFull(passed, study(A1).slice(0, 5)))).toBe(`Chứng chỉ cần học đầy đủ các bước của mọi bài: còn ${n - 5} bài.`);
    expect(line(inFull(passed, study(A1)))).toBeNull();
  });
});

describe("where the learner is, under the strip of levels", () => {
  it("tells the level, how far, and what its test brings", () => {
    expect(whereLine(all, emptyState())).toEqual({ now: `Đang học A1: đã qua 0/${study(A1).length} bài, gặp 0/${size(A1)} từ theo chủ đề.`, then: "Bài kiểm tra cuối khóa: chưa làm. Đạt 70% là lên A2." });
    expect(whereLine(all, test(cover(emptyState(), C1), C1, 90))).toEqual({ now: `Đang học C1: đã qua ${study(C1).length}/${study(C1).length} bài, gặp 0/${size(C1)} từ theo chủ đề.`, then: "Bài kiểm tra cuối khóa: đạt 90%." });
  });

  it("tells the pronunciation course while that is studied, and the level it leads to", () => {
    const now = `Đang học khóa phát âm: đã qua 0/${study(IPA).length} bài.`;
    expect(whereLine(all, practise(emptyState(), IPA))).toEqual({ now, then: "Xong là tới A1." });
    // also for who has opened a page of C1, which joined it
    expect(whereLine(all, { ...practise(emptyState(), IPA), enrolled: [IPA.slug, C1.slug] })).toEqual({ now, then: "Xong là tới A1." });
    expect(whereLine(all, practise(practise(emptyState(), A2), IPA))).toEqual({ now, then: "Xong là học tiếp A2." });
    const a2 = test(cover(emptyState(), A1), A1, 80);
    expect(whereLine(all, practise(a2, IPA))!.then).toBe("Xong là tới A2.");
    expect(whereLine(all, practise(test(a2, A2, 40), IPA))!.then).toBe("Xong là tới A2.");
  });
});

describe("how a review is called", () => {
  it("counts what it asks, not what is left; a big pile is not counted out", () => {
    const plan = (p: Partial<ReviewPlan>) => reviewText({ words: 0, mistakes: 0, taught: 0, added: 0, left: 0, ...p });
    expect(plan({ words: 22, mistakes: 4, left: 30 })).toEqual({ title: "Ôn 22 từ sắp quên", note: "Kèm 4 câu bạn từng làm sai. Còn 30 từ nữa để lượt sau." });
    expect(plan({ words: 16 }).note).toBeNull();
    // the learner's own, or words a lesson behind them has got since
    expect(plan({ words: 10, mistakes: 2, added: 4 }).note).toBe("Kèm 2 câu bạn từng làm sai và 4 từ mới.");
    // it does not say that they come by themselves: with one session a day and full lessons, a heap grows
    expect(plan({ words: 22, left: 300 }).note).toBe("Còn nhiều từ nữa để lượt sau.");
    expect(plan({ mistakes: 3 }).title).toBe("Làm lại 3 câu từng sai");
    expect(plan({ mistakes: 3, added: 4 }).note).toBe("Kèm 4 từ mới.");
    expect(plan({}).title).toBe("Ôn từ đã học");
    // words of a full lesson asked for the first time are not yet about to be forgotten
    expect(plan({ words: 10, taught: 8 }).title).toBe("Ôn 18 từ đã học");
    expect(plan({ taught: 8 }).title).toBe("Ôn 8 từ đã học");
    expect(plan({ added: 4 }).title).toBe("Học 4 từ mới");
  });

  it("to who comes back after some days it asks what they still know, and says nothing of what waits", () => {
    const plan = (p: Partial<ReviewPlan>) => restartText({ words: 0, mistakes: 0, taught: 0, added: 0, left: 0, ...p });
    const text = plan({ words: 20, taught: 6, mistakes: 3, added: 1, left: 17 });
    expect(text).toEqual({ kicker: "Khởi động lại", title: "Xem bạn còn nhớ bao nhiêu", note: "26 từ bạn từng học. Từ nào quên, hôm nay học lại từ đó.", action: "Ôn ngay · 5 phút" });
    // sentences done wrong and new words are nothing to have kept in mind
    expect(plan({ mistakes: 3, added: 4 })).toBeNull();
  });
});

describe("how many words wait", () => {
  it("is said, but a big pile is not counted out", () => {
    expect(wordCount(34)).toBe("34 từ");
    expect(wordCount(256)).toBe("nhiều từ");
  });
});

const wordsOf = (c: Course, l: Lesson) => l.steps.flatMap((x) => (x.type === "vocab" ? x.words : [])).map((w) => vocabKey(c.slug, w.word));

describe("how far a lesson learned in parts is", () => {
  const lesson = study(A1)[1];
  const status = (s: ProgressState) => lessonStatus(s, A1, lesson);

  it("counts its parts, and says when it is behind the learner though some are left", () => {
    const words = wordsOf(A1, lesson);
    expect(status(emptyState())).toBe("Chưa học");
    const one = part(emptyState(), lesson, ["words"], words);
    expect(status(one)).toBe("Xong 1/5 phần");
    expect(status(part(one, lesson, ["talk"], words))).toBe("Đã qua bài, còn 3 phần");
    expect(status(part(one, lesson, ["talk", "hear", "read", "own"], words))).toBe("Đủ 5 phần");
    expect(status(applyCompleteLesson(emptyState(), A1.slug, lesson.slug, 90, now))).toBe("Đã học đủ cả bài");
    // its card shows the parts themselves
    expect(lessonProgress(one, A1, lesson)).toBeNull();
  });
});

describe("how far a lesson and a course are", () => {
  // practised as a whole, like all lessons that have no parts
  const lesson: Lesson = study(WHOLE)[1];
  const words = wordsOf(WHOLE, lesson);
  const practise = (s: ProgressState, keys: string[], accuracy = 90) =>
    applyFinishSession(s, { course: WHOLE.slug, lesson: lesson.slug, accuracy, correct: 5, bestCombo: 1, words: keys.map((key) => ({ key, ok: true })), lessonWords: words, xp: 10 }, now);
  const status = (s: ProgressState) => lessonStatus(s, WHOLE, lesson);

  it("a lesson says what is still missing, never a count past its end", () => {
    expect(status(emptyState())).toBe("Chưa học");
    const one = practise(emptyState(), words.slice(0, 4));
    expect(status(one)).toBe(`Đã gặp 4/${words.length} từ của bài`);
    expect(status(practise(one, []))).toBe(`Đã gặp 4/${words.length} từ của bài`);
    expect(status(practise(one, words.slice(4)))).toBe("Đã qua bài");
    expect(status(practise(emptyState(), words))).toBe("Thêm một lượt nữa là qua bài");
    expect(status(practise(practise(emptyState(), words, 30), [], 30))).toBe("Cần một lượt đúng từ 60% là qua bài");
    expect(status(applyCompleteLesson(emptyState(), WHOLE.slug, lesson.slug, 90, now))).toBe("Đã học đủ cả bài");
  });

  it("a word of the lesson met in another one is not yet a start on it", () => {
    const s = { ...emptyState(), srs: { [words[0]]: { box: 1, due: "2026-12-11" } } };
    expect(status(s)).toBe("Chưa học");
    expect(lessonProgress(s, WHOLE, lesson)).toBeNull();
  });

  it("on the card of today's lesson, from its first session on: a chapter review too, which has no words of its own", () => {
    expect(lessonProgress(practise(emptyState(), words.slice(0, 4)), WHOLE, lesson)).toEqual({ met: 4, total: words.length, text: `Đã gặp 4/${words.length} từ của bài` });
    for (const c of [A1, A2, WHOLE]) {
      const review = study(c).find((l) => l.review)!;
      const once = applyFinishSession(emptyState(), { course: c.slug, lesson: review.slug, accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, now);
      expect(lessonProgress(once, c, review)).toEqual({ met: 0, total: 0, text: "Thêm một lượt nữa là qua bài" });
    }
  });

  it("after a session, what it says brings the lesson behind the learner does", () => {
    const at = (s: ProgressState) => {
      const met = words.filter((k) => s.srs[k] !== undefined).length;
      return practiceLine(s.practiced[lessonKey(WHOLE.slug, lesson.slug)], met, words.length);
    };
    const seen = new Set<string>();
    for (const first of [30, 59, 60, 90])
      for (const second of [30, 59, 60, 90])
        for (const some of [4, words.length]) {
          let s = emptyState();
          for (const accuracy of [first, second]) {
            s = practise(s, words.slice(0, some), accuracy);
            const said = at(s);
            if (said === null) continue;
            seen.add(said.replace(/^.*từ của bài\. /, ""));
            // the next session does just what it asks for, and no more
            const good = said.includes("từ 60%") ? 60 : 10;
            expect(isCovered(practise(s, said.includes("Gặp đủ") ? words : [], good), WHOLE, lesson), `${said} (${first}%, ${some} words)`).toBe(true);
          }
        }
    expect([...seen].sort()).toEqual(["Cần một lượt đúng từ 60% là qua bài", "Gặp đủ là qua bài.", "Gặp đủ và có một lượt đúng từ 60% là qua bài.", "Thêm một lượt nữa là qua bài"].sort());
    // one at exactly 60% was good enough
    expect(at(practise(emptyState(), words.slice(0, 4), 60))).toBe(`Đã gặp 4/${words.length} từ của bài. Gặp đủ là qua bài.`);
  });

  it("a test says its best score, and what it needs", () => {
    expect(testLine(courseStanding(A1, emptyState()))).toBe("Bài kiểm tra cuối khóa: chưa làm");
    expect(testLine(courseStanding(A1, test(emptyState(), A1, 55)))).toBe("Bài kiểm tra cuối khóa: 55%, cần 70%");
    expect(testLine(courseStanding(A1, test(emptyState(), A1, 85)))).toBe("Bài kiểm tra cuối khóa: đạt 85%");
  });
});
