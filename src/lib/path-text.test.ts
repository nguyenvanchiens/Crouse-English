import { describe, expect, it } from "vitest";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { getCourses, summarizeCourse } from "./content";
import { coursePath, lessonsOf, studyStep } from "./learn-path";
import { afterLeaving, chapterCount, leaveQuestion, mayLeave, nodeLook, nodePart, nodeStatus, startText } from "./path-text";
import { MARKS_OF, PARTS } from "./part-marks";
import { applyCompleteLesson, applyFinishSession, applyPutAside, applySkipRest, emptyState, lessonKey, vocabKey, type ProgressState } from "./progress-core";

const all = (await getCourses()).filter((c) => c.status === "open").map(summarizeCourse);
const [A1, A2, IPA] = ["tieng-anh-a1", "tieng-anh-a2", "phat-am-ipa"].map((s) => all.find((c) => c.slug === s)!);
const lessons = lessonsOf(A1);
const [first, second, third] = lessons;
const [chapter] = A1.modules;
const inChapter = chapter.lessons.filter((l) => l.parts);
const lastOfIt = inChapter[inChapter.length - 1];
const review = chapter.lessons.find((l) => l.review)!;
const final = lessons.find((l) => l.final)!;
const at = new Date("2026-12-10T08:00:00");

