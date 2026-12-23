import { FINAL_PASS } from "@/content/review";
import type { Course, Lesson, Level } from "@/content/types";
import type { ReviewPlan } from "./due";
import { finalQuestions } from "./final-test";
import { courseStanding, currentLevel, hasBegun, isDone, lessonNeeds, levelOpened, nextCourse, practiceCount, studyStep, wordsMet, type CourseStanding, type StudyStep } from "./learn-path";
import { COVER_BEST, lessonKey, type PracticeRecord, type ProgressState } from "./progress-core";

/*
 * What the learner's next step, a review, a lesson's progress and a level test are called: one wording for the home
 * page, the end of a session, "Khóa học của tôi" and the course pages.
 */

/** A course in a few letters: its level, or what the pronunciation course is about. */
export const levelName = (course: Course): string => (course.goal === "phat-am" ? "Phát âm" : course.level);

/** The same inside a sentence. */
const spokenName = (course: Course): string => (course.goal === "phat-am" ? "khóa phát âm" : course.level);

export const testName = (course: Course): string => `Bài kiểm tra cuối khóa ${course.goal === "phat-am" ? "phát âm" : course.level}`;

/** What passing a course's test brings: the level it `opens` to the learner (see levelOpened), or the course behind them. */
export const passLine = (course: Course, opens: Level | null): string => `Đạt ${FINAL_PASS}% là ${opens ? `lên ${opens}` : `qua ${spokenName(course)}`}`;

/** The chapter a lesson is in, counted from 1. */
export const chapterNumber = (course: Course, lesson: Lesson): number => course.modules.findIndex((m) => m.lessons.some((l) => l.slug === lesson.slug)) + 1;

export interface StepText {
  /** a word or two over the title */
  kicker: string;
  title: string;
  note: string | null;
  /** on its button */
  action: string;
}

const PRACTISE = "Luyện nhanh · 3 phút";

export function stepText(step: StudyStep): StepText {
  const { course } = step;
  switch (step.kind) {
    case "lesson":
      return { kicker: step.levelUp ? `Lên cấp ${course.level}!` : "Bài hôm nay", title: step.lesson.title, note: null, action: PRACTISE };
    case "chapter": {
      const n = chapterNumber(course, step.lesson);
      return {
        kicker: "Ôn rồi làm lại bài kiểm tra",
        title: `Chương ${n}: ${course.modules[n - 1].title}`,
        note: `Bài kiểm tra vừa rồi: ${step.score}%, cần ${FINAL_PASS}%. ${step.left > 1 ? `Còn ${step.left} chương cần ôn, rồi làm lại.` : "Ôn xong chương này là làm lại được."}`,
        action: `Ôn chương ${n} · 3 phút`,
      };
    }
    case "test":
      return {
        kicker: step.opens ? `Sẵn sàng lên ${step.opens}` : "Bước cuối của khóa",
        title: testName(course),
        note: `${step.again ? `Điểm cao nhất: ${step.best}%. Đề mới, ` : ""}${finalQuestions(course)} câu, khoảng ${step.lesson.minutes} phút. ${passLine(course, step.opens)}.`,
        action: step.again ? "Làm lại bài kiểm tra" : "Làm bài kiểm tra",
      };
    case "done":
      return {
        kicker: "Hết lộ trình",
        title: course.goal === "phat-am" ? "Bạn đã qua khóa phát âm!" : `Bạn đã qua ${course.level}, cấp cao nhất!`,
        note: "Mỗi ngày một lượt ôn để giữ vốn từ.",
        action: "Ôn từ đã học · 3 phút",
      };
  }
}

/** A step on a button, beside something of course `beside`: one on another level says which. */
export function stepButton(step: StudyStep, beside: Course): string {
  const { course } = step;
  const other = course.slug === beside.slug ? "" : levelName(course);
  switch (step.kind) {
    case "lesson":
      return `${step.levelUp ? "Bắt đầu" : "Học tiếp"}${other && ` ${other}`}: ${step.lesson.title}`;
    case "chapter":
      return `Ôn chương ${chapterNumber(course, step.lesson)}${other && ` của ${other}`} · 3 phút`;
    case "test":
      return `${stepText(step).action}${other && ` ${other}`}`;
    case "done":
      return stepText(step).action;
  }
}

/**
 * What a level test's result screen says first, and the step it leads to, if any besides another try. Passed: what
 * its page said a pass brings, the level it `opens` (see levelOpened, asked before the test was recorded) or the
 * course behind them. Not yet: the first weak chapter of this very test, or, for who took it before learning it or
 * below their level, their own next lesson.
 */
