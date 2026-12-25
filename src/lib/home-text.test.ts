import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { getCourses, summarizeCourse } from "./content";
import { calledBy, keptText, numberOf, partsNews, placeOf, resumeText, sessionOf, streakNote } from "./home-text";
import { courseStanding, lessonsOf, studyStep, type StudyStep } from "./learn-path";
import { MARKS_OF, PARTS } from "./part-marks";
import { addDays, applyCompleteLesson, applyFinishSession, applyPutAside, emptyState, lessonKey, type ProgressState } from "./progress-core";
import type { Item, Outcome } from "./practice";
import { saveSession, sessionKey, type SessionNow } from "./session-store";

const all = (await getCourses()).filter((c) => c.status === "open").map(summarizeCourse);
const by = (slug: string) => all.find((c) => c.slug === slug)!;
const [A1, A2, B1, C1, IPA] = ["tieng-anh-a1", "tieng-anh-a2", "tieng-anh-b1", "tieng-anh-c1", "phat-am-ipa"].map(by);
const study = (c: Course) => lessonsOf(c).filter((l) => !l.final);
const [first, second] = study(A1);
const TODAY = "2026-12-24";
const now = new Date(`${TODAY}T08:00:00`);
const EVERY_PART = [...PARTS, ...PARTS.flatMap((p) => MARKS_OF[p])];

