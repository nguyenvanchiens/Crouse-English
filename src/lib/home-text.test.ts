import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { getCourses, summarizeCourse } from "./content";
import { calledBy, chainToSave, FREEZE, headerDays, homeOffer, keptText, learnedLine, numberOf, partsNews, placeOf, resumeText, sentencesOf, sessionOf, streakNote, wasAway } from "./home-text";
import { courseStanding, lessonsOf, studyStep, type StudyStep } from "./learn-path";
import { MARKS_OF, PARTS } from "./part-marks";
import { grewLine } from "./part-text";
import { addDays, applyBuyReward, applyCompleteLesson, applyFarmWelcome, applyFinishSession, applyGameRound, applyPutAside, emptyState, lessonKey, vocabKey, type ProgressState } from "./progress-core";
import type { Item, Outcome } from "./practice";
import { saveSession, sessionKey, type SessionNow } from "./session-store";
import { asWhole } from "./test-whole";

const all = (await getCourses()).filter((c) => c.status === "open").map(summarizeCourse);
const by = (slug: string) => all.find((c) => c.slug === slug)!;
const [A1, A2, B1, B2, C1, IPA] = ["tieng-anh-a1", "tieng-anh-a2", "tieng-anh-b1", "tieng-anh-b2", "tieng-anh-c1", "phat-am-ipa"].map(by);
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

const at = (daysAgo: number) => new Date(`${addDays(TODAY, -daysAgo)}T20:00:00`);
/** One session, so many days ago, with so many words not met before. */
const studied = (s: ProgressState, daysAgo: number, words = 2) =>
  applyFinishSession(
    s,
    { course: A1.slug, lesson: first.slug, accuracy: 90, correct: 5, bestCombo: 1, words: Array.from({ length: words }, (_, i) => ({ key: vocabKey(A1.slug, `word-${daysAgo}-${i}`), ok: true })), xp: 10 },
    at(daysAgo),
  );
/** A learner who studied on these days, once each. */
const came = (daysAgo: number[], words = 2) => daysAgo.reduce((s, ago) => studied(s, ago, words), emptyState());
/** The same with streak freezes in hand. */
const withCards = (s: ProgressState, freezes: number): ProgressState => ({ ...s, rewards: { ...s.rewards, freezes } });
/** The same with so many points to spend. */
const withPoints = (s: ProgressState, points: number): ProgressState => ({ ...s, points: { ...s.points, earned: 1000, spent: 1000 - points } });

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

