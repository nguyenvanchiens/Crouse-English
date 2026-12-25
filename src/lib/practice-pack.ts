import buildLines from "@/content/build-lines.json";
import { exampleMeaning, lessonWithMeanings } from "@/content/meanings";
import { LESSON_PARTS } from "@/content/parts";
import type { Course, Lesson, VocabWord } from "@/content/types";
import { flattenLessons } from "./course-utils";
import { glossText } from "./gloss";
import { canPractice } from "./learn-path";
import { packParts, packWord } from "./pack-parts";
import { buildable, type PackSentence, type PackTip, type PackWord, type PracticePack } from "./practice";

/*
 * Builds a lesson's practice pack at build time (it reads the sentence meanings, which stay on the server): its
 * words with their examples, the earlier lessons' words for review, its sentences and exercises. A page then
 * carries only this, a few kilobytes, never the whole course.
 */

const vocabOf = (l: Lesson): VocabWord[] => l.steps.flatMap((s) => (s.type === "vocab" ? s.words : []));

/** The longest a mistake may be to be read at a glance on the grammar card. */
const MISTAKE_MAX = 60;

/** The lesson's grammar point, from its lecture: the key points, an example and a common mistake short enough. */
function tipOf(lesson: Lesson): PackTip | undefined {
  const lecture = lesson.steps.find((s) => s.type === "lecture");
  if (!lecture) return undefined;
  const points = lecture.blocks.flatMap((b) => (b.kind === "summary" ? b.points : []));
  if (points.length === 0) return undefined;
  const example = lecture.blocks.find((b) => b.kind === "example");
  const mistake = lecture.blocks.find((b) => b.kind === "mistake" && Math.max(b.wrong.length, b.right.length) <= MISTAKE_MAX);
  return {
    title: lecture.title,
    points,
    ...(example?.kind === "example" ? { example: { en: example.en, vi: example.vi } } : {}),
    ...(mistake?.kind === "mistake" ? { mistake: { wrong: mistake.wrong, right: mistake.right } } : {}),
  };
}

/** In a lesson learned part by part, the words said in its conversation first: all of them are met before it is heard. */
function saidFirst(lesson: Lesson, words: PackWord[]): PackWord[] {
  if (!lesson.parts) return words;
  const lines = lesson.steps.flatMap((s) => (s.type === "dialogue" ? s.lines.map((l) => l.en) : []));
  const heard = new Set(glossText(lines, [], words).flatMap((l) => l.flatMap((x) => (x.vi ? [(x.w ?? x.t).toLowerCase()] : []))));
  const said = (w: PackWord) => heard.has(w.w.toLowerCase());
  return [...words.filter(said), ...words.filter((w) => !said(w))];
}

