import type { Course, Lesson, LessonPart, Level } from "@/content/types";
import { contentHours, formatHours, lessonTotal } from "./course-utils";
import { levelPose, type Pose } from "./mascot";
import { PARTS } from "./part-marks";
import { PART_NAMES, textOf } from "./part-text";

/*
 * What the home page tells someone who has not begun: where the levels lead, how much there is to study, and what a
 * lesson is made of.
 */

/** What one can do at the end of each level, and of the pronunciation course, which stands beside the way to C1. */
const LEVELS: { level: Level | null; can: string }[] = [
  { level: "A1", can: "Kể về gia đình và một ngày của bạn, gọi món, hỏi giờ, đọc tin nhắn ngắn" },
  { level: "A2", can: "Kể chuyến đi vừa rồi, hẹn bạn bè, gọi điện, hỏi đường, chọn đồ khi mua sắm" },
  { level: "B1", can: "Kể một câu chuyện trọn vẹn, nêu ý kiến, trả lời phỏng vấn, đọc bản tin" },
  { level: "B2", can: "Viết email công việc, họp, thuyết trình và đàm phán với người nước ngoài" },
  { level: "C1", can: "Tranh luận chặt chẽ, viết bài luận và báo cáo, đọc bài báo dài" },
  { level: null, can: "Đọc được phiên âm trong từ điển, nói rõ âm cuối, nhấn đúng trọng âm" },
];

export interface LevelRow {
  /** null: the pronunciation course */
  level: Level | null;
  title: string;
  can: string;
  /** "26 bài · 11,5 giờ" */
  size: string;
  href: string;
  pose: Pose;
}

/** The levels in their order, for those that can be studied. */
export function levelRows(courses: readonly Course[]): LevelRow[] {
  return LEVELS.flatMap(({ level, can }) => {
    const c = courses.find((x) => x.status === "open" && (level ? x.goal === "lo-trinh" && x.level === level : x.goal === "phat-am"));
    const pose = c && levelPose(c);
    return pose ? [{ level, title: c.title.replace(/^Tiếng Anh /, ""), can, size: `${lessonTotal(c)} bài · ${formatHours(contentHours(c))} giờ`, href: `/khoa-hoc/${c.slug}`, pose }] : [];
  });
}

/** Hours of lessons in one level of the way to C1, from the shortest to the longest: "11,5–13". */
export function hoursOfLevels(courses: readonly Course[]): string {
  const hours = courses.filter((c) => c.status === "open" && c.goal === "lo-trinh").map(contentHours);
  return [...new Set([Math.min(...hours), Math.max(...hours)])].map(formatHours).join("–");
}

/** How long A1 takes with one or two short sessions every day, and with two from Monday to Friday, as tools/learner-sim finds it. */
export const A1_TAKES = { one: "khoảng 7 tháng", two: "khoảng 3 tháng rưỡi", weekdays: "khoảng 5 tháng" };

export interface PartLine {
  part: LessonPart;
  name: string;
  text: string;
}

/** The words named to show what a lesson teaches. */
const NAMED = 4;

/** The short sessions of a lesson with what is in each: its first words, then the titles of its texts; empty for a lesson that has none. */
export function partLines(lesson: Lesson): PartLine[] {
  if (!lesson.parts) return [];
  const words = lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word) : []));
  return PARTS.map((part) => ({ part, name: PART_NAMES[part], text: textOf(lesson, part) ?? `${words.slice(0, NAMED).join(", ")}…` }));
}
