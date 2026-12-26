import type { Course } from "@/content/types";
import type { Bunch } from "./bunch";
import { currentLevel, studyStep } from "./learn-path";
import type { PackWord } from "./practice";
import type { ProgressState } from "./progress-core";
import { bunchFrom, loadAll, metCourses, toCome, type SessionData } from "./review-data";
import type { ReviewIndex } from "./review-source";
import { partsOf, wordBook, type CourseWords, type TopicFile } from "./word-book";

/** What a session of new words is chosen and built from. */
export interface BunchData extends SessionData {
  /** null when every word was met */
  bunch: Bunch | null;
}

/**
 * Loads the new words to come with their examples: the words of the level under way and of the courses met (for the old
 * ones that come back), then the topics the new ones are in. Without the examples it goes on; null when it cannot tell
 * which words come. `wanted`: a topic asked for (topicKey).
 */
export async function bunchData(index: ReviewIndex, state: ProgressState, today: string, courses: Course[], wanted: string | null = null): Promise<BunchData | null> {
  const level = currentLevel(courses, state)?.slug ?? null;
  const from = wanted?.split("/")[0];
  const needed = [level, from].flatMap((c) => (c && c in index ? [c] : []));
  const { found, missing } = await loadAll<CourseWords>([...new Set([...metCourses(state, index), ...needed])], (c) => index[c].words);
  const study = studyStep(courses, state);
  if (!study || needed.some((c) => !(c in found))) return null;
  const bunch = bunchFrom(found, courses, { state, study, reviewFirst: false, waiting: 0, wanted });

  // the topics of the words that may be shown, each with where it is
  const topics = new Map<string, TopicFile & { course: string }>();
  for (const { course, topic } of bunch?.words ?? []) {
    const at = found[course].bank?.find((t) => t.id === topic);
    if (at) topics.set(`${course}/${topic}`, { ...at, course });
  }
  const whole = await loadAll<PackWord[]>([...topics.keys()], (k) => topics.get(k)!.file);
  const lists = Object.entries(whole.found).map(([k, words]) => ({ course: topics.get(k)!.course, lists: [words] }));
  const inReview = { ...state, topics: [...new Set([...state.topics, ...topics.keys()])] };
  const book = wordBook([...lists, ...partsOf(inReview, found)]);
  return { bunch, book, mistakes: [], gone: [], missing, pieces: {}, ...toCome(book, found, level) };
}
