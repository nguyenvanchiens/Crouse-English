import { mkdirSync, writeFileSync } from "node:fs";
import { COURSES } from "@/content";
import { LESSON_PARTS } from "@/content/parts";

/*
 * The short things said one by one in the lessons learned part by part, for short.py to say: what the learner replies
 * to, the message or announcement, what is answered to the learner's own questions (see content/parts, lib/pack-parts):
 *   npx vite-node --config vitest.config.ts tools/listening/short.ts
 */
const rows = COURSES.flatMap((course) =>
  course.modules
    .flatMap((m) => m.lessons)
    .flatMap((l) => {
      const p = LESSON_PARTS[course.slug]?.[l.slug];
      if (!p) return [];
      const heard = [...p.talk.replies, ...(p.hear ? [p.hear.message] : [])].map((x) => [x.id, x.audioText]);
      return [{ course: course.slug, lesson: l.slug, items: [...heard, ...p.own.ask.map((card, i) => [`ask-${i}`, card.reply])] }];
    }),
);
mkdirSync("tools/listening/.work", { recursive: true });
writeFileSync("tools/listening/.work/short.json", JSON.stringify(rows, null, 1));
console.log(rows.length, "lessons,", rows.flatMap((r) => r.items).length, "things to say");
