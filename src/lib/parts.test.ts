import { describe, expect, it } from "vitest";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { courseStanding, coursePath, stepAfter, stepHref, studyStep } from "./learn-path";
import { CHANGED_COURSES, COURSE_PARTS } from "./part-marks";
import { partsDone, partsOf, partToDo, partToOpen, PARTS } from "./parts";
import { applyCompleteLesson, applyFinishSession, applyLeaveMarks, applyPutAside, applySkipRest, certificateStatus, courseProgress, emptyState, lastCompletedAt, parseState, partsCopy, savedState, type ProgressState } from "./progress-core";

const named = { talk: "Hội thoại", hear: "Người thật", read: "Bài đọc", own: "Lời của bạn" };
const lesson = (slug: string, more: Partial<Lesson> = {}): Lesson => ({ slug, title: slug.toUpperCase(), minutes: 25, steps: [{ type: "exercise", items: [{ kind: "fill-blank", id: `${slug}-1`, prompt: "___", answers: ["x"] }] }], parts: named, ...more });
const review = (n: number): Lesson => ({ slug: `on-tap-chuong-${n}`, title: `Ôn tập ${n}`, minutes: 15, review: true, steps: [{ type: "exercise", items: [{ kind: "fill-blank", id: `r${n}`, prompt: "___", answers: ["x"] }] }] });
const C: Course = {
  slug: "c",
  title: "Khóa C",
  level: "A1",
  goal: "lo-trinh",
  summary: "",
  outcomes: [],
  audience: [],
  teacher: { name: "", bio: "", initials: "" },
  faqs: [],
  status: "open",
  modules: [
    { id: "m1", title: "Một", lessons: [lesson("a"), lesson("b"), lesson("moi", { late: true }), review(1)] },
    { id: "m2", title: "Hai", lessons: [lesson("d"), review(2)] },
    { id: "m-final", title: "Cuối", lessons: [{ slug: "kiem-tra-cuoi-khoa", title: "Kiểm tra", minutes: 25, final: true, steps: [] }] },
  ],
};
const get = (slug: string) => C.modules.flatMap((m) => m.lessons).find((l) => l.slug === slug)!;
const [a, b, moi, r1, d, r2] = ["a", "b", "moi", "on-tap-chuong-1", "d", "on-tap-chuong-2"].map(get);

const at = (n: number) => new Date(2026, 0, 1, 8, n);
let clock = 0;
/** A session of a part, right often enough, its words all met. */
const did = (s: ProgressState, l: Lesson, part?: LessonPart, marks: string[] = []) =>
  applyFinishSession(s, { course: C.slug, lesson: l.slug, accuracy: 90, correct: 9, bestCombo: 3, words: [], xp: 10, ...(part ? { part, marks } : {}) }, at(clock++));
const HEARD: Record<LessonPart, string[]> = { words: [], talk: ["heard:talk"], hear: ["heard:hear"], drill: [], read: [], own: ["said", "wrote"] };
const all = (s: ProgressState, l: Lesson) => partsOf(l).reduce((x, p) => did(x, l, p, HEARD[p]), s);
const full = (s: ProgressState, l: Lesson, score = 90) => applyCompleteLesson(s, C.slug, l.slug, score, at(clock++), l.final ? "final" : l.review ? "review" : "lesson");
const next = (s: ProgressState) => {
  const x = studyStep([C], s)!;
  return x.kind === "lesson" ? [x.lesson.slug, x.part ?? null, ...(x.owed ? ["owed"] : [])] : [x.kind];
};
/** A learner of the days before the parts: these lessons behind them, practised twice. */
const old = (...lessons: Lesson[]): ProgressState =>
  parseState(JSON.stringify({ ...savedState(lessons.reduce((s, l) => did(did(s, l), l), emptyState())) }));

