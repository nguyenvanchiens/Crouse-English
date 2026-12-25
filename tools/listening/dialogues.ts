import { mkdirSync, writeFileSync } from "node:fs";
import { COURSES } from "@/content";

/*
 * The conversations of the A1 lessons, for dialogues.py to say:
 *   npx vite-node --config vitest.config.ts tools/listening/dialogues.ts
 */
const course = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
const rows = course.modules
  .flatMap((m) => m.lessons)
  .flatMap((l) => l.steps.flatMap((s) => (s.type === "dialogue" ? [{ lesson: l.slug, title: s.title, roles: s.roles, lines: s.lines.map((x) => [x.speaker, x.en]) }] : [])));
mkdirSync("tools/listening/.work", { recursive: true });
writeFileSync("tools/listening/.work/dialogues.json", JSON.stringify(rows, null, 1));
console.log(rows.length, "conversations");