function uniqueBy<T>(xs: T[], key: (x: T) => string): T[] {
  const seen = new Set<string>();
  return xs.filter((x) => {
    const k = key(x);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Whether a lesson has a quick practice (see canPractice). */
export const hasPractice = canPractice;

/** Every course/lesson pair with a quick practice, for the static pages. */
export function practiceParams(courses: Course[]): { course: string; lesson: string }[] {
  return courses.flatMap((c) => flattenLessons(c).filter((x) => hasPractice(c, x.lesson)).map((x) => ({ course: c.slug, lesson: x.lesson.slug })));
}

/**
 * Sentences built from their meaning alone, by their English: `vi`, a meaning that says all of it where the lesson's
 * leaves out what only the line before gives (when it happened, how many); `also`, the other right orders of its words
 * beyond those a rule finds (see ways-to-say); `never`, not asked at all.
 */
export const BUILD_LINES = buildLines as Readonly<Record<string, { vi?: string; also?: string[] } | { never: true }>>;
/** The sentence as it is asked; null when it is not. */
function builtFrom(s: PackSentence): PackSentence | null {
  const line = BUILD_LINES[s.en] ?? {};
  if ("never" in line) return null;
  return { en: s.en, vi: line.vi ?? s.vi, ...(line.also ? { also: line.also } : {}) };
}

/** Most earlier words carried for review and wrong options. */
const EARLIER_MAX = 60;

/** Titles before a name, which keep their capital. */
const TITLES = ["mr", "mrs", "ms", "dr"];

interface Casing {
  /** words written with a capital inside a sentence, lower-cased */
  capital: Set<string>;
  /** words written lower-case somewhere */
  lower: Set<string>;
}
const casings = new WeakMap<Course, Casing>();

/** How a course writes its words: read once per course from every line of it. */
function casingOf(course: Course): Casing {
  const known = casings.get(course);
  if (known) return known;
  const capital = new Set<string>();
  const lower = new Set<string>();
  const lines = flattenLessons(course).flatMap(({ lesson }) =>
    lesson.steps.flatMap((s) => {
      if (s.type === "dialogue") return s.lines.map((x) => x.en);
      if (s.type === "speaking") return s.sentences.map((x) => x.text);
      if (s.type === "reading") return s.paragraphs;
      if (s.type === "vocab") return s.words.map((w) => w.example ?? "");
      return [];
    }),
  );
  for (const line of lines) {
    const words = line.split(/\s+/).filter(Boolean);
    words.forEach((raw, i) => {
      const bare = raw.replace(/^[^\p{L}]+|[^\p{L}'’]+$/gu, "").replace(/['’]s$/, "");
      if (/^\p{Ll}/u.test(bare)) lower.add(bare);
      // a sentence starts at the line's start, after . ! ? : or a dash, and with a quote or bracket
      if (i === 0 || /[.!?:;—–-]["'’”)]*$/.test(words[i - 1]) || /^["'‘“(]/.test(raw)) return;
      if (/^\p{Lu}\p{Ll}/u.test(bare)) capital.add(bare.toLowerCase());
    });
  }
  const casing = { capital, lower };
  casings.set(course, casing);
  return casing;
}

/**
 * Words written with a capital inside a sentence and never without, in any of the courses (names, places,
 * languages, days), lower-cased: at the start of a sentence they keep it too. All courses are read, so a
 * name that only ever starts this lesson's lines is still known from another.
 */
function namesIn(courses: readonly Course[]): Set<string> {
  const all = courses.map(casingOf);
  const lower = (w: string) => all.some((c) => c.lower.has(w));
  return new Set([...TITLES, ...all.flatMap((c) => [...c.capital]).filter((w) => !lower(w))]);
}

/** `courses`: where names are looked for (see namesIn); the lesson's own course by default. */
export function buildPack(course: Course, lessonSlug: string, courses: readonly Course[] = [course]): PracticePack | null {
  const flat = flattenLessons(course);
  const i = flat.findIndex((x) => x.lesson.slug === lessonSlug);
  if (i === -1 || !hasPractice(course, flat[i].lesson)) return null;
  const { module } = flat[i];
  const lesson = lessonWithMeanings(flat[i].lesson);
  // a chapter review practises its chapter: its lessons' words, dialogues and sentences
  const sources = lesson.review ? module.lessons.filter((l) => !l.review && !l.final).map(lessonWithMeanings) : [lesson];

  const own = uniqueBy(sources.flatMap(vocabOf), (w) => w.word.toLowerCase());
  const ownSet = new Set(own.map((w) => w.word.toLowerCase()));
  const earlier = uniqueBy(
    flat
      .slice(0, i)
      .map((x) => x.lesson)
      .filter((l) => !l.review && !l.final)
      .flatMap(vocabOf)
      .filter((w) => !ownSet.has(w.word.toLowerCase())),
    (w) => w.word.toLowerCase(),
  )
    .slice(-EARLIER_MAX)
    .map((w) => packWord(course, w, false));

  const speak: PackSentence[] = sources.flatMap((l) => l.steps.flatMap((s) => (s.type === "speaking" ? s.sentences.map((x) => ({ en: x.text, vi: x.meaningVi })) : [])));
  const exercises = lesson.steps.flatMap((s) => (s.type === "exercise" ? s.items : []));
  const sentences = uniqueBy(
    [
      ...sources.flatMap((l) => l.steps.flatMap((s) => (s.type === "dialogue" ? s.lines.map((x) => ({ en: x.en, vi: x.vi })) : []))),
      ...speak,
      ...own.flatMap((w) => {
        const vi = w.example ? exampleMeaning(w.example) : undefined;
        return vi ? [{ en: w.example, vi }] : [];
      }),
      ...exercises.flatMap((x) => (x.meaning ? [x.meaning] : [])),
      ...(LESSON_PARTS[course.slug]?.[lesson.slug]?.build ?? []).map(([en, vi]) => ({ en, vi })),
    ].flatMap((s) => (buildable(s.en) ? (builtFrom(s) ?? []) : [])),
    (s) => s.en.toLowerCase(),
  );

  // only the names that start one of these sentences travel
  const known = namesIn(courses.includes(course) ? courses : [course, ...courses]);
  const firstOf = (en: string) => en.trim().split(/\s+/)[0].replace(/^[^\p{L}]+|[^\p{L}'’]+$/gu, "").replace(/['’]s$/, "").toLowerCase();
  const names = [...new Set(sentences.map((s) => firstOf(s.en)))].filter((w) => known.has(w));

  const tip = lesson.review ? undefined : tipOf(lesson);
  const parts = packParts(course, flat[i].lesson);
  const next = flat[i + 1] && !flat[i + 1].lesson.final ? { slug: flat[i + 1].lesson.slug, title: flat[i + 1].lesson.title } : null;
  return {
    course: course.slug,
    courseTitle: course.title,
    level: course.level,
    lesson: lesson.slug,
    title: lesson.title,
    minutes: lesson.minutes,
    review: lesson.review === true,
    british: course.goal === "phat-am",
    words: saidFirst(lesson, own.map((w) => packWord(course, w, true, lesson))),
    earlier,
    sentences,
    ...(names.length > 0 ? { names } : {}),
    speak,
    exercises,
    ...(tip ? { tip } : {}),
    next,
    ...(parts ? { parts } : {}),
  };
}
