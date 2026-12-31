import type { Metadata } from "next";
import { SHELF } from "@/content/stories/shelf";
import type { Course, LectureStep, Lesson, Level, Module, WordTopic } from "@/content/types";
import { finalQuestions } from "./final-test";
import { grammarIndex } from "./grammar";
import { topicHref } from "./next-step";
import { SHORT } from "./part-text";
import { realIndex } from "./real-index";
import { realHref } from "./real-list";
import { STORIES_HREF, storyHref } from "./stories";

/** The pages of the site itself that say something to a stranger; the learner's own (home, account, reviews) are left out. */
export const SITE_PAGES = [
  "/", "/bat-dau", "/khoa-hoc", "/ngu-phap", "/bang-ipa", "/tu-vung", "/nghe", STORIES_HREF, "/tro-choi", "/thi", "/kiem-tra-trinh-do",
  "/thi-thu-a1", "/thi-thu-a2", "/thi-thu-b1", "/thi-thu-b2", "/thi-thu-c1", "/khoa-hoc/toeic", "/khoa-hoc/ielts", "/khoa-hoc/tre-em", "/cai-app",
] as const;

/** Every page a search engine is told of. */
export const sitePaths = (courses: Course[]): string[] => {
  const open = courses.filter((c) => c.status === "open");
  return [
    ...SITE_PAGES,
    ...open.map((c) => `/khoa-hoc/${c.slug}`),
    ...open.filter((c) => c.wordBank?.length).flatMap((c) => [`/tu-vung/${c.slug}`, ...c.wordBank!.map((t) => topicHref(c.slug, t.id))]),
    ...grammarIndex(courses).map((e) => `/ngu-phap/${e.courseSlug}/${e.lessonSlug}`),
    ...realIndex(courses).map(realHref),
    ...SHELF.map((s) => storyHref(s.slug)),
  ];
};

/** What a grammar page is about, under its title in a list of results. */
export function grammarLine({ title, blocks }: LectureStep, level: Level): string {
  const example = blocks.find((b) => b.kind === "example");
  return `${title} (${level}): giảng bằng tiếng Việt, có ví dụ và bài tập chấm ngay.${example ? ` Ví dụ: ${example.en.replaceAll("**", "")}` : ""}`;
}

/** A page's title: what it is about, then where it belongs, unless a list of results has no room for both. */
export const headTitle = (about: string, where: string): string => (`${about} | ${where}`.length <= 65 ? `${about} | ${where}` : about);

/** "tiếng Anh A1", or "phát âm tiếng Anh" for the course of sounds. */
const subject = (course: Course): string => (course.goal === "phat-am" ? "phát âm tiếng Anh" : `tiếng Anh ${course.level}`);
const inTitle = (course: Course): string => (course.goal === "phat-am" ? "Phát âm IPA" : `Tiếng Anh ${course.level}`);

/** What a lesson, a chapter's review or a level's test says of itself under its link. */
export function lessonLine(course: Course, chapter: Module, lesson: Lesson): string {
  if (lesson.final) return `Bài kiểm tra cuối khóa ${subject(course)}: ${finalQuestions(course)} câu, khoảng ${lesson.minutes} phút, chấm điểm ngay, làm lại bao nhiêu lần cũng được. Miễn phí.`;
  const questions = lesson.steps.reduce((n, s) => n + (s.type === "exercise" ? s.items.length : 0), 0);
  if (lesson.review) return `Ôn tập chương “${chapter.title}” của khóa ${subject(course)}: ${questions} câu, chấm ngay từng câu. Miễn phí.`;
  const lecture = lesson.steps.find((s) => s.type === "lecture");
  const words = lesson.steps.reduce((n, s) => n + (s.type === "vocab" ? s.words.length : 0), 0);
  return `${lecture?.type === "lecture" ? lecture.title : lesson.title}: bài học ${subject(course)} giảng bằng tiếng Việt, ${words} từ mới, hội thoại có tiếng, ${questions} câu bài tập chấm ngay. Miễn phí.`;
}

/**
 * What a lesson's page tells search engines and those a link to it is sent to. Its explanation is a page of the grammar
 * handbook too, the one to be found; a lesson of a course without content is not to be found at all.
 */
export function lessonMeta(course: Course, chapter: Module, lesson: Lesson): Metadata {
  const title = headTitle(lesson.title, inTitle(course));
  if (course.status === "soon" || lesson.steps.length === 0) return { title, robots: { index: false } };
  const explained = lesson.steps.some((s) => s.type === "lecture");
  return { title, description: lessonLine(course, chapter, lesson), ...(explained ? { alternates: { canonical: `/ngu-phap/${course.slug}/${lesson.slug}` } } : {}) };
}

/** The quick practice of a lesson, where a link to it is sent; a search engine is to find the lesson instead, whose content it repeats. */
export const practiceMeta = (course: Course, lesson: Lesson): Metadata => ({
  title: headTitle(`Luyện nhanh: ${lesson.title}`, inTitle(course)),
  description: `Luyện nhanh ${SHORT} ${subject(course)} theo bài “${lesson.title}”: từ mới, nghe, ghép câu và nói, chấm ngay từng câu. Miễn phí, không cần tài khoản.`,
  robots: { index: false },
});

/** The same for the words of a level: how many, and the first topics. */
export function wordBankLine({ level, wordBank = [] }: Course): string {
  const topics = wordBank.slice(0, 3).map((t) => t.title[0].toLowerCase() + t.title.slice(1));
  return `${wordBank.reduce((n, t) => n + t.words.length, 0)} từ vựng tiếng Anh ${level} theo ${wordBank.length} chủ đề, có phiên âm, nghĩa tiếng Việt và ví dụ: ${topics.join(", ")}…`;
}

/** The page of one topic: its title, and its first words under it. */
export const topicMeta = ({ level }: Course, { title, words }: WordTopic): Metadata => ({
  title: headTitle(`Từ vựng ${level}: ${title}`, "Crouse English"),
  description: `${words.length} từ tiếng Anh ${level} về chủ đề “${title}”, có phiên âm, tiếng đọc, nghĩa và ví dụ kèm bản dịch: ${words.slice(0, 5).map((w) => w.word).join(", ")}… Miễn phí.`,
});
