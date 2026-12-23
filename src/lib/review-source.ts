import { createHash } from "node:crypto";
import { lessonWithMeanings } from "@/content/meanings";
import type { Course, Exercise, VocabWord } from "@/content/types";
import { WORD_PICS } from "@/content/word-pics";
import { flattenLessons } from "./course-utils";
import type { PackWord } from "./practice";
import type { CourseWords } from "./word-book";

/*
 * What a review needs of a course, written to small files at build time (see app/du-lieu/on-tap): its words, a
 * few kilobytes, and its exercises, read only by a learner with mistakes to go over. It reads the sentence
 * meanings, which stay on the server.
 */

/** A lesson's exercises, and its title: a mistake is asked again with the lesson it comes from. */
export interface LessonExercises {
  title: string;
  items: Exercise[];
  /** said in a British voice (the pronunciation course) */
  gb?: boolean;
}
export type CourseExercises = Record<string, LessonExercises>;

/** The A1 course alone has pictures (see content/word-pics). */
export const hasPics = (course: Course): boolean => course.goal === "lo-trinh" && course.level === "A1";

export function courseWords(course: Course): CourseWords {
  const pics = hasPics(course);
  const british = course.goal === "phat-am";
  const word = (w: VocabWord): PackWord => {
    const pic = pics ? WORD_PICS[w.word.toLowerCase()] : undefined;
    return { w: w.word, ipa: w.ipa, vi: w.meaning, ...(pic ? { pic } : {}), ...(british ? { gb: true } : {}) };
  };
  return {
    lessons: Object.fromEntries(
      flattenLessons(course).flatMap(({ lesson }) => {
        const words = lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map(word) : []));
        return words.length > 0 ? [[lesson.slug, words]] : [];
      }),
    ),
    topics: Object.fromEntries((course.wordBank ?? []).map((t) => [t.id, t.words.map(word)])),
  };
}

/** The lessons' own exercises: a chapter review repeats some of them, and a final test keeps its own. */
export function courseExercises(course: Course): CourseExercises {
  return Object.fromEntries(
    flattenLessons(course)
      .filter(({ lesson }) => !lesson.review && !lesson.final)
      .flatMap(({ lesson }) => {
        const items = lessonWithMeanings(lesson).steps.flatMap((s) => (s.type === "exercise" ? s.items : []));
        return items.length > 0 ? [[lesson.slug, { title: lesson.title, items, ...(course.goal === "phat-am" ? { gb: true } : {}) }]] : [];
      }),
  );
}

/** Where each course's two files are, by course. */
export type ReviewIndex = Record<string, { words: string; exercises: string }>;

/** The folder they are served from (src/app/du-lieu/on-tap), kept by the service worker as it keeps build files. */
const FOLDER = "/du-lieu/on-tap/";

let made: { courses: readonly Course[]; index: ReviewIndex; files: Map<string, string> } | null = null;

/**
 * Every course's two files, by address. The address carries a hash of what is in the file: a page always asks for
 * the one it was built with, and a copy saved on the device is never out of date.
 */
export function reviewFiles(courses: readonly Course[]): { index: ReviewIndex; files: Map<string, string> } {
  // every page asks, each with its own list of the same courses
  if (made && made.courses.length === courses.length && made.courses.every((c, i) => c === courses[i])) return made;
  const files = new Map<string, string>();
  const add = (name: string, data: CourseWords | CourseExercises): string => {
    const body = JSON.stringify(data);
    const url = `${FOLDER}${name}.${createHash("sha256").update(body).digest("hex").slice(0, 10)}.json`;
    files.set(url, body);
    return url;
  };
  const index = Object.fromEntries(
    courses.filter((c) => c.status === "open").map((c) => [c.slug, { words: add(c.slug, courseWords(c)), exercises: add(`${c.slug}-bai-tap`, courseExercises(c)) }]),
  );
  made = { courses, index, files };
  return made;
}
