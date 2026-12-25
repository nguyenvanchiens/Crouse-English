import type { Course, Lesson, LessonPart } from "@/content/types";
import { askedLessons } from "@/lib/course-utils";
import { lessonsOf, type StudyStep } from "@/lib/learn-path";
import { MARKS_OF, partsOf } from "@/lib/part-marks";
import { COVER_AFTER, COVER_ANYWAY, lessonKey, type ProgressState } from "@/lib/progress-core";

/*
 * Where the site leads a learner, held against what they did. What they did is written down here as it happens, apart
 * from the marks the site keeps, so that a rule gone wrong shows: a part offered twice, a lesson passed over, a test
 * that comes too early, a place nobody gets away from.
 */

/** Parts offered once more before a chapter is gone over, at most: the design's number, which lib/parts keeps to itself. */
const OWED_A_CHAPTER = 3;

/** What became of a lesson. */
interface Fate {
  /** sessions of it, whole or in parts */
  sessions: number;
  /** the parts played, and what they left: heard to the end, said, written */
  played: Set<LessonPart>;
  marks: Set<string>;
  /** the parts put aside; those offered once more, whether done again or put aside again */
  later: Set<LessonPart>;
  again: Set<LessonPart>;
  /** done in full, its rest left, or behind the learner before lessons had parts: nothing leads back into it */
  closed: boolean;
}

/** Writes down a promise broken: which one, and how it was seen. */
export type Fail = (what: string, how: string) => void;

/** `start`: the progress the learner came with. */
export function watchOf(start: ProgressState, fail: Fail) {
  const fates = new Map<string, Fate>();
  const fateOf = (course: Course, lesson: Lesson): Fate => {
    const key = lessonKey(course.slug, lesson.slug);
    const known = fates.get(key);
    if (known) return known;
    const sessions = start.practiced[key]?.n ?? 0;
    // practised before it had parts, its words were asked
    const fate: Fate = { sessions, played: new Set(sessions > 0 ? ["words"] : []), marks: new Set(), later: new Set(), again: new Set(), closed: start.before.includes(key) };
    fates.set(key, fate);
    return fate;
  };
  /** What is asked of this learner: of a newcomer, all of it. */
  const asked = (course: Course) => (start.before.length === 0 ? lessonsOf(course) : askedLessons(course, start.before)).filter((l) => !l.final);
  /** What was never done of a lesson that the site takes for gone through; null when nothing was. */
  const missing = (course: Course, lesson: Lesson): string | null => {
    const f = fateOf(course, lesson);
    if (f.closed) return null;
    if (!lesson.parts) return f.sessions >= COVER_AFTER ? null : `${f.sessions} sessions`;
    return partsOf(lesson).filter((p) => !f.played.has(p) && !f.later.has(p)).join(", ") || null;
  };
  /** The parts to offer once more: put aside, or done without being heard, said or written. */
  const owes = (course: Course, lesson: Lesson): LessonPart[] => {
    const f = fateOf(course, lesson);
    if (f.closed) return [];
    return partsOf(lesson).filter((p) => !f.again.has(p) && (f.played.has(p) ? MARKS_OF[p].some((m) => !f.marks.has(m)) : f.later.has(p)));
  };

  const said = new Set<string>();
  /** A lesson passed over stays so: said once. */
  const failOnce = (what: string, how: string) => {
    if (!said.has(what + how)) fail(what, how);
    said.add(what + how);
  };
  /** How often the button led to a place, this time included. */
  const times = new Map<string, number>();
  const count = (place: string): number => {
    times.set(place, (times.get(place) ?? 0) + 1);
    return times.get(place)!;
  };

  return {
    asked,
    /** The button led here, and the learner does as it says, or puts it aside. */
    led(step: Extract<StudyStep, { kind: "lesson" | "chapter" }>) {
      const { course, lesson } = step;
      const f = fateOf(course, lesson);
      const [part, owed] = step.kind === "lesson" ? [step.part, step.owed] : [];
      const where = `${lesson.title}${part ? `: ${part}` : ""}`;
      // a weak chapter is gone over once after each test, a part done once and offered once more, a lesson without parts practised a few times
      const why = step.kind === "chapter" ? `after test ${times.get(course.slug) ?? 0}` : owed ? "once more" : "first";
      const most = part || step.kind === "chapter" ? 1 : COVER_ANYWAY;
      if (count(`${course.slug}/${where}/${why}`) > most) fail("led to one place again and again", `${where} (${why})`);
      if (step.kind === "chapter") return;

      if (f.closed) failOnce("led back into a lesson gone through", where);
      if (part && !owed && (f.played.has(part) || f.later.has(part))) fail("a part offered twice", where);
      const its = partsOf(lesson);
      const before = part ? its.slice(0, its.indexOf(part)).filter((p) => !f.played.has(p) && !f.later.has(p)) : [];
      if (before.length > 0) failOnce("led past something never done", `${lesson.title}: ${before.join(", ")}`);
      const all = asked(course);
      for (const l of all.slice(0, all.findIndex((x) => x.slug === lesson.slug))) {
        const left = missing(course, l);
        if (left) failOnce("led past something never done", `${l.title}: ${left}`);
      }

      const chapter = course.modules.find((m) => m.lessons.some((l) => l.slug === lesson.slug))!.lessons.filter((l) => !l.review && !l.final);
      const offered = chapter.reduce((n, l) => n + fateOf(course, l).again.size, 0);
      if (part && owed && !owes(course, lesson).includes(part)) fail("a part offered once more that owes nothing", where);
      if (owed && offered >= OWED_A_CHAPTER) fail(`more than ${OWED_A_CHAPTER} parts offered once more in one chapter`, where);
      if (lesson.review && offered < OWED_A_CHAPTER) for (const l of chapter) for (const p of owes(course, l)) failOnce("a chapter gone over before a part of it was offered once more", `${l.title}: ${p}`);
    },
    /** The button led to a course's test. */
    test(course: Course) {
      count(course.slug);
      for (const l of asked(course)) {
        const left = missing(course, l);
        if (left) failOnce("a test that came before everything in its course was done", `${l.title}: ${left}`);
      }
    },
    /** A session was played to its end; `owed`: of a part offered once more. */
    did(course: Course, lesson: Lesson, part: LessonPart | null, marks: readonly string[], owed = false) {
      const f = fateOf(course, lesson);
      f.sessions++;
      if (part) f.played.add(part);
      if (part && owed) f.again.add(part);
      for (const m of marks) f.marks.add(m);
    },
    putAside(course: Course, lesson: Lesson, part: LessonPart, owed = false) {
      fateOf(course, lesson)[owed ? "again" : "later"].add(part);
    },
    /** Done in full, or its rest left. */
    close(course: Course, lesson: Lesson) {
      fateOf(course, lesson).closed = true;
    },
    /** The parts of a lesson never played, in their order. */
    unplayed: (course: Course, lesson: Lesson): LessonPart[] => partsOf(lesson).filter((p) => !fateOf(course, lesson).played.has(p)),
  };
}
