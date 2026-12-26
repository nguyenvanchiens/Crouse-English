import { ielts } from "./courses/ielts";
import { phatAmIpa } from "./courses/phat-am-ipa";
import { tiengAnhA1 } from "./courses/tieng-anh-a1";
import { tiengAnhA2 } from "./courses/tieng-anh-a2";
import { tiengAnhB1 } from "./courses/tieng-anh-b1";
import { tiengAnhB2 } from "./courses/tieng-anh-b2";
import { tiengAnhC1 } from "./courses/tieng-anh-c1";
import { toeic } from "./courses/toeic";
import { treEm } from "./courses/tre-em";
import { withFinalTest } from "./review";
import { LESSON_MEDIA } from "./media";
import { LESSON_PARTS } from "./parts";
import { SELF_STUDY } from "./self-study";
import type { Course, Lesson, WordTopic } from "./types";
import wordsA1 from "./wordbanks/a1";
import wordsA2 from "./wordbanks/a2";
import wordsB1 from "./wordbanks/b1";
import wordsB2 from "./wordbanks/b2";
import wordsC1 from "./wordbanks/c1";
import moreA1 from "./wordbanks/more-a1";
import moreA2 from "./wordbanks/more-a2";
import moreB1 from "./wordbanks/more-b1";
import moreB2 from "./wordbanks/more-b2";
import moreC1 from "./wordbanks/more-c1";

const WORD_BANKS: Record<string, WordTopic[]> = {
  "tieng-anh-a1": [...wordsA1, ...moreA1],
  "tieng-anh-a2": [...wordsA2, ...moreA2],
  "tieng-anh-b1": [...wordsB1, ...moreB1],
  "tieng-anh-b2": [...wordsB2, ...moreB2],
  "tieng-anh-c1": [...wordsC1, ...moreC1],
};

/** A lesson that is learned part by part knows what its short sessions are called and which words they add. */
function withParts(course: string, l: Lesson): Lesson {
  const parts = LESSON_PARTS[course]?.[l.slug];
  const talk = l.steps.find((s) => s.type === "dialogue");
  const read = l.steps.find((s) => s.type === "reading");
  if (!parts || !talk || !read) return l;
  const { words, hear, drill, own } = parts;
  return {
    ...l,
    parts: { talk: talk.title, ...(hear ? { hear: hear.title } : {}), ...(drill ? { drill: drill.title } : {}), read: read.title, own: own.title },
    extras: [...(words.talk ?? []), ...(words.hear ?? []), ...words.read],
  };
}

/** Adds the course's word bank, self-study plan, lesson videos or links and short sessions, which live in their own files. */
const withExtras = (c: Course): Course => ({
  ...c,
  modules: c.modules.map((m) => ({
    ...m,
    lessons: m.lessons.map((l) => {
      const media = LESSON_MEDIA[c.slug]?.[l.slug];
      return withParts(c.slug, media ? { ...l, media } : l);
    }),
  })),
  ...(WORD_BANKS[c.slug] ? { wordBank: WORD_BANKS[c.slug] } : {}),
  ...(SELF_STUDY[c.slug] ? { selfStudy: SELF_STUDY[c.slug] } : {}),
});

export const COURSES: Course[] = [
  ...[phatAmIpa, tiengAnhA1, tiengAnhA2, tiengAnhB1, tiengAnhB2, tiengAnhC1].map(withFinalTest).map(withExtras),
  ielts,
  toeic,
  treEm,
];