describe("the line about the days of study", () => {
  const note = (s: ProgressState) => streakNote(s, TODAY);

  it("a chain kept today, or to be kept", () => {
    expect(note(came([3, 2, 1, 0]))).toEqual({ kept: true, text: "Đã giữ chuỗi 4 ngày. Mai học tiếp nhé!" });
    expect(note(came([4, 3, 2, 1]))).toEqual({ kept: false, text: "Học hôm nay để giữ chuỗi 4 ngày." });
    // the day missed is made up for by a freeze
    expect(note(withCards(came([5, 4, 3, 2]), 1)).text).toBe("Học hôm nay để giữ chuỗi 4 ngày.");
  });

  it("a day done that stands alone is one more of all the days studied", () => {
    expect(note(came([0]))).toEqual({ kept: true, text: "Xong ngày học đầu tiên. Mai gặp lại nhé!" });
    expect(note(came([9, 8, 4, 0]))).toEqual({ kept: true, text: "Xong ngày học thứ 4. Hẹn gặp lại!" });
  });

  it("to begin is for who has finished nothing", () => {
    const begin = { kept: false, text: "Học hôm nay để bắt đầu chuỗi ngày học." };
    expect(note(emptyState())).toEqual(begin);
    // the farm's welcome gift is points, not a day of study
    expect(note(applyFarmWelcome(emptyState(), 20, now))).toEqual(begin);
  });

  it("who was away for four days or more is met by all that is still there", () => {
    const twenty = Array.from({ length: 20 }, (_, i) => 28 - i);
    expect(note(came(twenty))).toEqual({ kept: false, text: "Mừng bạn trở lại! 20 ngày học và 40 từ vẫn còn đây." });
    expect(note(came(twenty, 0)).text).toBe("Mừng bạn trở lại! 20 ngày học vẫn còn đây.");
    expect(note(came([6, 5, 4])).text).toBe("Mừng bạn trở lại! 3 ngày học và 6 từ vẫn còn đây.");
    expect(note(came([5, 4, 3])).text).not.toContain("trở lại");
  });

  it("the second day: what the first one brought", () => {
    expect(note(came([1], 4))).toEqual({ kept: false, text: "Mừng bạn trở lại! Hôm qua bạn đã học 4 từ." });
    for (const ago of [2, 3]) expect(note(came([ago], 4)).text).toBe("Mừng bạn trở lại! Hôm trước bạn đã học 4 từ.");
    expect(note(withCards(came([2], 4), 1)).text).toBe("Mừng bạn trở lại! Hôm trước bạn đã học 4 từ.");
    // a game alone is a day of study, without words
    expect(note(applyGameRound(emptyState(), 10, at(1))).text).toBe("Mừng bạn trở lại! Hôm nay học tiếp nhé.");
  });

  it("else the days studied in the last seven", () => {
    expect(note(came([20, 9, 4, 2]))).toEqual({ kept: false, text: "7 ngày qua bạn đã học 2 ngày. Thêm hôm nay nhé!" });
    expect(note(came([8, 7, 6, 3])).text).toBe("7 ngày qua bạn đã học 2 ngày. Thêm hôm nay nhé!");
    expect(note(applyGameRound(came([5]), 10, at(3))).text).toBe("7 ngày qua bạn đã học 2 ngày. Thêm hôm nay nhé!");
    // saved before the days had keys of their own: the chain and its last day are known
    const old = { ...emptyState(), streak: { current: 4, lastDay: addDays(TODAY, -3) }, bestStreak: 6 };
    expect(note(old).text).toBe("7 ngày qua bạn đã học 1 ngày. Thêm hôm nay nhé!");
    // on a phone whose clock was ahead by some weeks, and is right again
    expect(note(came([90, 80, -20])).text).toBe("Mừng bạn trở lại! 3 ngày học và 6 từ vẫn còn đây.");
  });

  it("whatever days they came on, nobody who has studied is told to begin, nor counted a nothing", () => {
    const read = new Set<string>();
    for (let ways = 1; ways < 2 ** 9; ways++) read.add(note(came([9, 8, 7, 6, 5, 4, 3, 2, 1].filter((ago) => ways & (1 << ago - 1)))).text);
    expect([...read].filter((text) => /bắt đầu|(^| )0 |chuỗi 1 /i.test(text))).toEqual([]);
    expect(new Set([...read].map((text) => text.replace(/\d+/g, "n")))).toEqual(
      new Set([
        "Học hôm nay để giữ chuỗi n ngày.",
        "Hôm qua bạn nghỉ. Chuỗi n ngày vẫn giữ được.",
        "Mừng bạn trở lại! n ngày học và n từ vẫn còn đây.",
        "Mừng bạn trở lại! Hôm qua bạn đã học n từ.",
        "Mừng bạn trở lại! Hôm trước bạn đã học n từ.",
        "n ngày qua bạn đã học n ngày. Thêm hôm nay nhé!",
      ]),
    );
  });

  it("three days a week for a month: to begin is read on the first morning only", () => {
    const read: string[] = [];
    let s = emptyState();
    for (let ago = 30; ago >= 0; ago--) {
      const day = addDays(TODAY, -ago);
      read.push(streakNote(s, day).text);
      if ([0, 2, 4].includes((30 - ago) % 7)) {
        s = studied(s, ago);
        read.push(streakNote(s, day).text);
      }
    }
    expect(read[0]).toBe("Học hôm nay để bắt đầu chuỗi ngày học.");
    expect(read.slice(1).filter((text) => /chuỗi/i.test(text))).toEqual([]);
    expect(read.at(-1)).toBe("Xong ngày học thứ 14. Hẹn gặp lại!");
  });
});

