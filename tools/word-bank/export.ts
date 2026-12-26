import { writeFileSync } from "node:fs";
import { COURSES } from "@/content";

/** Every topic of the word banks with its words, as JSON: npx vite-node --config vitest.config.ts tools/word-bank/export.ts <file> */
const topics = COURSES.filter((c) => c.wordBank).map((c) => ({ slug: c.slug, topics: c.wordBank!.map((t) => ({ id: t.id, title: t.title, late: Boolean(t.late), words: t.words.map((w) => w.word) })) }));
writeFileSync(process.argv.at(-1)!, JSON.stringify(topics));
console.log(topics.map((c) => `${c.slug} ${c.topics.length}/${c.topics.reduce((n, t) => n + t.words.length, 0)}`).join(", "));
