import { EXAM_SETS } from "@/content/exam-sets/shelf";
import { SHELF } from "@/content/stories/shelf";
import type { Course, Level } from "@/content/types";
import { addedAfter } from "./course-utils";
import { REVIEW_AT } from "./due";
import { isCovered, lessonsOf, type StudyStep } from "./learn-path";
import { addDays, lessonKey, STORY_PLACE, type ProgressState } from "./progress-core";

/*
 * What comes between the lessons: the stories, eight a level, and the sets of exam practice (tasks no lesson asks), each
 * offered once so many lessons of its level are behind the learner, one a day at most. What was done with one is kept as
 * marks among those of the lessons (lib/part-marks), under "truyen/…":
 *   "read"            read, or done, to its end "asked"  a story's questions answered
 *   "point"           its point practised       "told"   told again in their own words
 *   "later"           put aside                 "day:…"  the day it was read to its end, or put aside
 */

interface OnShelf {
  slug: string;
  level: Level;
  /** offered once so many lessons of its level are behind the learner */
  after: number;
  vi: string;
  lead: string;
}
/** A story as the lists and the day's card show it. */
export interface StoryCard extends OnShelf {
  title: string;
  by?: string;
  voice: "voa" | "original" | "own";
  words: number;
  seconds: number;
}

/** A set of exam practice, the same. */
export interface SetCard extends OnShelf {
  skill: "listen" | "read" | "language" | "speak" | "write";
  minutes: number;
}
export type ShelfCard = StoryCard | SetCard;
/** Every set's name begins so, and no story's. */
export const isSet = (s: Pick<OnShelf, "slug">): boolean => s.slug.startsWith("thi-");

const LEVELS: readonly Level[] = ["A1", "A2", "B1", "B2", "C1"];
/** All that comes between the lessons, in the order it comes: after the same lesson, the story first. */
export const PATH: readonly ShelfCard[] = LEVELS.flatMap((l) => [...SHELF, ...EXAM_SETS].filter((s) => s.level === l).sort((a, b) => a.after - b.after));

export type StoryMark = "read" | "asked" | "point" | "told" | "later";

export const STORIES_HREF = "/truyen";
export const SETS_HREF = "/luyen-thi";
export const storyHref = (slug: string): string => `${isSet({ slug }) ? SETS_HREF : STORIES_HREF}/${slug}`;

export const storyMarks = (state: ProgressState, slug: string): readonly string[] => state.parts[lessonKey(STORY_PLACE, slug)] ?? [];
export const isRead = (state: ProgressState, slug: string): boolean => storyMarks(state, slug).includes("read");

export const minutesOf = (s: Pick<StoryCard, "seconds">): number => Math.max(1, Math.round(s.seconds / 60));
const number = (n: number): string => n.toLocaleString("vi-VN");
/** "1.093 từ, nghe 7 phút" */
export const sizeText = (s: StoryCard): string => `${number(s.words)} từ, nghe ${minutesOf(s)} phút`;

/** While many old words wait, a story comes only so many days after the one before: it asks none of them, as a lesson does. */
export const BUSY_REST = 7;

/** The story to read now, or the exam practice to do, in the course being studied; null when none is due, or one was read or put aside today (`busy`: in the last days). */
export function storyNow(course: Course, state: ProgressState, today: string, busy = false, shelf: readonly ShelfCard[] = PATH): ShelfCard | null {
  if (course.goal !== "lo-trinh") return null;
  const own = shelf.filter((s) => s.level === course.level);
  const from = `day:${addDays(today, busy ? 1 - BUSY_REST : 0)}`;
  if (shelf.some((s) => storyMarks(state, s.slug).some((m) => m.startsWith("day:") && m >= from && m <= `day:${today}`))) return null;
  const covered = lessonsOf(course).filter((l) => !l.review && !l.final && !addedAfter(course, l, state.before) && isCovered(state, course, l)).length;
  return own.find((s) => s.after <= covered && !storyMarks(state, s.slug).some((m) => m === "read" || m === "later")) ?? null;
}

/** The story that comes before a step of the path, with so much waiting to be asked (see waitingFor): none while two reviews would not get through it. A level's test waits for no story. */
export const storyBefore = (study: StudyStep, state: ProgressState, today: string, waiting: number): ShelfCard | null =>
  study.kind === "test" || waiting >= 2 * REVIEW_AT ? null : storyNow(study.course, state, today, waiting >= REVIEW_AT);

