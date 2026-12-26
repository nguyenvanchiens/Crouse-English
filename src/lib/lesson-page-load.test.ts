import { describe, expect, it } from "vitest";
import { lessonMark } from "@/components/course/lesson-mark";
import type { Course, Lesson } from "@/content/types";
import { aroundLesson, getCourses, getLesson, outlineCourse } from "./content";
import { finalChapters, finalQuestions } from "./final-test";
import { numberOf } from "./home-text";
import { certificateStatus, applyCompleteLesson, applyFinishSession, emptyState, type ProgressState } from "./progress-core";
import { courseStanding, hasBegun, lessonsOf, stepAfter, stepHref, studyStep } from "./learn-path";
import { lessonOutcome } from "./lesson-outcome";
import { stepsOpen } from "./lesson-steps";
import { levelGaps } from "./level-gaps";
import { practisedLine } from "./part-text";
import { certificateLine, stepText } from "./step-text";
import { placeIn } from "./syllabus";

const now = new Date("2026-12-26T08:00:00");
const open = (await getCourses()).filter((c) => c.status === "open");
const sent = async (c: Course, l: Lesson) => aroundLesson((await getLesson(c.slug, l.slug))!);

/** Learners of a course: new, a few lessons in (in full, and practised), past its test with little else, with all of it. */
function learners(c: Course): Record<string, ProgressState> {
  const lessons = lessonsOf(c).filter((l) => !l.final);
  const test = lessonsOf(c).find((l) => l.final)!;
  const full = (s: ProgressState, l: Lesson) => applyCompleteLesson(s, c.slug, l.slug, 90, now, l.review ? "review" : "lesson");
  const read = (s: ProgressState, l: Lesson) => applyFinishSession(s, { course: c.slug, lesson: l.slug, part: "read", marks: [], accuracy: 90, correct: 5, bestCombo: 1, words: [], xp: 10 }, now);
  const some = read(lessons.slice(0, 2).reduce(full, emptyState()), lessons[2]);
  const passed = (s: ProgressState) => applyCompleteLesson(s, c.slug, test.slug, 90, now, "final");
  return { new: emptyState(), some, failed: applyCompleteLesson(some, c.slug, test.slug, 40, now, "final"), passed: passed(some), all: passed(lessons.reduce(full, emptyState())) };
}

describe("what of a course goes to the page of one of its lessons", () => {
  it("that lesson, once, and of the others nothing that is inside them", async () => {
    expect(open.length).toBeGreaterThan(5);
    for (const c of open) {
      for (const l of lessonsOf(c)) {
        const at = `${c.slug}/${l.slug}`;
        const { course, module, lesson } = await sent(c, l);
        // one object in its three places: it is written to the page once
        expect(course.modules.some((m) => m === module) && module.lessons.some((x) => x === lesson), at).toBe(true);
        expect(lesson.steps.length, at).toBeGreaterThan(0);
        expect(lessonsOf(course).map((x) => x.slug), at).toEqual(lessonsOf(c).map((x) => x.slug));
        const inside = lessonsOf(course).filter((x) => x !== lesson).flatMap((x) => x.steps);
        // a test passed says how many of the level's words were met: it takes their spelling along
        expect(inside.every((s) => l.final && s.type === "vocab" && s.words.every((w) => Object.keys(w).join() === "word")), at).toBe(true);
      }
    }
  });

  it("weighs little besides the lesson itself", async () => {
    for (const c of open) {
      for (const l of lessonsOf(c)) {
        const { course, lesson } = await sent(c, l);
        const rest = JSON.stringify({ ...course, modules: course.modules.map((m) => ({ ...m, lessons: m.lessons.filter((x) => x !== lesson) })) }).length;
        expect(rest, `${c.slug}/${l.slug}`).toBeLessThan(l.final ? 30_000 : 12_000);
      }
    }
  });

  it("still tells which lessons have a video", async () => {
    const films = (c: Course) => lessonsOf(c).map((l) => l.media?.kind === "youtube");
    for (const c of open) expect(films((await sent(c, lessonsOf(c)[0])).course), c.slug).toEqual(films(c));
  });

  it("says the same of the learner as the whole course does", async () => {
    for (const c of open) {
      const lessons = lessonsOf(c);
      for (const l of [lessons[0], lessons[2], lessons.find((x) => x.review)!, lessons.at(-1)!]) {
        const { course, lesson } = await sent(c, l);
        const said = (of: Course, one: Lesson, s: ProgressState) => {
          const standing = courseStanding(of, s);
          const after = stepAfter(of, one, s);
          return {
            standing: { ...standing, next: standing.next?.slug, test: standing.test?.slug },
            after: after && [stepHref(after), stepText(after)],
            certificate: certificateStatus(of, s),
            open: stepsOpen(s, of, one),
            practised: practisedLine(s, of, one),
            number: numberOf(s, of, one),
            questions: finalQuestions(of),
            marks: lessonsOf(of).map((x) => lessonMark(s, of, x)?.note),
          };
        };
        for (const [who, s] of Object.entries(learners(c))) expect(said(course, lesson, s), `${c.slug}/${l.slug}, ${who}`).toEqual(said(c, l, s));
      }
    }
  });

  it("gives the result of a level's test chapter by chapter, and what the level still lacks", async () => {
    for (const c of open) {
      const test = lessonsOf(c).find((l) => l.final)!;
      const { course, lesson } = await sent(c, test);
      const bank = test.steps.flatMap((s) => (s.type === "exercise" ? s.items : []));
      const chapters = c.modules.length - 1;
      const size = bank.length / chapters;
      // five of every chapter, as a test draws them; those of the first chapter wrong
      const answers = Object.fromEntries(Array.from({ length: chapters }, (_, i) => bank.slice(i * size, i * size + 5).map((x) => [x.id, i > 0])).flat());
      const told = (of: Course) => finalChapters(of, answers).map((x) => [x.module.title, x.module.lessons.map((l) => l.slug), x.review.slug, x.right, x.asked, x.weak]);
      expect(told(course), c.slug).toHaveLength(chapters);
      expect(told(course), c.slug).toEqual(told(c));
      expect(lessonOutcome(course, lesson, answers), c.slug).toEqual(lessonOutcome(c, test, answers));
      const { passed } = learners(c);
      expect(levelGaps(passed, course).length, c.slug).toBeGreaterThan(0);
      expect(levelGaps(passed, course), c.slug).toEqual(levelGaps(passed, c));
    }
  });
});

describe("what of a course goes to its own page", () => {
  it("its outline says the same of the learner as the whole course does", () => {
    for (const c of open) {
      const said = (of: Course, s: ProgressState) => {
        const step = studyStep([of], s);
        const standing = courseStanding(of, s);
        return { place: placeIn(of, s), begun: hasBegun(of, s), step: step && [stepHref(step), stepText(step)], percent: standing.percent, next: standing.next?.slug, certificate: certificateLine(standing) };
      };
      for (const [who, s] of Object.entries(learners(c))) expect(said(outlineCourse(c), s), `${c.slug}, ${who}`).toEqual(said(c, s));
    }
  });
});
