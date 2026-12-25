import { describe, expect, it } from "vitest";
import type { Lesson, LessonPart } from "@/content/types";
import { getCourses, outlineCourse } from "./content";
import { lessonsOf } from "./learn-path";
import { comingOf, comingText, grewLine, leftNames, onlyRead, partEnd, partMarks, partName, PART_NAMES, partTime, practisedLine, SHORT, textOf } from "./part-text";
import { partsOf } from "./parts";
import { applyCompleteLesson, applyFinishSession, applyLeaveMarks, applyPutAside, emptyState, type ProgressState } from "./progress-core";

const courses = (await getCourses()).filter((c) => c.status === "open").map(outlineCourse);
const [A1, IPA] = ["tieng-anh-a1", "phat-am-ipa"].map((s) => courses.find((c) => c.slug === s)!);
const lessons = lessonsOf(A1).filter((l) => l.parts);
const [first, second] = lessons;
/** The parts of a lesson of A1. */
const FIVE = partsOf(first);
/** A lesson that has its exercises where those of A1 have real people. */
const drilled: Lesson = { ...second, slug: "x", parts: { talk: "Sau kỳ nghỉ Tết", drill: "Câu hỏi ở quá khứ", read: "Bốn ngày ở Hà Giang", own: "Kỳ nghỉ của bạn" } };
const WITH_DRILL = { ...A1, modules: [{ ...A1.modules[0], lessons: [drilled] }] };
const at = new Date("2026-12-24T08:00:00");
/** The parts done, one session each. */
const done = (parts: LessonPart[], marks: string[] = [], lesson = first, s: ProgressState = emptyState()) =>
  parts.reduce((x, part) => applyFinishSession(x, { course: A1.slug, lesson: lesson.slug, part, marks, accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, at), s);

describe("the short sessions of a lesson, by name", () => {
  it("each has its place and its name, and the title of its text", () => {
    expect(FIVE.map((p) => partName(first, p))).toEqual(["Phần 1/5: Từ mới", "Phần 2/5: Hội thoại", "Phần 3/5: Nghe người thật", "Phần 4/5: Bài đọc", "Phần 5/5: Nói và viết"]);
    expect(FIVE.map((p) => textOf(first, p))).toEqual([null, first.parts!.talk, first.parts!.hear, first.parts!.read, first.parts!.own]);
    // by the parts the lesson has
    expect(partsOf(drilled).map((p) => partName(drilled, p))).toEqual(["Phần 1/5: Từ mới", "Phần 2/5: Hội thoại", "Phần 3/5: Luyện câu", "Phần 4/5: Bài đọc", "Phần 5/5: Nói và viết"]);
    expect(textOf(drilled, "drill")).toBe("Câu hỏi ở quá khứ");
    const short = { ...drilled, parts: { read: "Bốn ngày ở Hà Giang" } };
    expect(partsOf(short).map((p) => partName(short, p))).toEqual(["Phần 1/2: Từ mới", "Phần 2/2: Bài đọc"]);
    expect(SHORT).toMatch(/^\d+ phút$/);
  });

  it("as marks: those done, the one that is next, the rest; none for a lesson that has no parts", () => {
    const states = (s: ProgressState, now?: LessonPart | null) => partMarks(s, A1, first, now).map((m) => m.state);
    expect(states(emptyState())).toEqual(["now", "ahead", "ahead", "ahead", "ahead"]);
    expect(states(done(["words"]))).toEqual(["done", "now", "ahead", "ahead", "ahead"]);
    // one gone through out of turn is done all the same
    expect(states(done(["words", "read"]))).toEqual(["done", "now", "ahead", "done", "ahead"]);
    expect(states(done([...FIVE]))).toEqual(["done", "done", "done", "done", "done"]);
    // on the screen of a session: this one, whatever comes first
    expect(states(done([...FIVE]), "hear")).toEqual(["done", "done", "now", "done", "done"]);
    expect(states(done(["words"]), null)).toEqual(["done", "ahead", "ahead", "ahead", "ahead"]);
    expect(partMarks(emptyState(), A1, first)[1]).toEqual({ part: "talk", n: 2, name: "Hội thoại", title: first.parts!.talk, state: "ahead" });
    expect(partMarks(done(["words", "talk"], [], drilled), WITH_DRILL, drilled).map((m) => [m.part, m.state])).toEqual([["words", "done"], ["talk", "done"], ["drill", "now"], ["read", "ahead"], ["own", "ahead"]]);
    expect(partMarks(emptyState(), A1, { ...first, parts: undefined })).toEqual([]);
  });

  it("what a lesson still has, in a sentence", () => {
    expect(leftNames(done(["words", "talk"]), A1, first)).toBe("nghe người thật, bài đọc, nói và viết");
    expect(leftNames(done(["words", "talk", "hear", "read"]), A1, first)).toBe("nói và viết");
    expect(leftNames(done([...FIVE]), A1, first)).toBe("");
    expect(leftNames(done(["words", "talk"], [], drilled), WITH_DRILL, drilled)).toBe("luyện câu, bài đọc, nói và viết");
    // the full lesson goes through all but the real people
    expect(leftNames(applyCompleteLesson(emptyState(), A1.slug, first.slug, 90, at), A1, first)).toBe("nghe người thật");
  });
});

describe("how long a short session is said to take", () => {
  it("five minutes, but for the long texts and messages of B2 and C1", () => {
    for (const part of ["words", "talk", "drill", "read", "own"] as const) {
      for (const level of ["A1", "A2", "B1"] as const) expect(partTime(level, part)).toBe(SHORT);
      for (const level of ["B2", "C1"] as const) expect(partTime(level, part)).toBe(part === "read" || part === "own" ? "6–7 phút" : SHORT);
    }
  });
});

describe("what a short session adds to", () => {
  const n = lessons.length;

  it("over the whole course: what was heard to its end, read, said or written, the words known", () => {
    const heard = done(["hear"], ["heard:hear"], second, done(["hear"], ["heard:hear"]));
    expect(grewLine(heard, A1, second, "hear")).toBe(`Đoạn người thật đã nghe: 2/${n}`);
    expect(grewLine(done(["talk"], ["heard:talk"]), A1, first, "talk")).toBe(`Hội thoại đã nghe: 1/${n}`);
    expect(grewLine(done(["read"]), A1, first, "read")).toBe(`Bài đọc đã xong: 1/${n}`);
    expect(grewLine(done(["own"], ["said"]), A1, first, "own")).toBe(`Lần tự nói, tự viết: 1/${n}`);
    expect(grewLine(done(["drill"], [], drilled), WITH_DRILL, drilled, "drill")).toBe("Điểm ngữ pháp đã luyện: 1/1");
    const words = { ...done(["words"]), srs: { "tieng-anh-a1/hello": { box: 1, due: "2026-12-25" }, "tieng-anh-a1/name": { box: 1, due: "2026-12-25" } } };
    expect(grewLine(words, A1, first, "words")).toBe("Vốn từ của bạn: 2 từ");
  });

  it("nothing when it was not heard, said or written: a text only read is not a talk heard", () => {
    expect(grewLine(done(["talk"]), A1, first, "talk")).toBeNull();
    expect(grewLine(done(["hear"]), A1, first, "hear")).toBeNull();
    expect(grewLine(done(["own"]), A1, first, "own")).toBeNull();
    // heard in one lesson, only read in this one
    expect(grewLine(done(["hear"], [], second, done(["hear"], ["heard:hear"])), A1, second, "hear")).toBeNull();
  });
});

describe("what the end of a short session says", () => {
  const four = done(["words", "hear", "read", "own"]);
  const end = (before: ProgressState, part: LessonPart, perfect = false) => partEnd(before, done([part], [], first, before), A1, first, part, perfect);

  it("which part it was, over the title of its lesson", () => {
    expect(end(done(["words"]), "talk")).toEqual({ title: "Xong phần 2/5!", under: first.title });
    // out of turn, or done once more
    expect(end(done(["words"]), "own").title).toBe("Xong phần 5/5!");
    expect(end(done([...FIVE]), "talk").title).toBe("Xong phần 2/5!");
    const drills = done(["words", "talk"], [], drilled);
    expect(partEnd(drills, done(["drill"], [], drilled, drills), WITH_DRILL, drilled, "drill", false).title).toBe("Xong phần 3/5!");
  });

  it("that the lesson now has all of them, whichever was the last", () => {
    expect(end(four, "talk")).toEqual({ title: "Đủ 5 phần!", under: first.title });
  });

  it("without a mistake that comes first, and the part goes under it", () => {
    expect(end(done(["words"]), "talk", true)).toEqual({ title: "Không sai câu nào!", under: `Xong phần 2/5 của bài ${first.title}` });
    expect(end(four, "talk", true)).toEqual({ title: "Không sai câu nào!", under: `Đủ 5 phần của bài ${first.title}` });
  });
});

describe("a conversation, or real people, whose words were only read", () => {
  const read = (s: ProgressState, part: LessonPart) => onlyRead(s, A1, first, part);

  it("is told from one played to its end, now or before", () => {
    for (const part of ["talk", "hear"] as const) {
      expect(read(done([part]), part), part).toBe(true);
      expect(read(done([part], [`heard:${part}`]), part), part).toBe(false);
      expect(read(done([part], [], first, done([part], [`heard:${part}`])), part), part).toBe(false);
    }
    // the other one's sound does not count for it
    expect(read(done(["talk", "hear"], ["heard:hear"]), "talk")).toBe(true);
  });

  it("the other parts have nothing to hear", () => {
    for (const part of ["words", "drill", "read", "own"] as const) expect(read(done([part]), part), part).toBe(false);
  });
});

describe("what is studied next, in a line", () => {
  const lesson: Lesson = { ...first, title: "Đồ ăn và gọi món", parts: { ...first.parts, hear: "Anna đi chợ hải sản" } };
  const next = comingOf(lesson, "hear", true);

  it("by the title of its text, and of its lesson when another was just practised", () => {
    expect(comingText(next)).toEqual({ lead: "Phần 3, nghe người thật", title: "Anna đi chợ hải sản" });
    expect(comingText(comingOf(lesson, "hear", false))).toEqual({ lead: "Phần 3 của bài Đồ ăn và gọi món", title: "Anna đi chợ hải sản" });
    expect(comingText(comingOf(drilled, "drill", true))).toEqual({ lead: "Phần 3, luyện câu", title: "Câu hỏi ở quá khứ" });
  });

  it("a lesson not begun, or one without parts, by its own title", () => {
    expect(comingText(comingOf(lesson, "words", false))).toEqual({ lead: "Bài tiếp", title: "Đồ ăn và gọi món" });
    expect(comingText(comingOf(lesson, null, false))).toEqual({ lead: "Bài tiếp", title: "Đồ ăn và gọi món" });
  });

  it("after a review that comes first", () => {
    expect(comingText(next, true).lead).toBe("Rồi tới phần 3, nghe người thật");
    expect(comingText(comingOf(lesson, null, true), true)).toEqual({ lead: "Rồi tới bài", title: "Đồ ăn và gọi món" });
  });
});

describe("what the full lesson says of the short sessions", () => {
  const said = (n: number) => `Bạn đã làm ${n}/5 phần của bài này trong Luyện nhanh.`;

  it("how many of its parts were done there; nothing to who did none, nor in a lesson without parts", () => {
    expect(practisedLine(emptyState(), A1, first)).toBeNull();
    expect(practisedLine(done(["words"]), A1, first)).toBe(said(1));
    expect(practisedLine(done(["words", "talk", "read"]), A1, first)).toBe(said(3));
    expect(practisedLine(done([...FIVE]), A1, first)).toBe(said(5));
    expect(practisedLine(done(["words", "talk", "drill"], [], drilled), WITH_DRILL, drilled)).toBe(said(3));
    expect(practisedLine(done(["words"]), A1, second)).toBeNull();
    const other = { ...second, parts: undefined };
    const practised = applyFinishSession(emptyState(), { course: A1.slug, lesson: other.slug, accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, at);
    expect(practisedLine(practised, A1, other)).toBeNull();
  });

  it("not what the full lesson itself went through, nor what was heard in it", () => {
    expect(practisedLine(applyCompleteLesson(emptyState(), A1.slug, first.slug, 90, at), A1, first)).toBeNull();
    expect(practisedLine(applyCompleteLesson(done(["words", "talk"]), A1.slug, first.slug, 90, at), A1, first)).toBe(said(2));
    expect(practisedLine(applyLeaveMarks(emptyState(), A1.slug, first.slug, ["hear", "heard:hear"]), A1, first)).toBeNull();
    expect(practisedLine(applyLeaveMarks(done(["words", "talk"]), A1.slug, first.slug, ["hear", "heard:hear"]), A1, first)).toBe(said(2));
  });

  it("a session done over and over is still one part", () => {
    expect(practisedLine(done(["words", "words", "words"]), A1, first)).toBe(said(1));
  });
});

it("the names fit a phone: none longer than the words on a button", () => {
  for (const name of Object.values(PART_NAMES)) expect(name.length, name).toBeLessThanOrEqual(15);
  // put aside, a part is still there to be done
  expect(partMarks(applyPutAside(done(["words", "talk", "hear", "read"]), A1.slug, first.slug, "own"), A1, first)[4].state).toBe("now");
});