describe("a lesson learned part by part", () => {
  it("starts with its words, and the main button leads through every part, also once the lesson is passed", () => {
    let s = emptyState();
    expect(next(s)).toEqual(["a", "words"]);
    const seen: unknown[] = [];
    for (const p of partsOf(a)) {
      s = did(s, a, p, HEARD[p]);
      seen.push([...next(s), courseStanding(C, s).covered]);
    }
    expect(seen).toEqual([
      ["a", "talk", 0],
      // two sessions: passed, and on it goes
      ["a", "hear", 1],
      ["a", "read", 1],
      ["a", "own", 1],
      ["b", "words", 1],
    ]);
    expect([...partsDone(s, C, a)]).toEqual([...partsOf(a)]);
    expect(stepHref(studyStep([C], s)!)).toBe("/luyen/c/b?phan=words");
  });

  it("has only the parts it has a text for: real people in one, its exercises in another", () => {
    expect(partsOf(a)).toEqual(["words", "talk", "hear", "read", "own"]);
    expect(partsOf(r1)).toEqual([]);
    const drilled = lesson("k", { parts: { talk: "Hội thoại", drill: "Quá khứ đơn", read: "Bài đọc", own: "Lời của bạn" } });
    expect(partsOf(drilled)).toEqual(["words", "talk", "drill", "read", "own"]);
    let s = emptyState();
    const opened: unknown[] = [];
    for (const p of partsOf(drilled)) {
      opened.push(partToOpen(s, C, drilled), partToDo(s, C, drilled));
      s = did(s, drilled, p, HEARD[p]);
    }
    expect(opened).toEqual(partsOf(drilled).flatMap((p) => [p, p]));
    expect([partToOpen(s, C, drilled), partToDo(s, C, drilled)]).toEqual([null, null]);
    // the full lesson goes through its exercises
    expect([...partsDone(full(emptyState(), drilled), C, drilled)]).toEqual([...partsOf(drilled)]);
    // all kinds there are, in the order a lesson has them
    for (const parts of Object.values(COURSE_PARTS)) expect(PARTS.filter((p) => parts.includes(p))).toEqual([...parts]);
  });

  it("counts the words as done for who had practised the lesson before", () => {
    const s = did(emptyState(), a);
    expect(next(s)).toEqual(["a", "talk"]);
    expect([...partsDone(s, C, a)]).toEqual(["words"]);
  });

  it("comes back to its words when another part was opened first, though the lesson was practised", () => {
    const s = did(did(emptyState(), a, "talk", HEARD.talk), a, "read");
    expect([...partsDone(s, C, a)]).toEqual(["talk", "read"]);
    expect(next(s)).toEqual(["a", "words"]);
    expect(next(did(s, a, "words"))).toEqual(["a", "hear"]);
    // one practised before it had parts keeps its words, whatever is opened, put aside or heard next
    const practised = did(emptyState(), a);
    expect([...partsDone(did(practised, a, "read"), C, a)]).toEqual(["words", "read"]);
    expect([...partsDone(applyLeaveMarks(practised, C.slug, a.slug, ["hear", "heard:hear"]), C, a)]).toEqual(["words", "hear"]);
    expect([...partsDone(applyPutAside(practised, C.slug, a.slug, "own"), C, a)]).toEqual(["words"]);
  });

  it("does not lead into the parts of a lesson done in full, but opens on real people from the path", () => {
    const s = full(emptyState(), a);
    expect(next(s)).toEqual(["b", "words"]);
    expect([...partsDone(s, C, a)]).toEqual(["words", "talk", "read", "own"]);
    expect(partToOpen(s, C, a)).toBe("hear");
    expect(partToDo(s, C, a)).toBeNull();
  });

  it("a chapter review has no parts", () => {
    expect(partToOpen(emptyState(), C, r1)).toBeNull();
    expect(partToDo(emptyState(), C, r1)).toBeNull();
  });
});