describe("what the home page offers besides the day's card", () => {
  const offers = (s: ProgressState, askReminder = true) => homeOffer(s, TODAY, { askReminder, forgets: false });

  it("the reminder from the second day of study on, once the first is behind them", () => {
    expect(offers(emptyState())).toBe("install");
    expect(offers(applyFarmWelcome(emptyState(), 20, now))).toBe("install");
    // the first day's end has just offered it
    expect(offers(came([0]))).toBe("install");
    for (const days of [[1], [1, 0], [3], [40, 0], [5, 4, 3, 2, 1, 0]]) expect(offers(came(days))).toBe("reminder");
  });

  it("not once it was answered, nor where the calendar would lead out of the app it is open in", () => {
    expect(offers(came([1]), false)).toBe("install");
  });

  it("in a browser that may clear what was learned, how to keep it before the reminder, which the first day's end has offered", () => {
    const forgetful = (s: ProgressState, askReminder = true) => homeOffer(s, TODAY, { askReminder, forgets: true });
    for (const days of [[1, 0], [3], [40, 0]]) expect(forgetful(came(days))).toBe("install");
    expect(forgetful(withPoints(came([5, 4, 3, 2]), FREEZE.cost))).toBe("freeze");
  });

  it("nothing besides a streak freeze, which stands under the greeting that day", () => {
    const missedOne = withPoints(came([5, 4, 3, 2]), FREEZE.cost);
    expect([true, false].map((ask) => offers(missedOne, ask))).toEqual(["freeze", "freeze"]);
    expect(offers(applyBuyReward(missedOne, FREEZE, now))).toBe("reminder");
  });
});

describe("a line that breaks between its sentences", () => {
  it("is cut after a sentence, and not within a number", () => {
    expect(sentencesOf("Hôm qua bạn nghỉ. Chuỗi 6 ngày vẫn giữ được.")).toEqual(["Hôm qua bạn nghỉ.", "Chuỗi 6 ngày vẫn giữ được."]);
    expect(sentencesOf("Mừng bạn trở lại! 20 ngày học vẫn còn đây.")).toEqual(["Mừng bạn trở lại!", "20 ngày học vẫn còn đây."]);
    expect(sentencesOf("Đã đổi thẻ đóng băng. Bạn còn 1.070 điểm.")).toEqual(["Đã đổi thẻ đóng băng.", "Bạn còn 1.070 điểm."]);
  });
});

describe("a chain that a streak freeze would still save", () => {
  /** So many days in a row, the last of them `ago` days ago, and just the price of a freeze. */
  const chain = (length: number, ago = 2) => withPoints(came(Array.from({ length }, (_, i) => ago + length - 1 - i)), FREEZE.cost);
  const saves = (s: ProgressState) => chainToSave(s, TODAY);

  it("is one on the day after a single day missed, and on no other", () => {
    expect([0, 1, 2, 3, 4, 9].map((ago) => saves(chain(6, ago)))).toEqual([null, null, 6, null, null, null]);
  });

  it("of three days or more, by its own length and not the best one ever", () => {
    expect([1, 2, 3, 4].map((length) => saves(chain(length)))).toEqual([null, null, 3, 4]);
    expect(saves({ ...chain(4), bestStreak: 12 })).toBe(4);
  });

  it("for who can pay the price in the shop and has none in hand", () => {
    expect(saves(withPoints(chain(6), FREEZE.cost - 1))).toBeNull();
    expect(saves(withPoints(chain(6), FREEZE.cost + 1))).toBe(6);
    expect(saves(withCards(chain(6), 1))).toBeNull();
  });

  it("the greeting says so, and that today keeps it once the freeze is bought", () => {
    const missed = chain(6);
    expect(streakNote(missed, TODAY)).toEqual({ kept: false, text: "Hôm qua bạn nghỉ. Chuỗi 6 ngày vẫn giữ được." });
    const bought = applyBuyReward(missed, FREEZE, now);
    expect(saves(bought)).toBeNull();
    expect(streakNote(bought, TODAY)).toEqual({ kept: false, text: "Học hôm nay để giữ chuỗi 6 ngày." });
    expect(streakNote(studied(bought, 0), TODAY).text).toBe("Đã giữ chuỗi 7 ngày. Mai học tiếp nhé!");
    // who cannot buy it is not told of it
    expect(streakNote(withPoints(missed, FREEZE.cost - 1), TODAY).text).toBe("7 ngày qua bạn đã học 5 ngày. Thêm hôm nay nhé!");
  });
});

