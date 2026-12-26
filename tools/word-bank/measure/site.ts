import { writeFileSync } from "node:fs";
import { LESSON_PARTS } from "@/content/parts";
import { getCourses } from "@/lib/content";
import { realAfter } from "@/lib/pack-parts";
import { lessonsOf } from "@/lib/learn-path";
/** Every English word and sentence of the open courses, as JSON, for the scripts beside this one. */
const all = (await getCourses()).filter((c) => c.status === "open");
const out = all.map((c) => ({
  course: c.slug,
  level: c.level,
  goal: c.goal,
  bank: (c.wordBank ?? []).map((t) => ({ id: t.id, title: t.title, late: t.late ?? false, words: t.words.map((w) => ({ w: w.word, ex: w.example })) })),
  lessons: lessonsOf(c).filter((l) => !l.review && !l.final).map((l) => {
    const p = LESSON_PARTS[c.slug]?.[l.slug];
    const real = realAfter(c, l) as unknown;
    return {
      slug: l.slug,
      title: l.title,
      minutes: l.minutes,
      own: l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word) : [])),
      examples: l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.example) : [])),
      extras: l.extras ?? [],
      glossary: l.steps.flatMap((s) => (s.type === "reading" ? s.glossary.map((g) => g.word) : [])),
      dialogue: l.steps.flatMap((s) => (s.type === "dialogue" ? s.lines.map((x) => x.en) : [])),
      reading: l.steps.flatMap((s) => (s.type === "reading" ? s.paragraphs : [])),
      lecture: l.steps.flatMap((s) => (s.type === "lecture" ? s.blocks.flatMap((b) => (b.kind === "example" ? [b.en] : [])) : [])),
      exercises: l.steps.flatMap((s) => (s.type === "exercise" ? s.items : s.type === "dialogue" ? (s.questions ?? []) : s.type === "reading" ? s.questions : [])),
      speaking: l.steps.flatMap((s) => (s.type === "speaking" ? [...s.sentences.map((x) => x.text), ...(s.free ? [s.free.question, s.free.model] : [])] : [])),
      model: l.steps.flatMap((s) => (s.type === "task" ? [s.model] : [])),
      parts: p ?? null,
      real: real ?? null,
    };
  }),
}));
writeFileSync(process.argv.at(-1)!, JSON.stringify(out));
console.log(out.map((c) => `${c.course} ${c.lessons.length}`).join(", "));