const wordsOf = (c: Course, l: Lesson) => l.steps.flatMap((x) => (x.type === "vocab" ? x.words : [])).map((w) => vocabKey(c.slug, w.word));
/** Parts of a lesson done one session each, all its words met: two of them put it behind the learner. */
const learn = (s: ProgressState, l: Lesson, parts: readonly LessonPart[], marks: (p: LessonPart) => readonly string[] = (p) => MARKS_OF[p]) => {
  const words = wordsOf(A1, l);
  return parts.reduce((x, part) => applyFinishSession(x, { course: A1.slug, lesson: l.slug, part, marks: [...marks(part)], accuracy: 90, correct: 5, bestCombo: 1, words: words.map((key) => ({ key, ok: true })), lessonWords: words, xp: 10 }, at), s);
};
const practise = (s: ProgressState, c: Course, l: Lesson) => applyFinishSession(s, { course: c.slug, lesson: l.slug, accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, at);
const behind = (c: Course, which: Lesson[]): Pick<ProgressState, "practiced"> => ({
  practiced: Object.fromEntries(which.map((l) => [lessonKey(c.slug, l.slug), { n: 2, best: 90, at: "2026-12-01T00:00:00.000Z", covered: true }])),
});
const test = (s: ProgressState, score: number, weak: string[] = []) => applyCompleteLesson(s, A1.slug, final.slug, score, at, "final", { weak });

/** The lesson as the learner's path has it. */
const node = (s: ProgressState, l: Lesson, c: Course = A1) => {
  const step = studyStep([c], s);
  return coursePath(c, s, step && step.kind !== "done" ? step.lesson : null).flatMap((x) => x.nodes).find((n) => n.lesson.slug === l.slug)!;
};
/** Gone past the first chapter before its last lesson was added to it. */
const before = chapter.lessons.filter((l) => !l.late);
const pastIt: ProgressState = { ...emptyState(), ...behind(A1, before), before: before.map((l) => lessonKey(A1.slug, l.slug)) };
const late = chapter.lessons.find((l) => l.late)!;
/** All lessons behind the learner, none of them to be led into any more. */
const everything = lessons.filter((l) => !l.final);
const atTest: ProgressState = { ...emptyState(), ...behind(A1, everything), before: everything.map((l) => lessonKey(A1.slug, l.slug)) };

describe("what the path says of a lesson", () => {
  const status = (s: ProgressState, l: Lesson, c?: Course) => nodeStatus(s, c ?? A1, node(s, l, c));

  it("today's before it is begun, then how far it is, though it is behind the learner already", () => {
    expect(status(emptyState(), first)).toBe("Bài hôm nay");
    expect(status(emptyState(), second)).toBe("Chưa học");
    expect(status(learn(emptyState(), first, ["words"]), first)).toBe("Xong 1/5 phần");
    const covered = learn(emptyState(), first, ["words", "talk"]);
    expect(node(covered, first)).toMatchObject({ current: true, covered: true });
    expect(status(covered, first)).toBe("Đã qua bài, còn 3 phần");
  });

  it("that a chapter is to be gone over before the test is taken again, only of the one that is next", () => {
    const failed = test(atTest, 55, ["on-tap-chuong-2"]);
    expect(status(failed, lessons.find((l) => l.slug === "on-tap-chuong-2")!)).toBe("Ôn rồi làm lại bài kiểm tra");
    expect(status(failed, review)).toBe("Đã qua bài");
  });

  it("the test by its score", () => {
    expect(status(emptyState(), final)).toBe("Chưa làm");
    expect(status(atTest, final)).toBe("Chưa làm");
    expect(status(test(atTest, 55), final)).toBe("55%, cần 70%");
    expect(status(test(atTest, 85), final)).toBe("Đạt 85%");
  });

  it("that a lesson was added after the learner had gone past its place, until it is behind them too", () => {
    expect(node(pastIt, late).extra).toBe(true);
    expect(status(pastIt, late)).toBe("Bài mới thêm");
    expect(status(learn(pastIt, late, ["words"]), late)).toBe("Bài mới thêm");
    expect(status(learn(pastIt, late, ["words", "talk"]), late)).toBe("Đã qua bài, còn 3 phần");
    // for who comes to it in its turn it is a lesson like the others
    expect(status(emptyState(), late)).toBe("Chưa học");
  });
});

describe("how a lesson looks on the path", () => {
  const look = (s: ProgressState, l: Lesson) => nodeLook(node(s, l));

  it("each state has a colour, and a sign once it is behind the learner", () => {
    expect(look(emptyState(), first)).toEqual({ tone: "now", sign: null });
    expect(look(emptyState(), second)).toEqual({ tone: "ahead", sign: null });
    expect(look(learn(emptyState(), second, ["words"]), second)).toEqual({ tone: "begun", sign: null });
    expect(look(learn(emptyState(), second, ["words", "talk"]), second)).toEqual({ tone: "covered", sign: "tick" });
    // still under way, and behind the learner
    expect(look(learn(emptyState(), first, ["words", "talk"]), first)).toEqual({ tone: "now", sign: "tick" });
    expect(look(applyCompleteLesson(emptyState(), A1.slug, second.slug, 90, at), second)).toEqual({ tone: "full", sign: "crown" });
  });

  it("a test is crowned when it is passed, not when it was only taken", () => {
    expect(look(emptyState(), final)).toEqual({ tone: "test", sign: null });
    expect(look(test(emptyState(), 55), final)).toEqual({ tone: "test", sign: null });
    expect(look(test(emptyState(), 85), final)).toEqual({ tone: "full", sign: "crown" });
  });
});

describe("the part a lesson's main button leads to", () => {
  const part = (s: ProgressState, l: Lesson, c: Course = A1) => nodePart(s, c, l, studyStep([c], s));

  it("the one it opens on, none once all are done or when it has none", () => {
    expect(part(emptyState(), first)).toBe("words");
    expect(part(emptyState(), third)).toBe("words");
    expect(part(learn(emptyState(), first, ["words", "talk"]), first)).toBe("hear");
    expect(part(learn(emptyState(), first, PARTS), first)).toBeNull();
    expect(part(emptyState(), review)).toBeNull();
    expect(part(emptyState(), lessonsOf(A2)[0], A2)).toBe("words");
    expect(part(emptyState(), lessonsOf(IPA)[0], IPA)).toBe("words");
  });

  it("the one the next step asks for, though it was gone through: a conversation never heard", () => {
    const read = inChapter.reduce((x, l) => learn(x, l, PARTS, (p) => (l === first && p === "talk" ? [] : MARKS_OF[p])), emptyState());
    expect(studyStep([A1], read)).toMatchObject({ kind: "lesson", lesson: { slug: first.slug }, part: "talk", owed: true });
    expect(part(read, first)).toBe("talk");
    expect(part(read, second)).toBeNull();
  });
});

describe("over the lesson that is next", () => {
  const start = (s: ProgressState, l: Lesson, c?: Course) => startText(s, c ?? A1, node(s, l, c));

  it("begin, or go on once some of it is done", () => {
    expect(start(emptyState(), first)).toBe("Bắt đầu");
    expect(start(learn(emptyState(), first, ["words"]), first)).toBe("Học tiếp");
    expect(start(learn(emptyState(), first, ["words", "talk"]), first)).toBe("Học tiếp");
    // one that has no parts
    const [a2] = lessonsOf(A2);
    expect(start(emptyState(), a2, A2)).toBe("Bắt đầu");
    expect(start(practise(emptyState(), A2, a2), a2, A2)).toBe("Học tiếp");
    // a test, taken or not, and a chapter behind the learner that is gone over again
    expect(start(test(atTest, 55), final)).toBe("Bắt đầu");
    expect(start(test(atTest, 55, [review.slug]), review)).toBe("Bắt đầu");
  });
});

describe("leaving the rest of a lesson", () => {
  const may = (s: ProgressState, l: Lesson) => mayLeave(s, A1, node(s, l));
  const covered = learn(emptyState(), first, ["words", "talk"]);

  it("is offered once the lesson is behind the learner, as long as the main button would lead into it", () => {
    expect(may(emptyState(), first)).toBe(false);
    expect(may(learn(emptyState(), first, ["words"]), first)).toBe(false);
    expect(may(covered, first)).toBe(true);
    expect(may(learn(emptyState(), first, PARTS), first)).toBe(false);
    expect(may(applySkipRest(covered, A1.slug, first.slug), first)).toBe(false);
    // one done ahead of its turn
    expect(may(learn(emptyState(), third, ["words", "talk"]), third)).toBe(true);
  });

  it("is not, where the main button never leads: a lesson added behind the learner, any lesson of a level passed", () => {
    expect(may(learn(pastIt, late, ["words", "talk"]), late)).toBe(false);
    expect(may(test(covered, 85), first)).toBe(false);
    expect(may(atTest, first)).toBe(false);
    expect(may(atTest, review)).toBe(false);
  });

  it("names what is left before it does", () => {
    expect(leaveQuestion(covered, A1, first)).toBe("Bài này còn: nghe người thật, bài đọc, nói và viết. Vẫn sang bài sau?");
  });

  it("goes on to the learner's next step, or past a lesson done ahead of its turn to the one after it", () => {
    const to = (s: ProgressState, l: Lesson) => afterLeaving(s, A1, node(s, l))?.slug;
    expect(to(covered, first)).toBe(second.slug);
    expect(to(learn(covered, second, ["words", "talk"]), second)).toBe(third.slug);
    // the last of a chapter: its review, or the part left over in it that comes before
    const all4 = inChapter.reduce((x, l) => learn(x, l, l === lastOfIt ? ["words", "talk"] : PARTS), emptyState());
    expect(to(all4, lastOfIt)).toBe(review.slug);
    const owed = inChapter.reduce((x, l) => learn(x, l, l === lastOfIt ? ["words", "talk"] : l === second ? ["words", "talk", "hear", "read"] : PARTS), emptyState());
    expect(to(applyPutAside(owed, A1.slug, second.slug, "own"), lastOfIt)).toBe(second.slug);
  });
});

describe("the count on a chapter's banner", () => {
  it("leaves out the lessons added behind the learner", () => {
    const count = (s: ProgressState) => chapterCount(coursePath(A1, s, null)[0]);
    expect(count(emptyState())).toEqual({ covered: 0, total: chapter.lessons.length, passed: false });
    expect(count(pastIt)).toEqual({ covered: before.length, total: before.length, passed: true });
    expect(count(learn(pastIt, late, ["words", "talk"]))).toEqual({ covered: before.length, total: before.length, passed: true });
    expect(count(learn(emptyState(), first, ["words", "talk"]))).toMatchObject({ covered: 1, passed: false });
  });
});
