import { SHELF } from "@/content/stories/shelf";
import type { Course, Level } from "@/content/types";
import { addedAfter } from "./course-utils";
import { isCovered, lessonsOf } from "./learn-path";
import { lessonKey, STORY_PLACE, type ProgressState } from "./progress-core";

/*
 * The stories on the learner's way: eight a level, each offered once so many lessons of its level are behind them, one a
 * day at most. What was done with one is kept as marks among those of the lessons (lib/part-marks), under "truyen/…":
 *   "read"            read to its end           "asked"  its questions answered
 *   "point"           its point practised       "told"   told again in their own words
 *   "later"           put aside                 "day:…"  the day it was read to its end, or put aside
 */

/** A story as the lists and the day's card show it. */
export interface StoryCard {
  slug: string;
  level: Level;
  /** offered once so many lessons of its level are behind the learner */
  after: number;
  title: string;
  vi: string;
  lead: string;
  by?: string;
  voice: "voa" | "original" | "own";
  words: number;
  seconds: number;
}

export type StoryMark = "read" | "asked" | "point" | "told" | "later";

export const STORIES_HREF = "/truyen";
export const storyHref = (slug: string): string => `${STORIES_HREF}/${slug}`;

export const storyMarks = (state: ProgressState, slug: string): readonly string[] => state.parts[lessonKey(STORY_PLACE, slug)] ?? [];
export const isRead = (state: ProgressState, slug: string): boolean => storyMarks(state, slug).includes("read");

export const minutesOf = (s: Pick<StoryCard, "seconds">): number => Math.max(1, Math.round(s.seconds / 60));
const number = (n: number): string => n.toLocaleString("vi-VN");
/** "1.093 từ, nghe 7 phút" */
export const sizeText = (s: StoryCard): string => `${number(s.words)} từ, nghe ${minutesOf(s)} phút`;

/** The story to read now in the course being studied; null when none is due, or one was read or put aside today. */
export function storyNow(course: Course, state: ProgressState, today: string, shelf: readonly StoryCard[] = SHELF): StoryCard | null {
  if (course.goal !== "lo-trinh") return null;
  const own = shelf.filter((s) => s.level === course.level);
  if (shelf.some((s) => storyMarks(state, s.slug).includes(`day:${today}`))) return null;
  const covered = lessonsOf(course).filter((l) => !l.review && !l.final && !addedAfter(course, l, state.before) && isCovered(state, course, l)).length;
  return own.find((s) => s.after <= covered && !storyMarks(state, s.slug).some((m) => m === "read" || m === "later")) ?? null;
}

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

/** What the day's card says of a story. */
export const storyText = (s: StoryCard) => ({
  kicker: `Đọc và nghe truyện cấp ${s.level}`,
  title: s.vi,
  note: `${s.lead} Khoảng ${minutesOf(s) + 5} phút, đọc dở thì lần sau đọc tiếp.`,
  action: "Đọc truyện",
});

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

export function parseStoryDraft(raw: string | null): StoryDraft | null {
  try {
    const d = JSON.parse(raw ?? "null") as Partial<StoryDraft> | null;
    if (typeof d !== "object" || d === null || !STEPS.includes(d.step as StoryStep)) return null;
    return { ...d, step: d.step as StoryStep, para: Number.isInteger(d.para) && (d.para as number) >= 0 ? (d.para as number) : 0 };
  } catch {
    return null;
  }
}
export function readStoryDraft(slug: string): StoryDraft | null {
  try {
    return parseStoryDraft(window.localStorage.getItem(draftKey(slug)));
  } catch {
    return null;
  }
}
export function keepStoryDraft(slug: string, draft: StoryDraft): void {
  try {
    window.localStorage.setItem(draftKey(slug), JSON.stringify(draft));
  } catch {
    // no room, or not allowed: the place is not kept
  }
}
