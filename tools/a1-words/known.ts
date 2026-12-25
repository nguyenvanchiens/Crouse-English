import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { COURSES } from "@/content";
import { LESSON_PARTS } from "@/content/parts";
import clips from "../listening/clips.json";
import type { Lesson } from "@/content/types";

/*
 * Which English words of an A1 lesson the learner has not been taught when they come to it, text by text:
 *   LESSON=so-thich npx vite-node --config vitest.config.ts tools/a1-words/known.ts     one lesson
 *   npx vite-node --config vitest.config.ts tools/a1-words/known.ts                     the share known, every lesson
 * Regular endings, names, numbers and the small words of grammar count as known. A word marked + is taught later in the
 * course or is in its word bank; one marked ! is nowhere in A1.
 */

const order = clips.clips.map((c) => c.lesson);
const course = COURSES.find((c) => c.slug === "tieng-anh-a1")!;
const inCourse = new Map(course.modules.flatMap((m) => m.lessons).map((l) => [l.slug, l]));
const parts = LESSON_PARTS["tieng-anh-a1"];
const lessons = new Map<string, Lesson>();
for (const slug of order) {
  const file = resolve(`src/content/lessons/a1/${slug}.ts`);
  const l = inCourse.get(slug) ?? (existsSync(file) ? ((await import(/* @vite-ignore */ file)) as { default: Lesson }).default : undefined);
  if (l) lessons.set(slug, l);
}

const SMALL = `a an the i you he she it we they me him her us them my your his its our their this that these those am is are be was were been
not no yes do does did don doesn didn isn aren wasn weren can t s m re ve ll d have has had haven hasn got in on at to from of for with by and or but so
because there who whose what where when why how as oh hey hi hello ok okay mr ms mrs dr o p am pm one two three four five six seven eight nine ten eleven
let bye tv`.split(/\s+/);
const NAMES = `Anna Pete Marsha Jonathan Genie Ashley Jean Bennett Amelia Hugo Mary Kate Tom Linh Nam Mai Hoa Minh Thu Kenji Lan Hue Vietnam Hanoi Washington London
Brown Sam Susan John Ben Emma Paul Jack Lucy Peter Hung Tuan Duc Huong Nguyen Pham Tran Dung Da Nang Hai Phong Saigon Oxford England Japan America Le Loi`.split(/\s+/);
const forms = (w: string) => {
  const f = [w, `${w}s`, `${w}es`, `${w}ing`, `${w}ed`, `${w}d`, `${w}r`, `${w}er`, `${w}ly`, `${w}${w.at(-1)}ing`];
  if (w.endsWith("e")) f.push(`${w.slice(0, -1)}ing`);
  if (w.endsWith("y")) f.push(`${w.slice(0, -1)}ies`, `${w.slice(0, -1)}ied`);
  return f;
};
const OTHER: Record<string, string[]> = { child: ["children"], person: ["people"], woman: ["women"], man: ["men"], thanks: ["thank"], go: ["went"], see: ["saw"], eat: ["ate"], take: ["took"], buy: ["bought"], come: ["came"], meet: ["met"], make: ["made"] };

const known = new Set([...SMALL, ...NAMES.map((n) => n.toLowerCase())]);
const learn = (words: string[]) => words.forEach((w) => [...forms(w.toLowerCase()), ...(OTHER[w.toLowerCase()] ?? [])].forEach((x) => known.add(x)));
const everywhere = new Set<string>();
const own = (l: Lesson) => l.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => w.word) : []));
for (const w of [...[...lessons.values()].flatMap(own), ...(course.wordBank ?? []).flatMap((t) => t.words.map((x) => x.word)), ...Object.values(parts).flatMap((p) => [...(p.words.hear ?? []), ...p.words.read])])
  [...forms(w.toLowerCase()), ...(OTHER[w.toLowerCase()] ?? [])].forEach((x) => everywhere.add(x));

const tokens = (text: string) => text.replace(/’/g, "'").match(/[A-Za-z]+(?:'[a-z]+)?/g)?.map((w) => w.toLowerCase().replace(/'(s|m|re|ve|ll|d|t)$/, "")) ?? [];
const look = (texts: string[]) => {
  const all = tokens(texts.join(" ")).filter((w) => w.length > 1);
  const not = [...new Set(all.filter((w) => !known.has(w)))];
  return { share: all.length ? Math.round((100 * all.filter((w) => known.has(w)).length) / all.length) : 100, not: not.map((w) => `${w}${everywhere.has(w) ? "+" : "!"}`) };
};

const want = process.env.LESSON;
for (const slug of order) {
  const l = lessons.get(slug);
  const p = parts[slug];
  if (l) learn(own(l));
  learn([...(p.words.hear ?? []), ...p.words.read]);
  if (want && want !== slug) continue;
  const step = <T extends Lesson["steps"][number]["type"]>(t: T) => l?.steps.find((s): s is Extract<Lesson["steps"][number], { type: T }> => s.type === t);
  const write = p.own.write;
  const texts: [string, string[]][] = [
    ["conversation", step("dialogue")?.lines.map((x) => x.en) ?? []],
    ["reading text", step("reading")?.paragraphs ?? []],
    ["real people", p.hear?.lines.map((x) => x.en) ?? []],
    ["replies", p.talk.replies.flatMap((r) => [r.audioText, ...r.options])],
    ["message", p.hear ? [p.hear.message.audioText] : []],
    ["statement", p.read.statement ? [p.read.statement.prompt] : []],
    ["asking", p.own.ask.flatMap((c) => [...c.en, c.reply])],
    ["writing", "frames" in write ? write.frames.map((f) => `${f.before} ${f.sample} ${f.after}`) : [write.model]],
    ["help words", ("frames" in write ? write.frames.flatMap((f) => f.help) : write.help).map(([en]) => en)],
  ];
  const rows = texts.map(([name, t]) => ({ name, ...look(t) }));
  if (want) for (const r of rows) console.log(`${r.name.padEnd(13)} ${String(r.share).padStart(3)}%  ${r.not.join(" ")}`);
  else console.log(`${slug.padEnd(30)} ${rows.map((r) => `${r.name} ${r.share}%`).join("  ")}`);
}
