import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { setOf } from "@/content/exam-sets";
import { EXAM_SETS } from "@/content/exam-sets/shelf";
import { SHELF } from "@/content/stories/shelf";
import type { Exercise, Level } from "@/content/types";
import { EMPTY_SHEET, groupsOf, isGiven, isRight, isSheetItem, onButtons } from "./answer-sheet";
import { getCourses, summarizeCourse } from "./content";
import { setFaults } from "./exam-set-check";
import { saidIn, setMinutes, setPage, setSound } from "./exam-set-page";
import { lessonsOf } from "./learn-path";
import { applyStoryLater, applyStoryRead, emptyState, lessonKey, type ProgressState } from "./progress-core";
import { isSet, parseSetDraft, PATH, storyBefore, storyHref, storyLine, storyNow, storyText } from "./stories";
import { turned } from "./turned";

const courses = (await getCourses()).filter((c) => c.status === "open").map(summarizeCourse);
const course = (level: Level) => courses.find((c) => c.goal === "lo-trinh" && c.level === level)!;
const sets = EXAM_SETS.map((s) => setOf(s.slug));

describe("the exam practice the site has", () => {
  it("is of every level from A2, each set after a lesson of its own level", () => {
    expect([...new Set(EXAM_SETS.map((s) => s.level))]).toEqual(["A2", "B1", "B2", "C1"]);
    for (const s of EXAM_SETS) {
      expect(isSet(s), s.slug).toBe(true);
      expect(s.after > 0 && s.after <= lessonsOf(course(s.level)).filter((l) => !l.review && !l.final).length, s.slug).toBe(true);
    }
    expect(SHELF.some(isSet)).toBe(false);
  });

  it("covers what is heard, read, said and known at B1, B2 and C1", () => {
    for (const level of ["B1", "B2", "C1"] as const) expect(new Set(EXAM_SETS.filter((s) => s.level === level).map((s) => s.skill)), level).toEqual(new Set(["listen", "read", "language", "speak", "write"]));
  });

  it("has none of the faults a machine can find", () => {
    for (const s of sets) expect(setFaults(s.slug, s.level, s), s.slug).toEqual([]);
  });

  it("is on the shelf as it is in its file", () => {
    for (const [i, s] of sets.entries()) {
      const { slug, level, vi, lead, minutes } = EXAM_SETS[i];
      expect({ slug, level, vi, lead, minutes }).toEqual({ slug: s.slug, level: s.level, vi: s.vi, lead: s.lead, minutes: setMinutes(s) });
    }
  });

  it("has a recording for all that is to be heard, whose name says what is in it, and none is left over", () => {
    const heard = sets.flatMap((s) => s.parts.flatMap((p, i) => (saidIn(p).length > 0 ? [{ s, p, i, said: saidIn(p) }] : [])));
    const files: string[] = [];
    for (const { s, p, i, said } of heard) {
      const sound = "sound" in p ? p.sound! : undefined!;
      const where = `${s.slug}, part ${i + 1}`;
      const file = setSound(s.slug, i, sound.hash);
      const mp3 = readFileSync(`public${file}`);
      files.push(file.split("/").at(-1)!);
      expect(mp3.length, where).toBe(sound.bytes);
      expect(createHash("sha256").update(mp3).digest("hex").startsWith(sound.hash), where).toBe(true);
      expect(sound.at, where).toHaveLength(said.length);
      said.forEach((line, k) => {
        const seconds = (sound.at[k + 1] ?? sound.seconds) - sound.at[k];
        const n = line.split(/\s+/).length;
        if (n > 12) expect(seconds / n > 0.25 && seconds / n < 0.75, `${where}, line ${k + 1}: ${n} words in ${seconds.toFixed(1)} s`).toBe(true);
      });
    }
    expect(readdirSync("public/du-lieu/luyen-thi").sort()).toEqual(files.sort());
  });

  it("sends a page whose texts are the set's, with drawings that are there and no id twice", () => {
    const ids = sets.flatMap((s) => {
      const page = setPage(s);
      return page.parts.flatMap((p, i) => {
        const was = s.parts[i];
        if (p.kind === "read" && was.kind === "read") expect(p.texts.map((t) => t.paras.map((x) => x.map((y) => y.t).join("")))).toEqual(was.texts.map((t) => t.paras));
        if (p.kind === "talk" || p.kind === "write") for (const x of p.pictures) expect(x.src, s.slug).toMatch(/^\/du-lieu\/tranh\//);
        // on an answer sheet there are only questions it can show
        if (p.kind === "listen" || p.kind === "read") expect(p.items.every(isSheetItem), s.slug).toBe(true);
        return "items" in p ? p.items.map((x) => x.id) : [];
      });
    });
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("the way between the lessons", () => {
  const behind = (level: Level, lessons: number): ProgressState => {
    const c = course(level);
    let left = lessons;
    const done = lessonsOf(c).filter((l) => !l.final && (l.review ? left > 0 : left-- > 0));
    return { ...emptyState(), enrolled: [c.slug], placement: { level, startLevel: level, score: 50, takenAt: "2026-12-01T08:00:00.000Z" }, practiced: Object.fromEntries(done.map((l) => [lessonKey(c.slug, l.slug), { n: 5, best: 90, at: "2026-12-20T08:00:00.000Z", covered: true }])) };
  };
  it("holds every story and every set once, in the order of the lessons", () => {
    expect(PATH.map((s) => s.slug).sort()).toEqual([...SHELF, ...EXAM_SETS].map((s) => s.slug).sort());
    for (const level of ["A2", "B1", "B2", "C1"] as const) {
      const after = PATH.filter((s) => s.level === level).map((s) => s.after);
      expect(after, level).toEqual([...after].sort((a, b) => a - b));
    }
  });
  it("brings all of them in turn, one a day, done or put aside", () => {
    let s = behind("B2", 99);
    const came: string[] = [];
    for (let d = 1; d <= 28; d++) {
      const day = `2027-01-${String(d).padStart(2, "0")}`;
      const now = storyNow(course("B2"), s, day);
      if (!now) break;
      came.push(now.slug);
      s = (d % 2 ? applyStoryRead : applyStoryLater)(s, now.slug, new Date(`${day}T12:00:00`));
      expect(storyNow(course("B2"), s, day)).toBeNull();
    }
    expect(came).toEqual(PATH.filter((x) => x.level === "B2").map((x) => x.slug));
    expect(storyBefore({ kind: "done", course: course("B2") } as Parameters<typeof storyBefore>[0], s, "2027-03-01", 0)).toBeNull();
  });
  it("takes no notice of a day that has not come yet: a clock that was once set ahead", () => {
    const s = behind("B2", 99);
    const slug = PATH.find((x) => x.level === "B2")!.slug;
    const ahead = applyStoryRead(s, slug, new Date("2027-06-01T12:00:00"));
    expect(storyNow(course("B2"), ahead, "2027-01-05")?.slug).toBe(PATH.filter((x) => x.level === "B2")[1].slug);
    expect(storyNow(course("B2"), ahead, "2027-06-01")).toBeNull();
  });
  it("says of a set what it is, and leads to it", () => {
    const set = EXAM_SETS[0];
    expect(storyHref(set.slug)).toBe(`/luyen-thi/${set.slug}`);
    expect(storyHref(SHELF[0].slug)).toBe(`/truyen/${SHELF[0].slug}`);
    expect(storyText(set)).toMatchObject({ title: set.vi, action: "Làm bài" });
    expect(storyLine(set)).toBe(`Luyện dạng bài thi: ${set.vi}`);
  });
  it("keeps the place in a set, and nothing that is not one", () => {
    expect(parseSetDraft('{"at":2,"parts":{"1":{"n":1}}}')).toEqual({ at: 2, parts: { 1: { n: 1 } } });
    expect(parseSetDraft('{"at":0}')).toEqual({ at: 0, parts: {} });
    for (const bad of [null, "", "[", "3", '{"at":-1}', '{"step":"read","para":3}']) expect(parseSetDraft(bad), String(bad)).toBeNull();
  });
});

describe("a sheet of questions marked together", () => {
  const list = ["Speaker one is tired of it.", "It was cheaper than expected."];
  const items: Exercise[] = [
    { kind: "multiple-choice", id: "a", prompt: "Speaker 1", options: list, answer: 1, inOrder: true },
    { kind: "multiple-choice", id: "b", prompt: "Speaker 2", options: list, answer: 0, inOrder: true },
    { kind: "fill-blank", id: "c", prompt: "Opens at ___", answers: ["half past nine", "9.30", "9:30"] },
    { kind: "multiple-choice", id: "d", prompt: "Why?", options: ["x", "y"], answer: 0 },
  ];
  const sheet = items.filter(isSheetItem);
  it("puts those that share their options together", () => {
    expect(groupsOf(sheet).map((g) => [g.list, g.items.map((x) => x.id)])).toEqual([[list, ["a", "b"]], [null, ["c", "d"]]]);
    expect(onButtons(["True", "False", "Not in the text"])).toBe(true);
    expect(onButtons(list)).toBe(false);
  });
  it("marks what was given, and a blank as wrong", () => {
    const given = { a: 1, b: 1, c: " 9.30 " };
    expect(sheet.map((x) => isRight(x, given))).toEqual([true, false, true, false]);
    expect(sheet.map((x) => isGiven(x, given))).toEqual([true, true, true, false]);
    expect(isGiven(sheet[2], { c: "  " })).toBe(false);
    expect(EMPTY_SHEET).toEqual({ given: {}, checked: false });
  });
  it("does not turn round the options of a list that questions share", () => {
    const x = items[0];
    for (let i = 0; i < 20; i++) expect(turned(x, Math.random)).toBe(x);
  });
});