/** Some lessons behind the learner, with all the parts they have. */
const cover = (s: ProgressState, c: Course, lessons = study(c)): ProgressState => ({
  ...s,
  parts: { ...s.parts, ...Object.fromEntries(lessons.filter((l) => l.parts).map((l) => [lessonKey(c.slug, l.slug), EVERY_PART])) },
  practiced: { ...s.practiced, ...Object.fromEntries(lessons.map((l) => [lessonKey(c.slug, l.slug), { n: 2, best: 90, at: "2026-12-01T00:00:00.000Z", covered: true }])) },
});
const done = (s: ProgressState, l: Lesson, parts: LessonPart[]) =>
  parts.reduce((x, part) => applyFinishSession(x, { course: A1.slug, lesson: l.slug, part, marks: MARKS_OF[part], accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, now), s);
const tested = (s: ProgressState, c: Course, score: number, weak: string[] = []) => applyCompleteLesson(s, c.slug, lessonsOf(c).find((l) => l.final)!.slug, score, now, "final", { weak });

describe("where a lesson is", () => {
  it("its level, its chapter, its place among all that is asked of the learner but the test", () => {
    expect(placeOf(emptyState(), A1, first)).toBe(`A1 · Chương 1 · Bài 1/${study(A1).length}`);
    expect(placeOf(emptyState(), A1, study(A1).at(-1)!)).toBe(`A1 · Chương 4 · Bài ${study(A1).length}/${study(A1).length}`);
    expect(placeOf(emptyState(), IPA, study(IPA)[0])).toMatch(/^Phát âm · Chương 1 · Bài 1\//);
  });

  it("without the level where it is named already", () => {
    expect(placeOf(emptyState(), A1, second, false)).toBe(`Chương 1 · Bài 2/${study(A1).length}`);
  });

  it("counts as the rest of the site does, for who was past the place of a lesson added since", () => {
    const late = study(A1).findIndex((l) => l.late);
    const after = study(A1).slice(late + 1).find((l) => !l.late)!;
    const s = { ...emptyState(), before: [lessonKey(A1.slug, after.slug)] };
    expect(courseStanding(A1, s).total).toBeLessThan(study(A1).length);
    // one place less than for who comes to it now
    expect(placeOf(s, A1, after, false)).toMatch(new RegExp(` · Bài ${study(A1).indexOf(after)}/${courseStanding(A1, s).total}$`));
    // no number is above the total, and the added lesson itself has none
    const past = { ...emptyState(), before: study(A1).filter((l) => !l.late).map((l) => lessonKey(A1.slug, l.slug)) };
    const { total } = courseStanding(A1, past);
    expect(study(A1).filter((l) => !l.late).map((l) => numberOf(past, A1, l))).toEqual(Array.from({ length: total }, (_, i) => `Bài ${i + 1}/${total}`));
    expect(numberOf(past, A1, study(A1)[late])).toBe("Bài mới thêm");
    expect(numberOf(emptyState(), A1, study(A1)[late])).toBe(`Bài ${late + 1}/${study(A1).length}`);
  });
});

describe("the line about the days in a row", () => {
  const streak = (current: number, daysAgo: number | null, best = current, freezes = 0): ProgressState => {
    const s = emptyState();
    return { ...s, streak: { current, lastDay: daysAgo === null ? null : addDays(TODAY, -daysAgo) }, bestStreak: best, rewards: { ...s.rewards, freezes } };
  };

  it("kept today, to be kept, lost, or not begun", () => {
    expect(streakNote(streak(4, 0), TODAY)).toEqual({ kept: true, text: "Đã giữ chuỗi 4 ngày. Mai học tiếp nhé!" });
    expect(streakNote(streak(4, 1), TODAY)).toEqual({ kept: false, text: "Học hôm nay để giữ chuỗi 4 ngày." });
    expect(streakNote(streak(4, 3, 6), TODAY)).toEqual({ kept: false, text: "Chuỗi cũ của bạn là 6 ngày. Bắt đầu lại nhé!" });
    expect(streakNote(streak(0, null), TODAY)).toEqual({ kept: false, text: "Học hôm nay để bắt đầu chuỗi ngày học." });
  });

  it("a day missed is made up for by a freeze", () => {
    expect(streakNote(streak(4, 2, 6, 1), TODAY).text).toBe("Học hôm nay để giữ chuỗi 4 ngày.");
    expect(streakNote(streak(4, 2, 6, 0), TODAY).text).toBe("Chuỗi cũ của bạn là 6 ngày. Bắt đầu lại nhé!");
  });

  it("a single day lost is no streak to look back on", () => {
    expect(streakNote(streak(1, 5, 1), TODAY).text).toBe("Học hôm nay để bắt đầu chuỗi ngày học.");
  });
});

describe("the name a learner is greeted by", () => {
  it("as they wrote it, when it is short", () => {
    expect(calledBy(null)).toBe("bạn");
    expect(calledBy("Hoa")).toBe("Hoa");
    expect(calledBy("Minh Anh")).toBe("Minh Anh");
  });

  it("the given name of a full one, as on a certificate", () => {
    expect(calledBy("Nguyễn Thị Hoa")).toBe("Hoa");
    expect(calledBy("  Trần  Văn   Nam ")).toBe("Nam");
  });

  it("with the word before it, when alone it would only mean \"you\"", () => {
    expect(calledBy("Nguyễn Thị Minh Anh")).toBe("Minh Anh");
    expect(calledBy("NGUYỄN THỊ MINH ANH")).toBe("MINH ANH");
  });
});

describe("a session left unfinished today", () => {
  const kept = new Map<string, string>();
  beforeEach(() => {
    kept.clear();
    vi.stubGlobal("window", { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } });
  });
  const q = (n: number): Item => ({ id: `meaning-${n}`, kind: "meaning", word: { w: "a", ipa: "", vi: "b" }, key: "k", options: ["b"], answer: 0 });
  const left = (over: Partial<SessionNow> = {}): SessionNow => ({
    queue: Array.from({ length: 10 }, (_, i) => q(i)), index: 3, answer: null, graded: null, outcomes: [{ item: q(0), ok: true, retry: false } as Outcome], resolved: 3, combo: 1, seconds: 40, marks: [], heard: [], ...over,
  });
  const step = (s: ProgressState, courses = all) => studyStep(courses, s) as StudyStep;
  const of = (lesson: Lesson, part: LessonPart | null, c = A1) => sessionKey({ course: c.slug, lesson: lesson.slug }, part);

  it("is the one the step's button opens", () => {
    expect(sessionOf(step(emptyState()), emptyState())).toBe(of(first, "words"));
    const begun = done(emptyState(), first, ["words", "talk"]);
    expect(sessionOf(step(begun), begun)).toBe(of(first, "hear"));
    const onA2 = tested(cover(emptyState(), A1), A1, 80);
    expect(sessionOf(step(onA2), onA2)).toBe(of(study(A2)[0], "words", A2));
    // no parts there
    const onB1 = tested(cover(onA2, A2), A2, 80);
    expect(sessionOf(step(onB1), onB1)).toBe(of(study(B1)[0], null, B1));
  });

  it("a chapter gone over is a session of its own; the test is none; the end of the way opens the review", () => {
    const review = A1.modules[1].lessons.find((l) => l.review)!;
    const failed = tested(cover(emptyState(), A1), A1, 55, [review.slug]);
    expect(step(failed).kind).toBe("chapter");
    expect(sessionOf(step(failed), failed)).toBe(of(review, null));
    const ready = cover(emptyState(), A1);
    expect(step(ready).kind).toBe("test");
    expect(sessionOf(step(ready), ready)).toBeNull();
    const last = tested(cover(emptyState(), C1), C1, 80);
    expect(step(last).kind).toBe("done");
    expect(sessionOf(step(last), last)).toBe(sessionKey(null, null));
  });

  it("a lesson its button opens by no part goes on with the first part not done, as its page does", () => {
    const s = done(emptyState(), first, ["words"]);
    expect(sessionOf({ kind: "lesson", course: A1, lesson: first, levelUp: false }, s)).toBe(of(first, "talk"));
  });

  it("says how much is left of it, on its own day only", () => {
    const key = of(first, "hear");
    expect(resumeText(key, TODAY)).toBeNull();
    saveSession(key, TODAY, left());
    expect(resumeText(key, TODAY)).toBe("Làm tiếp · còn 7 câu");
    expect(resumeText(key, addDays(TODAY, 1))).toBeNull();
    expect(resumeText(of(first, "talk"), TODAY)).toBeNull();
    expect(resumeText(null, TODAY)).toBeNull();
  });

  it("still has one when only the end of the last question is left", () => {
    const key = sessionKey(null, null);
    saveSession(key, TODAY, left({ index: 9, answer: { kind: "choice", index: 0 }, graded: { ok: true, answer: "b" } }));
    expect(resumeText(key, TODAY)).toBe("Làm tiếp · còn 1 câu");
  });
});

describe("a part put aside", () => {
  const chapter = A1.modules[0].lessons.filter((l) => l.parts);
  /** the first chapter behind the learner but for the last part of its first lesson, put aside */
  const aside = applyPutAside(chapter.reduce((s, l) => done(s, l, l === first ? ["words", "talk", "hear", "read"] : [...PARTS]), emptyState()), A1.slug, first.slug, "own");

  it("comes back before its chapter is gone over, and says so", () => {
    expect(studyStep(all, aside)).toMatchObject({ kind: "lesson", lesson: { slug: first.slug }, part: "own", owed: true });
    expect(keptText("own", false)).toBe("Đã để dành phần Nói và viết, sẽ nhắc bạn trước khi ôn chương.");
  });

  it("a second time it does not, and nothing says that it will", () => {
    const again = applyPutAside(aside, A1.slug, first.slug, "own");
    expect(studyStep(all, again)).toMatchObject({ kind: "lesson", lesson: { review: true } });
    expect(keptText("own", true)).toBe("Phần Nói và viết vẫn có trong lộ trình, lúc nào học cũng được.");
  });
});

describe("what lessons have more of than before", () => {
  it("is told to who had lessons of the course behind them then, by the parts these now have", () => {
    const behind = (c: Course): ProgressState => ({ ...cover(emptyState(), c, study(c).slice(0, 3)), before: study(c).slice(0, 3).map((l) => lessonKey(c.slug, l.slug)) });
    expect(partsNews(behind(A1), A1)).toBe("Mỗi bài A1 nay học theo 5 phần ngắn: từ mới, hội thoại, nghe người thật, bài đọc, nói và viết. Bài bạn đã qua vẫn là đã qua.");
    // lessons behind them on another level are no news here
    expect(partsNews(behind(A1), A2)).toBeNull();
    // those of this one have no parts
    expect(partsNews(behind(C1), C1)).toBeNull();
    // begun once lessons had them
    expect(partsNews(cover(emptyState(), A1, study(A1).slice(0, 3)), A1)).toBeNull();
    const drilled = { ...A1, level: "A2" as const, modules: A1.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => ({ ...l, ...(l.parts ? { parts: { talk: "a", drill: "b", read: "c", own: "d" } } : {}) })) })) };
    expect(partsNews(behind(A1), drilled)).toContain("Mỗi bài A2 nay học theo 5 phần ngắn: từ mới, hội thoại, luyện câu, bài đọc, nói và viết.");
  });
});
