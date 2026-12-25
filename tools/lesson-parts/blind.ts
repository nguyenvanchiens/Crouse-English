import { LESSON_PARTS } from "@/content/parts";
import type { LessonParts } from "@/content/types";

/*
 * What a learner hears and may answer in a lesson's "Bạn đáp lại thế nào?", without the key, for a second reader:
 *   npx vite-node --config vitest.config.ts tools/lesson-parts/blind.ts <course> <lesson>
 */
const [course, lesson] = process.argv.slice(-2);
// a lesson being written stands in its folder before the course is learned in parts
const parts: LessonParts | undefined = LESSON_PARTS[course]?.[lesson] ?? ((await import(/* @vite-ignore */ `/src/content/parts/${course.slice(-2)}/${lesson}.ts`)) as { default?: LessonParts }).default;
if (!parts) throw new Error(`no parts for ${course} ${lesson}`);
for (const r of parts.talk.replies) console.log(`${r.id}\n  heard: ${r.audioText}\n${r.options.map((o) => `  - ${o}`).join("\n")}\n`);