export function afterTest(courses: Course[], course: Course, state: ProgressState, score: number, opens: Level | null): { title: string; step: StudyStep | null } {
  const study = studyStep(courses, state);
  if (score < FINAL_PASS) {
    const own = studyStep([course], state);
    return { title: `Bạn đạt ${score}%, cần ${FINAL_PASS}%`, step: own?.kind === "chapter" ? own : study?.kind === "lesson" ? study : null };
  }
  const title = opens ? `Lên cấp ${opens}!` : `Bạn đã qua ${spokenName(course)}${nextCourse(courses, course) ? "" : ", cấp cao nhất"}!`;
  return { title, step: study?.kind === "done" ? null : study };
}

/** More than this left waiting is not counted out: it only says that it is a lot. */
const COUNTED = 60;
/** So many words, in a line of text; a heap is only "many". */
export const wordCount = (words: number): string => (words > COUNTED ? "nhiều từ" : `${words} từ`);

export function reviewText(r: ReviewPlan): { title: string; note: string | null } {
  const words = r.words + r.taught;
  const wrong = r.mistakes > 0 ? [`${r.mistakes} câu bạn từng làm sai`] : [];
  const added = r.added > 0 ? [`${r.added} từ mới bạn đã thêm`] : [];
  const title =
    words > 0
      ? // a word of a full lesson asked for the first time is not yet about to be forgotten
        `Ôn ${words} từ ${r.taught > 0 ? "đã học" : "sắp quên"}`
      : r.mistakes > 0
        ? `Làm lại ${r.mistakes} câu từng sai`
        : r.added > 0
          ? `Học ${r.added} từ bạn đã thêm`
          : "Ôn từ đã học";
  const beside = words > 0 ? [...wrong, ...added] : r.mistakes > 0 ? added : [];
  const notes = [
    ...(beside.length > 0 ? [`Kèm ${beside.join(" và ")}.`] : []),
    ...(r.left > 0 ? [`Còn ${wordCount(r.left)} nữa để lượt sau.`] : []),
  ];
  return { title, note: notes.length > 0 ? notes.join(" ") : null };
}

/** What a lesson's practice still needs, once it was practised at least once; null when it is behind the learner. */
export function needsText(needs: ReturnType<typeof lessonNeeds>, met: number, total: number): string | null {
  switch (needs) {
    case "words":
      return `Đã gặp ${met}/${total} từ của bài`;
    case "session":
      return "Thêm một lượt nữa là qua bài";
    case "score":
      return `Cần một lượt đúng từ ${COVER_BEST}% là qua bài`;
    case null:
      return null;
  }
}

/** The same on a session's result screen, with what meeting the rest of the words brings. */
export function practiceLine(record: PracticeRecord | undefined, met: number, total: number): string | null {
  const needs = lessonNeeds(record, met, total);
  const text = needsText(needs, met, total);
  if (needs !== "words") return text;
  return `${text}. ${(record?.best ?? 0) >= COVER_BEST ? "Gặp đủ là qua bài." : `Gặp đủ và có một lượt đúng từ ${COVER_BEST}% là qua bài.`}`;
}

/** How far a lesson is. */
export function lessonStatus(state: ProgressState, course: Course, lesson: Lesson): string {
  if (isDone(state, course, lesson)) return "Đã học đủ cả bài";
  const record = state.practiced[lessonKey(course.slug, lesson.slug)];
  if (!record) return "Chưa học";
  const { met, total } = wordsMet(state, course, lesson);
  return needsText(lessonNeeds(record, met, total), met, total) ?? "Đã qua bài";
}

/** How far the practice of today's lesson is, for its card: its words met, if it has any of its own; null before the first session. */
export const lessonProgress = (state: ProgressState, course: Course, lesson: Lesson): { met: number; total: number; text: string } | null =>
  practiceCount(state, course, lesson) === 0 ? null : { ...wordsMet(state, course, lesson), text: lessonStatus(state, course, lesson) };

/** How a course's test stands. */
export const testLine = ({ best, passed }: CourseStanding): string =>
  `Bài kiểm tra cuối khóa: ${best === null ? "chưa làm" : passed ? `đạt ${best}%` : `${best}%, cần ${FINAL_PASS}%`}`;

/** What a level passed still needs for its certificate; null before that, and once it has it. */
export const certificateLine = ({ passed, full, total }: CourseStanding): string | null =>
  passed && full < total ? `Chứng chỉ cần học đầy đủ các bước của mọi bài: còn ${total - full} bài.` : null;

/** Under the strip of levels: what the learner studies and how far, then what its end brings. */
export function whereLine(courses: Course[], state: ProgressState): { now: string; then: string } | null {
  const course = studyStep(courses, state)?.course;
  if (!course) return null;
  const standing = courseStanding(course, state);
  const now = `Đang học ${spokenName(course)}: đã qua ${standing.covered}/${standing.total} bài.`;
  if (course.goal !== "phat-am") return { now, then: `${testLine(standing)}.${standing.passed ? "" : ` ${passLine(course, levelOpened(courses, course, state))}.`}` };
  const level = currentLevel(courses, state);
  return { now, then: level ? `Xong là ${hasBegun(level, state) ? "học tiếp" : "tới"} ${level.level}.` : "" };
}
