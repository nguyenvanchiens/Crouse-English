import { rewardById } from "@/content/rewards";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { askedLessons } from "./course-utils";
import { courseStanding, lessonsOf, type StudyStep } from "./learn-path";
import { PART_NAMES } from "./part-text";
import { partsOf, partToOpen } from "./parts";
import { canBuy } from "./points";
import { dayNumber, daysStudied, displayStreak, lastDays, lessonKey, studyDays, type ProgressState } from "./progress-core";
import { loadSession, sessionKey } from "./session-store";
import { chapterNumber, levelName } from "./step-text";

/*
 * What the learner's home page says around the next step (its own words are in step-text and part-text): who it greets,
 * the days of study, where the lesson is, a session left unfinished, a part put aside.
 */

/** Given names that alone would only say "you" to the learner. */
const ALSO_YOU = new Set(["anh", "em"]);
/** What the learner is called: the name they gave, or the given name at the end of a full one. */
export function calledBy(name: string | null): string {
  const words = name?.split(/\s+/).filter(Boolean) ?? [];
  if (words.length === 0) return "bạn";
  return words.slice(words.length < 3 ? 0 : ALSO_YOU.has(words[words.length - 1].toLowerCase()) ? -2 : -1).join(" ");
}

/** How many days ago somebody last studied; null for who never has. */
const daysSince = ({ streak }: ProgressState, today: string): number | null => (streak.lastDay === null ? null : dayNumber(today) - dayNumber(streak.lastDay));

/** After so many days without study somebody is not only behind: they are coming back (lib/done-text says so too). */
export const AWAY = 4;
export const wasAway = (state: ProgressState, today: string): boolean => (daysSince(state, today) ?? 0) >= AWAY;

/** Which of these days have study on them; the last one is known even where the days have no keys of their own (see studyDays). */
export function studiedOf(state: ProgressState, days: string[]): string[] {
  const studied = new Set([...studyDays(state), state.streak.lastDay]);
  return days.filter((d) => studied.has(d));
}

const chainOf = (state: ProgressState, today: string): number => displayStreak(state.streak, today, state.rewards.freezes);

/**
 * What the home page offers besides the day's card, one thing at a time: a streak freeze on the day it can still save
 * the chain; where the browser may clear what was learned (`forgets`), how to keep it; the daily reminder from the
 * second day of study on where it can be asked for (`askReminder`); else the site's own place on the phone.
 */
export function homeOffer(state: ProgressState, today: string, { askReminder, forgets }: { askReminder: boolean; forgets: boolean }): "freeze" | "reminder" | "install" {
  if (chainToSave(state, today) !== null) return "freeze";
  if (forgets) return "install";
  const before = daysStudied(state) - (state.streak.lastDay === today ? 1 : 0);
  return askReminder && before > 0 ? "reminder" : "install";
}

/** The sentences of a line, to break it between them where it takes two. */
export const sentencesOf = (text: string): string[] => text.match(/\S.*?[.!](?=\s|$)/g) ?? [text];

/** What keeps a chain over one missed day, as the rewards shop sells it. */
export const FREEZE = rewardById("freeze")!;
/** The shortest chain worth its price. */
const WORTH_SAVING = 3;

/**
 * The chain that a freeze bought today would still save: on the day after a single day missed, for who has none in hand
 * and the points for one. Null on every other day: a freeze would change nothing then.
 */
export function chainToSave(state: ProgressState, today: string): number | null {
  const { points, rewards, streak } = state;
  const affordable = rewards.freezes === 0 && canBuy(points, rewards, FREEZE) === "ok";
  return affordable && streak.current >= WORTH_SAVING && daysSince(state, today) === 2 ? streak.current : null;
}

/** What the learner's days of study come to, `kept` once today is one of them: what they have, never what they lost. */
export function streakNote(state: ProgressState, today: string): { kept: boolean; text: string } {
  if (state.streak.lastDay !== today) return { kept: false, text: beforeStudy(state, today) };
  const [chain, days] = [chainOf(state, today), daysStudied(state)];
  if (chain > 1) return { kept: true, text: `Đã giữ chuỗi ${chain} ngày. Mai học tiếp nhé!` };
  return { kept: true, text: days > 1 ? `Xong ngày học thứ ${days}. Hẹn gặp lại!` : "Xong ngày học đầu tiên. Mai gặp lại nhé!" };
}

function beforeStudy(state: ProgressState, today: string): string {
  const [chain, days] = [chainOf(state, today), daysStudied(state)];
  if (chain > 1) return `Học hôm nay để giữ chuỗi ${chain} ngày.`;
  if (days === 0) return "Học hôm nay để bắt đầu chuỗi ngày học.";
  const stopped = chainToSave(state, today);
  if (stopped !== null) return `Hôm qua bạn nghỉ. Chuỗi ${stopped} ngày vẫn giữ được.`;
  const words = Object.keys(state.srs).length;
  const week = studiedOf(state, lastDays(today, 7)).length;
  // none in the week though not away: the phone's clock was ahead that day
  if (wasAway(state, today) || week === 0) return `Mừng bạn trở lại! ${days} ngày học${words > 0 ? ` và ${words} từ` : ""} vẫn còn đây.`;
  if (days > 1) return `7 ngày qua bạn đã học ${week} ngày. Thêm hôm nay nhé!`;
  if (words === 0) return "Mừng bạn trở lại! Hôm nay học tiếp nhé.";
  return `Mừng bạn trở lại! ${daysSince(state, today) === 1 ? "Hôm qua" : "Hôm trước"} bạn đã học ${words} từ.`;
}

