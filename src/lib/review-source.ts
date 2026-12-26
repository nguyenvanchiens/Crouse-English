import { createHash } from "node:crypto";
import { lessonWithMeanings } from "@/content/meanings";
import { LESSON_PARTS } from "@/content/parts";
import type { Course, Exercise, Lesson, VocabWord, WordTopic } from "@/content/types";
import { WORD_PICS } from "@/content/word-pics";
import { inOrder } from "@/content/wordbanks/order";
import { flattenLessons, hasPics } from "./course-utils";
import { coursePieces } from "./lesson-pieces";
import type { Piece } from "./listen-again";
import { packWord } from "./pack-parts";
import type { Cut, PackWord } from "./practice";
import { saidCut } from "./recordings";
import type { CourseWords } from "./word-book";

/*
 * What a review needs of a course, written to small files at build time (see app/du-lieu/on-tap): its words, a
 * few kilobytes, its exercises, read only by a learner with mistakes to go over, and the pieces to hear at the end of a
 * review; and each topic of its word bank with the examples, read when its words are learned (see bunch-data.ts). It reads the sentence meanings, which stay on the server.
 */

/** A lesson's exercises, and its title: a mistake is asked again with the lesson it comes from. */
export interface LessonExercises {
  title: string;
  items: Exercise[];
  /** the recordings of what is heard, by exercise id */
  sounds?: Record<string, Cut>;
  /** said in a British voice (the pronunciation course) */
  gb?: boolean;
}
export type CourseExercises = Record<string, LessonExercises>;

/** `fileOf`: where a topic's words are with their examples. */
export function courseWords(course: Course, fileOf: (t: WordTopic) => string = () => ""): CourseWords {
  const pics = hasPics(course);
  const british = course.goal === "phat-am";
  const word = (w: VocabWord): PackWord => {
    const pic = pics ? WORD_PICS[w.word.toLowerCase()] : undefined;
    return { w: w.word, ipa: w.ipa, vi: w.meaning, ...(pic ? { pic } : {}), ...(british ? { gb: true } : {}) };
  };
  return {
    ...(course.wordBank ? { bank: inOrder(course).map((t) => ({ id: t.id, title: t.title, file: fileOf(t) })) } : {}),
    lessons: Object.fromEntries(
      flattenLessons(course).flatMap(({ lesson }) => {
        const words = lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map(word) : []));
        return words.length > 0 ? [[lesson.slug, words]] : [];
      }),
    ),
    topics: Object.fromEntries((course.wordBank ?? []).map((t) => [t.id, t.words.map(word)])),
    extras: Object.fromEntries(flattenLessons(course).flatMap(({ lesson }) => (lesson.extras ? [[lesson.slug, lesson.extras]] : []))),
  };
}

/** The words of each lesson with their examples. */
const lessonCards = (course: Course): Record<string, PackWord[]> =>
  Object.fromEntries(flattenLessons(course).flatMap(({ lesson }) => {
    const words = lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => packWord(course, w, true)) : []));
    return words.length > 0 ? [[lesson.slug, words]] : [];
  }));

/** What its short sessions ask besides its exercises and can ask again by itself: what to answer, a message's question. */
export function saidIn(course: Course, lesson: Lesson): Exercise[] {
  const parts = lesson.parts && LESSON_PARTS[course.slug]?.[lesson.slug];
  if (!parts) return [];
  const { talk, hear } = parts;
  return [...talk.replies, ...(hear ? [{ ...hear.message, meaning: { en: hear.message.audioText, vi: hear.messageVi } }] : [])];
}

/** The lessons' own exercises: a chapter review repeats some of them, and a final test keeps its own. */
export function courseExercises(course: Course): CourseExercises {
  return Object.fromEntries(
    flattenLessons(course)
      .filter(({ lesson }) => !lesson.review && !lesson.final)
      .flatMap(({ lesson }) => {
        const items = [...lessonWithMeanings(lesson).steps.flatMap((s) => (s.type === "exercise" ? s.items : [])), ...saidIn(course, lesson)];
        const sounds = items.flatMap((x) => {
          const cut = saidCut(lesson.slug, x.id);
          return cut ? [[x.id, cut] as const] : [];
        });
        return items.length > 0 ? [[lesson.slug, { title: lesson.title, items, ...(sounds.length > 0 ? { sounds: Object.fromEntries(sounds) } : {}), ...(course.goal === "phat-am" ? { gb: true } : {}) }]] : [];
      }),
  );
}

/** Where each course's files are, by course; `cards`: the lessons' words with their examples, for the flash cards; `pieces`: only one with something to hear again (see listen-again.ts). */
export type ReviewIndex = Record<string, { words: string; exercises: string; cards?: string; pieces?: string }>;

/** The folder they are served from (src/app/du-lieu/on-tap), kept by the service worker as it keeps build files. */
const FOLDER = "/du-lieu/on-tap/";

let made: { courses: readonly Course[]; index: ReviewIndex; files: Map<string, string> } | null = null;

/**
 * Every course's files, by address. The address carries a hash of what is in the file: a page always asks for
 * the one it was built with, and a copy saved on the device is never out of date.
 */
export function reviewFiles(courses: readonly Course[]): { index: ReviewIndex; files: Map<string, string> } {
  // every page asks, each with its own list of the same courses
  if (made && made.courses.length === courses.length && made.courses.every((c, i) => c === courses[i])) return made;
  const files = new Map<string, string>();
  const add = (name: string, data: CourseWords | CourseExercises | Piece[] | PackWord[] | Record<string, PackWord[]>): string => {
    const body = JSON.stringify(data);
    const url = `${FOLDER}${name}.${createHash("sha256").update(body).digest("hex").slice(0, 10)}.json`;
    files.set(url, body);
    return url;
  };
  const index = Object.fromEntries(
    courses
      .filter((c) => c.status === "open")
      .map((c) => {
        const pieces = coursePieces(c);
        return [c.slug, { words: add(c.slug, courseWords(c, (t) => add(`${c.slug}-tu-${t.id}`, t.words.map((w) => packWord(c, w, true))))), exercises: add(`${c.slug}-bai-tap`, courseExercises(c)), cards: add(`${c.slug}-the-tu`, lessonCards(c)), ...(pieces.length > 0 ? { pieces: add(`${c.slug}-nghe-lai`, pieces) } : {}) }];
      }),
  );
  made = { courses, index, files };
  return made;
}
