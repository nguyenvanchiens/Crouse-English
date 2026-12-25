import { mkdirSync, writeFileSync } from "node:fs";
import { COURSES } from "@/content";

/*
 * The conversations of the A1, A2 and B1 lessons, for dialogues.py to say:
 *   npx vite-node --config vitest.config.ts tools/listening/dialogues.ts
 */
const rows = COURSES.filter((c) => ["tieng-anh-a1", "tieng-anh-a2", "tieng-anh-b1"].includes(c.slug))
  .flatMap((c) => c.modules.flatMap((m) => m.lessons.map((l) => ({ course: c.slug, l }))))
  .flatMap(({ course, l }) => l.steps.flatMap((s) => (s.type === "dialogue" ? [{ course, lesson: l.slug, title: s.title, roles: s.roles, lines: s.lines.map((x) => [x.speaker, x.en]) }] : [])));
mkdirSync("tools/listening/.work", { recursive: true });
writeFileSync("tools/listening/.work/dialogues.json", JSON.stringify(rows, null, 1));
console.log(rows.length, "conversations");
