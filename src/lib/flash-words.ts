import type { Course, VocabWord } from "@/content/types";
import type { PackWord } from "./practice";
import { lessonKey, topicKey, vocabKey, type ProgressState } from "./progress-core";
import { loadAll, metCourses } from "./review-data";
import type { ReviewWord } from "./review-queue";
import type { ReviewIndex } from "./review-source";
import type { CourseWords } from "./word-book";

/** What the flash cards show, loaded in the browser: the words of the courses met, then the examples of the few asked. */
export interface FlashWords {
  words: ReviewWord[];
  /** a course's words did not load */
  missing: boolean;
  /** the same words with their examples and syllables, as far as these load */
  inFull: (words: ReviewWord[]) => Promise<ReviewWord[]>;
}

const cardWord = (w: PackWord): VocabWord => ({ word: w.w, ipa: w.ipa, meaning: w.vi, example: w.ex ?? "", syllables: w.syl ?? [w.w], stress: w.st ?? 0, ...(w.tip ? { tip: w.tip } : {}) });

export async function flashWords(index: ReviewIndex, state: ProgressState, courses: Course[]): Promise<FlashWords> {
  const { found, missing } = await loadAll<CourseWords>(metCourses(state, index), (c) => index[c].words);
  const words = Object.entries(found).flatMap(([slug, { lessons, topics, extras, bank = [] }]): ReviewWord[] => {
    const course = courses.find((c) => c.slug === slug)?.title ?? "";
    const taught = Object.entries(lessons).flatMap(([l, list]) => list.map((w) => ({ key: vocabKey(slug, w.w), source: { lesson: lessonKey(slug, l) }, course, word: cardWord(w) })));
    // those of the bank that a lesson's text teaches are met there, whatever became of their topic
    const inTexts = new Map(Object.entries(extras).flatMap(([l, list]) => list.map((w) => [w.toLowerCase(), lessonKey(slug, l)] as const)));
    const listed = bank.flatMap(({ id, title }) =>
      topics[id].map((w): ReviewWord => {
        const key = vocabKey(slug, w.w);
        const lesson = state.srs[key] ? inTexts.get(w.w.toLowerCase()) : undefined;
        return { key, source: lesson ? { lesson } : { topic: topicKey(slug, id) }, course: `${course}, ${title}`, word: cardWord(w) };
      }),
    );
    return [...taught, ...listed];
  });
  const topicOf = new Map(Object.entries(found).flatMap(([slug, { topics, bank = [] }]) => bank.flatMap(({ id, file }) => topics[id].map((w) => [vocabKey(slug, w.w), file] as const))));

  return {
    words,
    missing,
    inFull: async (asked) => {
      const files = asked.flatMap(({ key }) => topicOf.get(key) ?? index[key.slice(0, key.indexOf("/"))]?.cards ?? []);
      const whole = await loadAll<PackWord[] | Record<string, PackWord[]>>([...new Set(files)], (url) => url);
      const lists = Object.values(whole.found).flatMap((f) => (Array.isArray(f) ? f : Object.values(f).flat()));
      const byWord = new Map(lists.map((w) => [w.w, w]));
      return asked.map((x) => {
        const full = byWord.get(x.word.word);
        return full && !("custom" in x.source) ? { ...x, word: cardWord(full) } : x;
      });
    },
  };
}
