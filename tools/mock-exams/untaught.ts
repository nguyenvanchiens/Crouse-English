import { readFileSync } from "node:fs";
import { COURSES } from "@/content";
import { flattenLessons, suggestCourseSlug } from "@/lib/course-utils";
import type { Level } from "@/content/types";

/*
 * Which words of a text no lesson and no word bank teaches up to a level, for the list of words of a mock exam's
 * instructions (content/mock-exams):
 *   npx vite-node --config vitest.config.ts tools/mock-exams/untaught.ts B1 <file with the instructions>
 */
const [level, file] = process.argv.slice(-2) as [Level, string];
const levels: Level[] = ["A1", "A2", "B1", "B2", "C1"];
export const taughtUpTo = (last: Level): Set<string> =>
  new Set(
    levels.slice(0, levels.indexOf(last) + 1).flatMap((l) => {
      const c = COURSES.find((x) => x.slug === suggestCourseSlug(l))!;
      return [
        ...flattenLessons(c).flatMap(({ lesson }) => lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word.toLowerCase()) : []))),
        ...(c.wordBank ?? []).flatMap((t) => t.words.map((w) => w.word.toLowerCase())),
      ];
    }),
  );
const taught = taughtUpTo(level);
const stems = (w: string) => [w, w.replace(/s$/, ""), w.replace(/es$/, ""), w.replace(/ies$/, "y"), w.replace(/ed$/, ""), w.replace(/d$/, ""), w.replace(/ing$/, ""), w.replace(/ing$/, "e"), w.replace(/ly$/, "")];
const words = [...new Set(readFileSync(file, "utf8").toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g) ?? [])];
console.log(words.filter((w) => w.length > 2 && !stems(w).some((s) => taught.has(s))).join(", "));
