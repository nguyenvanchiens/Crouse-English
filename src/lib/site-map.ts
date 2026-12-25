import type { Course, LectureStep, Level } from "@/content/types";
import { grammarIndex } from "./grammar";
import { realIndex } from "./real-index";
import { realHref } from "./real-list";

/** The pages of the site itself that say something to a stranger; the learner's own (home, account, reviews) are left out. */
export const SITE_PAGES = [
  "/", "/bat-dau", "/khoa-hoc", "/ngu-phap", "/bang-ipa", "/tu-vung", "/nghe", "/tro-choi", "/thi", "/kiem-tra-trinh-do",
  "/thi-thu-a1", "/thi-thu-a2", "/thi-thu-b1", "/thi-thu-b2", "/thi-thu-c1", "/cai-app",
] as const;

/** Every page a search engine is told of. */
export const sitePaths = (courses: Course[]): string[] => {
  const open = courses.filter((c) => c.status === "open");
  return [
    ...SITE_PAGES,
    ...open.map((c) => `/khoa-hoc/${c.slug}`),
    ...open.filter((c) => c.wordBank?.length).map((c) => `/tu-vung/${c.slug}`),
    ...grammarIndex(courses).map((e) => `/ngu-phap/${e.courseSlug}/${e.lessonSlug}`),
    ...realIndex(courses).map(realHref),
  ];
};

/** What a grammar page is about, under its title in a list of results. */
export function grammarLine({ title, blocks }: LectureStep, level: Level): string {
  const example = blocks.find((b) => b.kind === "example");
  return `${title} (${level}): giảng bằng tiếng Việt, có ví dụ và bài tập chấm ngay.${example ? ` Ví dụ: ${example.en.replaceAll("**", "")}` : ""}`;
}

/** The same for the words of a level: how many, and the first topics. */
export function wordBankLine({ level, wordBank = [] }: Course): string {
  const topics = wordBank.slice(0, 3).map((t) => t.title[0].toLowerCase() + t.title.slice(1));
  return `${wordBank.reduce((n, t) => n + t.words.length, 0)} từ vựng tiếng Anh ${level} theo ${wordBank.length} chủ đề, có phiên âm, nghĩa tiếng Việt và ví dụ: ${topics.join(", ")}…`;
}