describe("what the full lesson leaves of its listening", () => {
  it("is added to the lesson's marks, and nothing else changes: no session, no day of study, no points", () => {
    const s = did(emptyState(), a, "talk");
    expect(applyLeaveMarks(s, C.slug, a.slug, ["heard:talk"])).toEqual({ ...s, parts: { "c/a": ["talk", "heard:talk"] } });
    expect(applyLeaveMarks(s, C.slug, b.slug, ["hear", "heard:hear"])).toEqual({ ...s, parts: { "c/a": ["talk"], "c/b": ["hear", "heard:hear"] } });
  });

  it("leaves the very same progress when all of it was there: nothing to save", () => {
    const s = applyLeaveMarks(emptyState(), C.slug, a.slug, ["heard:talk"]);
    expect(applyLeaveMarks(s, C.slug, a.slug, ["heard:talk"])).toBe(s);
    expect(applyLeaveMarks(s, C.slug, a.slug, [])).toBe(s);
  });

  it("counts later on: the real people heard there are not still to do, a conversation heard there is not offered again", () => {
    const met = full(applyLeaveMarks(emptyState(), C.slug, a.slug, ["hear", "heard:hear"]), a);
    expect(partToOpen(met, C, a)).toBeNull();
    // its conversation left before the end in the short session, but heard whole in the full lesson
    let s = (["words", "talk", "hear", "read", "own"] as const).reduce((x, p) => did(x, a, p, p === "talk" ? [] : HEARD[p]), emptyState());
    s = all(all(s, b), moi);
    expect(next(s)).toEqual(["a", "talk", "owed"]);
    expect(next(applyLeaveMarks(s, C.slug, a.slug, ["heard:talk"]))).toEqual(["on-tap-chuong-1", null]);
  });
});

describe("a learner from before the parts", () => {
  it("is not sent back into the lessons behind them, and finds the parts there when they open one", () => {
    const s = old(a);
    expect(s.before).toEqual(["c/a"]);
    expect(next(s)).toEqual(["b", "words"]);
    expect(partToOpen(s, C, a)).toBe("talk");
    // nor once they have looked at one of its parts
    const looked = did(s, a, "talk");
    expect(next(looked)).toEqual(["b", "words"]);
    expect(partToOpen(looked, C, a)).toBe("hear");
  });

  it("goes through the parts of the lesson they were in the middle of", () => {
    const s = parseState(JSON.stringify(savedState(did(emptyState(), a))));
    expect(s.before).toEqual([]);
    expect(next(s)).toEqual(["a", "talk"]);
  });

  it("keeps what was behind them then, however much they do after", () => {
    let s = old(a);
    s = parseState(JSON.stringify(savedState(s)), null, JSON.stringify(partsCopy(s)));
    s = all(s, b);
    const read = parseState(JSON.stringify(savedState(s)), null, JSON.stringify(partsCopy(s)));
    expect(read.before).toEqual(["c/a"]);
    expect(read.parts).toEqual(s.parts);
    // the progress itself does not carry them: a page from before would save it without
    expect(savedState(s)).not.toHaveProperty("parts");
    expect(savedState(s)).not.toHaveProperty("before");
  });
});

describe("a course that changed after another", () => {
  // saved while only A1 had parts: nothing says so
  const covered = (...keys: string[]): ProgressState => ({ ...emptyState(), practiced: Object.fromEntries(keys.map((k) => [k, { n: 3, best: 90, at: at(0).toISOString(), covered: true }])) });
  const main = (s: ProgressState) => JSON.stringify(savedState(s));
  const [A1, A2] = CHANGED_COURSES;

  it("leaves its lessons behind who had been through them, and takes none of the other's for one from before", () => {
    const s = covered(`${A1}/x`, `${A1}/y`, `${A2}/x`, "ielts/x");
    const read = parseState(main(s), null, JSON.stringify({ marks: { [`${A1}/y`]: ["words", "talk"] }, before: [`${A1}/x`] }));
    expect(read.before).toEqual([`${A1}/x`, `${A2}/x`]);
    expect(read.parts).toEqual({ [`${A1}/y`]: ["words", "talk"] });
  });

  it("is known from then on: what is gone through later is not from before", () => {
    const first = parseState(main(covered(`${A2}/x`)), null, JSON.stringify({ marks: {}, before: [] }));
    const later = { ...first, practiced: covered(`${A2}/x`, `${A2}/y`).practiced };
    expect(parseState(main(later), null, JSON.stringify(partsCopy(first))).before).toEqual([`${A2}/x`]);
  });

  it("a lesson under way in its parts goes on, when a page opened before the change saves what it knows of the courses", () => {
    const first = parseState(main(covered(`${A2}/x`)), null, JSON.stringify({ marks: {}, before: [] }));
    const under = { ...first, practiced: covered(`${A2}/x`, `${A2}/y`).practiced, parts: { [`${A2}/x`]: ["words"], [`${A2}/y`]: ["words", "talk"] } } as ProgressState;
    const old = JSON.stringify({ ...partsCopy(under), courses: [A1] });
    const read = parseState(main(under), null, old);
    // the one behind them before stays there, also when they have gone through a part of it since
    expect(read.before).toEqual([`${A2}/x`]);
    expect(read.parts).toEqual(under.parts);
  });

  it("may change once more: what was gone through between the two changes is left behind too", () => {
    // B1 got a lesson first, and its parts some hours later: a page opened in between has written down the first change
    const between = JSON.stringify({ marks: {}, before: ["tieng-anh-b1/x"], courses: ["tieng-anh-a1", "tieng-anh-a2", "tieng-anh-b1"] });
    const s = covered(`${A2}/x`, "tieng-anh-b1/x", "tieng-anh-b1/y");
    const read = parseState(main(s), null, between);
    expect(read.before).toEqual(["tieng-anh-b1/x", "tieng-anh-b1/y"]);
    const later = { ...read, practiced: covered("tieng-anh-b1/x", "tieng-anh-b1/y", "tieng-anh-b1/z").practiced };
    expect(parseState(main(later), null, JSON.stringify(partsCopy(read))).before).toEqual(["tieng-anh-b1/x", "tieng-anh-b1/y"]);
  });

  it("changes nothing for who begins today, nor for who comes from before all of them", () => {
    expect(parseState(null, null, null).before).toEqual([]);
    expect(parseState(main(covered(`${A1}/x`, `${A2}/x`, "tieng-anh-b1/x"))).before).toEqual([`${A1}/x`, `${A2}/x`, "tieng-anh-b1/x"]);
  });
});