describe("what stands for a learner in the site's header", () => {
  it("their days in a row, lit once today is done", () => {
    expect(headerDays(came([2, 1]), TODAY)).toMatchObject({ look: "chain", count: 2, label: "Chuỗi 2 ngày học, hôm nay chưa học. Về trang học của tôi" });
    expect(headerDays(came([2, 1, 0]), TODAY)).toMatchObject({ look: "kept", count: 3, label: "Chuỗi 3 ngày học, hôm nay đã học. Về trang học của tôi" });
    expect(headerDays(withCards(came([3, 2]), 1), TODAY)).toMatchObject({ look: "chain", count: 2 });
  });

  it("with no chain left, all the days they have studied and never a nothing", () => {
    expect(headerDays(came([30, 9, 4, 2]), TODAY)).toMatchObject({ look: "days", count: 4, label: "Đã học 4 ngày, hôm nay chưa học. Về trang học của tôi" });
    expect(headerDays(came([30, 9, 4, 2, 0]), TODAY)).toMatchObject({ look: "kept", count: 1 });
  });

  it("who has enrolled and finished nothing keeps the flame to be lit", () => {
    expect(headerDays(emptyState(), TODAY)).toMatchObject({ look: "chain", count: 0 });
  });
});

describe("what has been learned, under the day's card", () => {
  const line = (s: ProgressState) => learnedLine(all, s);
  /** The number at the end of what a session tells of the learner's growing total. */
  const told = (s: ProgressState, lesson: Lesson, part: LessonPart, c = A1) => Number(grewLine(s, c, lesson, part)?.match(/: (\d+)/)?.[1]);

  it("nothing for who has met no word, whatever else they have done", () => {
    expect(line(emptyState())).toBeNull();
    expect(line(applyGameRound(emptyState(), 10, now))).toBeNull();
    expect(line(cover(emptyState(), A1))).toBeNull();
  });

  it("the words alone from the first session on", () => {
    expect(line(came([0], 4))).toBe("4 từ");
  });

  it("then the lessons behind the learner and what they read, each once there is any", () => {
    expect(line(done(came([0], 4), second, ["read"]))).toBe("4 từ · 1 bài đọc");
    const three = study(A1).filter((l) => l.parts).slice(0, 3);
    expect(line(cover(came([0], 4), A1, three))).toBe("4 từ · 3 bài đã qua · 3 bài đọc");
  });

  it("says the numbers that the end of a session and the learner's own page say", () => {
    const s = cover(cover(cover(came([3, 0], 5), A1, study(A1).slice(0, 7)), A2, study(A2).slice(0, 2)), IPA, study(IPA).slice(0, 1));
    const last = study(A1).slice(0, 7).filter((l) => l.parts).at(-1)!;
    const behind = all.reduce((n, c) => n + courseStanding(c, s).covered, 0);
    expect(behind).toBe(10);
    // of all courses together
    const read = told(s, last, "read") + told(s, study(A2)[0], "read", A2) + told(s, study(IPA)[0], "read", IPA);
    expect(line(s)).toBe(`${told(s, first, "words")} từ · ${behind} bài đã qua · ${read} bài đọc`);
  });
});

describe("whether somebody was away", () => {
  it("from the fourth day on, until they study again", () => {
    expect([1, 2, 3, 4, 5, 60].map((ago) => wasAway(came([ago]), TODAY))).toEqual([false, false, false, true, true, true]);
    expect(wasAway(came([9, 0]), TODAY)).toBe(false);
    expect(wasAway(emptyState(), TODAY)).toBe(false);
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
    const onB2 = tested(cover(tested(cover(onA2, A2), A2, 80), B1), B1, 80);
    expect(sessionOf(step(onB2, all.map((c) => (c === B2 ? asWhole(c) : c))), onB2)).toBe(of(study(B2)[0], null, B2));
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
    expect(partsNews(behind(IPA), IPA)).toContain("Mỗi bài phát âm nay học theo 5 phần ngắn: từ mới, hội thoại, luyện câu, bài đọc, nói và viết.");
    // those of a course whose lessons have no parts
    const whole = { ...A1, modules: A1.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => ({ ...l, parts: undefined })) })) };
    expect(partsNews(behind(A1), whole)).toBeNull();
    // begun once lessons had them
    expect(partsNews(cover(emptyState(), A1, study(A1).slice(0, 3)), A1)).toBeNull();
    const drilled = { ...A1, level: "A2" as const, modules: A1.modules.map((m) => ({ ...m, lessons: m.lessons.map((l) => ({ ...l, ...(l.parts ? { parts: { talk: "a", drill: "b", read: "c", own: "d" } } : {}) })) })) };
    expect(partsNews(behind(A1), drilled)).toContain("Mỗi bài A2 nay học theo 5 phần ngắn: từ mới, hội thoại, luyện câu, bài đọc, nói và viết.");
  });
});