/**
 * What stands for a learner in the site's header: their days in a row, `kept` once today is one of them, or, with no
 * chain left, all the days they have studied.
 */
export function headerDays(state: ProgressState, today: string): { look: "kept" | "chain" | "days"; count: number; label: string; title: string } {
  const [chain, days] = [chainOf(state, today), daysStudied(state)];
  const kept = state.streak.lastDay === today;
  if (chain === 0 && days > 0) {
    return { look: "days", count: days, label: `Đã học ${days} ngày, hôm nay chưa học. Về trang học của tôi`, title: `Bạn đã học ${days} ngày. Hôm nay chưa học: học vài phút là thêm một ngày` };
  }
  return {
    look: kept ? "kept" : "chain",
    count: chain,
    label: `Chuỗi ${chain} ngày học, hôm nay ${kept ? "đã" : "chưa"} học. Về trang học của tôi`,
    title: kept ? "Hôm nay đã học" : "Hôm nay chưa học: học vài phút để giữ chuỗi",
  };
}

/**
 * What has been learned over all courses, under the day's card: "58 từ · 5 bài đã qua · 5 bài đọc", counted as the end
 * of a session (grewLine) and the learner's own page count. Null before the first word.
 */
export function learnedLine(courses: Course[], state: ProgressState): string | null {
  const words = Object.keys(state.srs).length;
  if (words === 0) return null;
  const behind = courses.reduce((n, c) => n + courseStanding(c, state).covered, 0);
  const read = courses.flatMap((c) => lessonsOf(c).filter((l) => l.parts && state.parts[lessonKey(c.slug, l.slug)]?.includes("read"))).length;
  return [`${words} từ`, behind > 0 && `${behind} bài đã qua`, read > 0 && `${read} bài đọc`].filter(Boolean).join(" · ");
}

/** "Bài 8/26", counted as the learner's progress is: a lesson added once they were past its place has no number in it. */
export function numberOf(state: ProgressState, course: Course, lesson: Lesson): string {
  const lessons = askedLessons(course, state.before).filter((l) => !l.final);
  const at = lessons.findIndex((l) => l.slug === lesson.slug);
  return at < 0 ? "Bài mới thêm" : `Bài ${at + 1}/${lessons.length}`;
}

/** Where a lesson is: "A1 · Chương 2 · Bài 8/26", or without the level where it is `named` already. */
export const placeOf = (state: ProgressState, course: Course, lesson: Lesson, withLevel = true): string =>
  `${withLevel ? `${levelName(course)} · ` : ""}Chương ${chapterNumber(course, lesson)} · ${numberOf(state, course, lesson)}`;

/** The session a step's button opens, by the name it is kept under (see session-store); null for a test, which is none. */
export function sessionOf(step: StudyStep, state: ProgressState): string | null {
  const { course } = step;
  switch (step.kind) {
    case "lesson":
      return sessionKey({ course: course.slug, lesson: step.lesson.slug }, step.part ?? partToOpen(state, course, step.lesson));
    case "chapter":
      return sessionKey({ course: course.slug, lesson: step.lesson.slug }, null);
    case "test":
      return null;
    case "done":
      return sessionKey(null, null);
  }
}

/** On the button of a session left unfinished that day; null when it starts from its beginning. */
export function resumeText(session: string | null, today: string): string | null {
  const left = session && loadSession(session, today);
  return left ? `Làm tiếp · còn ${left.queue.length - left.index} câu` : null;
}

/** Said once a part is put aside: it is offered once more before its chapter is gone over, but not after that (`again`). */
export const keptText = (part: LessonPart, again: boolean): string =>
  again ? `Phần ${PART_NAMES[part]} vẫn có trong lộ trình, lúc nào học cũng được.` : `Đã để dành phần ${PART_NAMES[part]}, sẽ nhắc bạn trước khi ôn chương.`;

/** Told once to who had lessons of a course behind them before these had parts; null when there is nothing to tell. */
export function partsNews(state: ProgressState, course: Course): string | null {
  const known = lessonsOf(course).find((l) => l.parts && state.before.includes(lessonKey(course.slug, l.slug)));
  if (!known) return null;
  const parts = partsOf(known);
  return `Mỗi bài ${course.goal === "phat-am" ? "phát âm" : course.level} nay học theo ${parts.length} phần ngắn: ${parts.map((p) => PART_NAMES[p].toLowerCase()).join(", ")}. Bài bạn đã qua vẫn là đã qua.`;
}