describe("putting a part aside", () => {
  const upToOwn = (l: Lesson) => (s: ProgressState) => (["words", "talk", "hear", "read"] as const).reduce((x, p) => did(x, l, p, HEARD[p]), s);

  it("goes on to the next lesson, and is offered once more before the chapter is gone over", () => {
    let s = applyPutAside(upToOwn(a)(emptyState()), C.slug, a.slug, "own");
    expect(next(s)).toEqual(["b", "words"]);
    expect(partToOpen(s, C, a)).toBe("own");
    s = all(all(s, b), moi);
    expect(next(s)).toEqual(["a", "own", "owed"]);
    expect(next(applyPutAside(s, C.slug, a.slug, "own"))).toEqual(["on-tap-chuong-1", null]);
    expect(next(did(s, a, "own", HEARD.own))).toEqual(["on-tap-chuong-1", null]);
    // done without a word said: that was the offer
    expect(next(did(s, a, "own", ["wrote"]))).toEqual(["on-tap-chuong-1", null]);
  });

  it("offers again, once, a conversation or people not heard to the end, and own words never said", () => {
    let s = emptyState();
    s = did(did(did(did(did(s, a, "words"), a, "talk"), a, "hear", ["heard:hear"]), a, "read"), a, "own", ["wrote"]);
    s = all(all(s, b), moi);
    expect(next(s)).toEqual(["a", "talk", "owed"]);
    s = did(s, a, "talk");
    expect(next(s)).toEqual(["a", "own", "owed"]);
    s = did(s, a, "own", ["said", "wrote"]);
    expect(next(s)).toEqual(["on-tap-chuong-1", null]);
  });

  it("offers no part a lesson does not have: the full lesson, left before its end, leaves marks of real people in all levels", () => {
    const [x, r] = [lesson("a", { parts: { ...named, hear: undefined, drill: "Bài tập" } }), review(1)];
    const A2: Course = { ...C, modules: [{ id: "m1", title: "Một", lessons: [x, r] }, C.modules[2]] };
    const s = partsOf(x).reduce((y, p) => did(y, x, p, HEARD[p]), applyLeaveMarks(emptyState(), A2.slug, x.slug, ["hear"]));
    expect(studyStep([A2], s)).toMatchObject({ kind: "lesson", lesson: { slug: r.slug } });
  });

  it("offers three of them in a chapter, no more", () => {
    let s = emptyState();
    for (const l of [a, b, moi]) for (const p of partsOf(l)) s = did(s, l, p);
    const offered: unknown[] = [];
    for (let i = 0; i < 9 && next(s)[2] === "owed"; i++) {
      const [slug, part] = next(s) as [string, LessonPart];
      offered.push([slug, part]);
      s = did(s, get(slug), part);
    }
    expect(offered).toEqual([["a", "talk"], ["a", "hear"], ["a", "own"]]);
    expect(next(s)).toEqual(["on-tap-chuong-1", null]);
  });

  it("leaves a lesson whose rest is skipped, and never comes back to it by itself", () => {
    let s = did(did(emptyState(), a, "words"), a, "talk");
    s = applySkipRest(s, C.slug, a.slug);
    expect(next(s)).toEqual(["b", "words"]);
    s = all(all(s, b), moi);
    expect(next(s)).toEqual(["on-tap-chuong-1", null]);
    expect(partToOpen(s, C, a)).toBe("hear");
  });
});