/** The next of its level not read yet, for who has just finished one; else the first one unread of all above it. */
export function storyAfter(state: ProgressState, slug: string, shelf: readonly StoryCard[] = SHELF): StoryCard | null {
  const at = shelf.findIndex((s) => s.slug === slug);
  return shelf.slice(at + 1).find((s) => !isRead(state, s.slug)) ?? null;
}

export interface StoriesRead {
  stories: number;
  words: number;
}
export function storiesRead(state: ProgressState, shelf: readonly StoryCard[] = SHELF): StoriesRead {
  const read = shelf.filter((s) => isRead(state, s.slug));
  return { stories: read.length, words: read.reduce((n, s) => n + s.words, 0) };
}
/** "Bạn đã đọc 3 truyện, 4.215 từ tiếng Anh."; empty before the first. */
export const readText = ({ stories, words }: StoriesRead): string => (stories === 0 ? "" : `Bạn đã đọc ${stories} truyện, ${number(words)} từ tiếng Anh.`);

/** What the day's card says of a story, or of a set. */
export const storyText = (s: ShelfCard) =>
  "minutes" in s
    ? { kicker: `Luyện dạng bài thi cấp ${s.level}`, title: s.vi, note: `${s.lead} Khoảng ${s.minutes} phút, làm dở thì lần sau làm tiếp.`, action: "Làm bài", aside: "Đã để bài này sang một bên. Lúc nào muốn làm, bạn mở mục Thi." }
    : { kicker: `Đọc và nghe truyện cấp ${s.level}`, title: s.vi, note: `${s.lead} Khoảng ${minutesOf(s) + 5} phút, đọc dở thì lần sau đọc tiếp.`, action: "Đọc truyện", aside: "Đã để truyện này sang một bên. Lúc nào muốn đọc, bạn mở mục Truyện." };
/** One line of what comes: "Đọc truyện: Vận may". */
export const storyLine = (s: ShelfCard): string => `${"minutes" in s ? "Luyện dạng bài thi" : "Đọc truyện"}: ${s.vi}`;

// ---- where the learner is in one, on this device ----

export const STEPS = ["read", "ask", "point", "tell"] as const;
export type StoryStep = (typeof STEPS)[number];

export interface StoryDraft {
  step: StoryStep;
  /** the paragraph heard last */
  para: number;
  /** places in the questions and the exercises, and the text written: as the lesson's own screens keep them */
  asks?: unknown;
  drill?: unknown;
  text?: unknown;
}

const draftKey = (slug: string) => `ce:story:v1:${slug}`;
const kept = (slug: string): string | null => {
  try {
    return window.localStorage.getItem(draftKey(slug));
  } catch {
    return null;
  }
};
const keep = (slug: string, draft: unknown): void => {
  try {
    window.localStorage.setItem(draftKey(slug), JSON.stringify(draft));
  } catch {
    // no room, or not allowed: the place is not kept
  }
};

export function parseStoryDraft(raw: string | null): StoryDraft | null {
  try {
    const d = JSON.parse(raw ?? "null") as Partial<StoryDraft> | null;
    if (typeof d !== "object" || d === null || !STEPS.includes(d.step as StoryStep)) return null;
    return { ...d, step: d.step as StoryStep, para: Number.isInteger(d.para) && (d.para as number) >= 0 ? (d.para as number) : 0 };
  } catch {
    return null;
  }
}
export const readStoryDraft = (slug: string): StoryDraft | null => parseStoryDraft(kept(slug));
export const keepStoryDraft = (slug: string, draft: StoryDraft): void => keep(slug, draft);

/** The same for a set: the screen it was left at (0 tells how the task goes, then its parts), and the place in each part. */
export interface SetDraft {
  at: number;
  parts: Record<number, unknown>;
}
export function parseSetDraft(raw: string | null): SetDraft | null {
  try {
    const d = JSON.parse(raw ?? "null") as Partial<SetDraft> | null;
    if (typeof d !== "object" || d === null || !Number.isInteger(d.at) || (d.at as number) < 0) return null;
    return { at: d.at as number, parts: typeof d.parts === "object" && d.parts !== null ? d.parts : {} };
  } catch {
    return null;
  }
}
export const readSetDraft = (slug: string): SetDraft | null => parseSetDraft(kept(slug));
export const keepSetDraft = (slug: string, draft: SetDraft): void => keep(slug, draft);

/** What its button says once it was begun. */
export const resumeStory = (s: ShelfCard): string | null => (kept(s.slug) === null ? null : "minutes" in s ? "Làm tiếp" : "Đọc tiếp");