describe("a lesson added to a course later", () => {
  it("is asked of who has not reached its place, like any other", () => {
    const s = old(a, b);
    expect(next(s)).toEqual(["moi", "words"]);
    expect(courseStanding(C, s)).toMatchObject({ covered: 2, total: 6 });
    // and stays theirs once they are past it
    const later = did(did(all(s, moi), r1), r1);
    expect(courseStanding(C, later)).toMatchObject({ covered: 4, total: 6 });
  });

  it("is not asked of who was past it: not on the way, not in the count, not for the certificate", () => {
    const s = old(a, b, r1);
    expect(next(s)).toEqual(["d", "words"]);
    expect(courseStanding(C, s)).toMatchObject({ covered: 3, total: 5 });
    expect(coursePath(C, s, d).flatMap((c) => c.nodes).filter((n) => n.extra).map((n) => n.lesson.slug)).toEqual(["moi"]);
    // done all the same, it changes no count
    expect(courseStanding(C, all(s, moi))).toMatchObject({ covered: 3, total: 5 });
    expect(coursePath(C, emptyState(), a).flatMap((c) => c.nodes).some((n) => n.extra)).toBe(false);
  });

  it("does not take back a certificate, its date or its count", () => {
    const final = get("kiem-tra-cuoi-khoa");
    let s = [a, b, r1, d, r2, final].reduce((x, l) => full(x, l), emptyState());
    s = parseState(JSON.stringify(savedState(s)));
    expect(certificateStatus(C, s)).toMatchObject({ status: "earned" });
    expect(courseProgress(C, s)).toMatchObject({ done: 6, total: 6 });
    const when = lastCompletedAt(C, s);
    expect(lastCompletedAt(C, full(s, moi))).toBe(when);
    // who starts after it was added does it like the others
    const fresh = [a, b, r1, d, r2, final].reduce((x, l) => full(x, l), emptyState());
    expect(certificateStatus(C, fresh)).toEqual({ status: "incomplete" });
  });

  it("is passed over too by who had passed the course's test without its lessons", () => {
    const s = parseState(JSON.stringify(savedState(full(emptyState(), get("kiem-tra-cuoi-khoa"), 90))));
    expect(courseStanding(C, s).total).toBe(5);
    const failed = parseState(JSON.stringify(savedState(full(emptyState(), get("kiem-tra-cuoi-khoa"), 50))));
    expect(courseStanding(C, failed).total).toBe(6);
  });

  it("is not where a full lesson leads on to, for who is past it", () => {
    const s = full(old(a, b, r1), b);
    expect(stepAfter(C, b, s)).toMatchObject({ kind: "lesson", lesson: { slug: "d" } });
    expect(stepAfter(C, b, full(emptyState(), b))).toMatchObject({ kind: "lesson", lesson: { slug: "moi" } });
  });
});

describe("a course whose test is passed", () => {
  it("asks for no more parts", () => {
    let s = [a, b, moi, r1, d, r2].reduce((x, l) => (l.review ? did(did(x, l), l) : did(did(x, l, "words"), l, "talk")), emptyState());
    expect(next(s)).toEqual(["a", "hear"]);
    s = full(s, get("kiem-tra-cuoi-khoa"), 80);
    expect(courseStanding(C, s)).toMatchObject({ covered: 6, total: 6, next: null });
    expect(next(s)).toEqual(["done"]);
  });
});
