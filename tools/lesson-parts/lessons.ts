import { mkdirSync, writeFileSync } from "node:fs";
import { COURSES } from "@/content";
import { LESSON_PARTS } from "@/content/parts";
import type { Course, Exercise, Lesson, LessonParts } from "@/content/types";

/*
 * The lessons of a course as plain texts, for whoever writes what their short sessions need (content/parts):
 *   npx vite-node --config vitest.config.ts tools/lesson-parts/lessons.ts tieng-anh-b1
 * One file for each lesson in tools/lesson-parts/.work/<course>/, and in new-words.txt the words of its conversation and
 * its reading text that nobody has taught by then: of the course's bank (+), taught later in it (>), nowhere (!).
 */

const slug = process.argv.at(-1)!;
const at = COURSES.findIndex((c) => c.slug === slug);
const course = COURSES[at];
if (!course) throw new Error(`no course ${slug}`);
const below = COURSES.slice(0, at).filter((c) => c.goal === "lo-trinh");
const folder = `tools/lesson-parts/.work/${slug}`;
mkdirSync(folder, { recursive: true });

const study = (c: Course) => c.modules.flatMap((m) => m.lessons.filter((l) => !l.review && !l.final).map((l) => ({ l, chapter: m.title })));
const step = <T extends Lesson["steps"][number]["type"]>(l: Lesson, t: T) => l.steps.find((s): s is Extract<Lesson["steps"][number], { type: T }> => s.type === t);
const own = (l: Lesson) => step(l, "vocab")?.words ?? [];

// --- the texts

const picks = (options: readonly string[], answer: number) => options.map((o, i) => (i === answer ? `*${o}*` : o)).join(" / ");
function ask(x: Exercise): string {
  const why = x.explain ? `  // ${x.explain}` : "";
  if (x.kind === "multiple-choice") return `[${x.id}] MC ${x.prompt} | ${picks(x.options, x.answer)}${why}`;
  if (x.kind === "fill-blank") return `[${x.id}] FILL ${x.prompt} => ${x.answers.join(" / ")}${why}`;
  if (x.kind === "reorder") return `[${x.id}] ORDER ${x.words.join(" ")}${why}`;
  if (x.kind === "listen-choose") return `[${x.id}] LISTEN "${x.audioText}" ${x.question ? `Q: ${x.question}` : ""} | ${picks(x.options, x.answer)}${why}`;
  return `[${x.id}] CORRECT ${x.wrong} => ${x.answers.join(" / ")}${why}`;
}

function text(l: Lesson, n: number, chapter: string): string {
  const out = [`=== ${course.level} ${n}. ${l.slug} | ${l.title} | ${chapter} | ${l.minutes} min`];
  for (const s of l.steps) {
    if (s.type === "lecture") {
      out.push(`-- LECTURE ${s.title}`);
      for (const b of s.blocks) {
        if (b.kind === "text") out.push(`P: ${b.body}`);
        else if (b.kind === "table") out.push(`T: ${b.headers.join(" | ")} :: ${b.rows.map((r) => r.join(" | ")).join(" ;; ")}`);
        else if (b.kind === "example") out.push(`EX: ${b.en} = ${b.vi}${b.note ? ` (${b.note})` : ""}`);
        else if (b.kind === "mistake") out.push(`X: ${b.wrong} -> ${b.right} :: ${b.why}`);
        else if (b.kind === "summary") out.push(`NHO: ${b.points.join(" / ")}`);
        else out.push(`${b.kind === "tip" ? "TIP" : "GV"}: ${b.body}`);
      }
    } else if (s.type === "vocab") {
      out.push("-- WORDS", ...s.words.map((w) => `${w.word} ${w.ipa} ${w.meaning} | ${w.example}${w.tip ? ` | tip: ${w.tip}` : ""}`));
    } else if (s.type === "dialogue") {
      out.push(`-- DIALOGUE ${s.title} :: ${s.context} :: A=${s.roles.A}; B=${s.roles.B}`, ...s.lines.map((x, i) => `${i + 1}. ${x.speaker}: ${x.en} = ${x.vi}`), ...(s.questions ?? []).map(ask));
    } else if (s.type === "reading") {
      out.push(`-- READING ${s.title}`, ...s.paragraphs, `GLOSS: ${s.glossary.map((g) => `${g.word}: ${g.meaning}`).join("; ")}`, ...s.questions.map(ask));
    } else if (s.type === "exercise") {
      out.push("-- EXERCISES", ...s.items.map(ask));
    } else if (s.type === "speaking") {
      out.push("-- SPEAKING", ...s.sentences.map((x) => `${x.text} = ${x.meaningVi}`), ...(s.free ? [`FREE: ${s.free.question} :: ${s.free.prompt} :: ${s.free.model}`] : []));
    } else if (s.type === "task") {
      out.push(`-- TASK ${s.prompt}`, `HINTS: ${s.hints.join(" / ")}`, `MODEL (${s.minWords}+): ${s.model}`, `CHECK: ${s.checklist.join(" / ")}`);
    }
  }
  return `${out.join("\n")}\n`;
}

// --- the words nobody has taught by then

/** What stands in a text for a word of the list, where no rule gives it. */
const FORMS: Record<string, string> = {
  child: "children", person: "people", woman: "women", man: "men", life: "lives", go: "went gone goes", see: "saw seen", eat: "ate eaten", take: "took taken", buy: "bought", come: "came", meet: "met",
  make: "made", get: "got", have: "had has", fly: "flew flown", swim: "swam", leave: "left", spend: "spent", sleep: "slept", bring: "brought", lose: "lost", drive: "drove driven", ride: "rode", run: "ran",
  tell: "told", teach: "taught", fall: "fell fallen", find: "found", become: "became", hear: "heard", say: "said", do: "did done does", sing: "sang", drink: "drank", give: "gave given", write: "wrote written",
  know: "knew known", think: "thought", feel: "felt", keep: "kept", pay: "paid", break: "broke broken", choose: "chose chosen", speak: "spoke spoken", begin: "began begun", send: "sent", sell: "sold", stand: "stood",
  understand: "understood", wear: "wore worn", win: "won", build: "built", catch: "caught", hold: "held", read: "read", grow: "grew grown", show: "shown", wake: "woke woken", forget: "forgot forgotten", good: "better best", bad: "worse worst", far: "further",
};
const SMALL = `a an the i you he she it we they me him her us them my your his its our their this that these those am is are be was were been being not no yes do does did don doesn didn isn aren wasn weren can can't
couldn wouldn shouldn won hasn haven hadn mustn needn t s m re ve ll d have has had got in on at to from of for with by and or but so because there who whom whose what where when why how as oh hey hi hello ok okay mr ms mrs dr
o'clock pm am one two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty hundred thousand let bye if than then will would could should must may might shall just very too also well more most some any much many
about into out up down off over after before again all other only own same such which while until`.split(/\s+/);
const forms = (w: string): string[] => {
  const last = w.at(-1)!;
  return [w, `${w}s`, `${w}es`, `${w}ing`, `${w}ed`, `${w}d`, `${w}r`, `${w}er`, `${w}est`, `${w}st`, `${w}ly`, `${w}${last}ing`, `${w}${last}ed`, `${w}${last}er`, `${w.replace(/e$/, "")}ing`, `${w.replace(/y$/, "i")}es`, `${w.replace(/y$/, "i")}ed`, `${w.replace(/y$/, "i")}er`, `${w.replace(/y$/, "i")}ly`, ...(FORMS[w]?.split(" ") ?? [])];
};
const known = new Set(SMALL);
const learn = (words: Iterable<string>) => {
  for (const w of words) for (const f of [...forms(w.toLowerCase()), ...w.toLowerCase().split(/[\s-]+/).flatMap(forms)]) known.add(f);
};
const extrasOf = (p: LessonParts | undefined) => (p ? [...(p.words.talk ?? []), ...(p.words.hear ?? []), ...p.words.read] : []);
const bankOf = (c: Course) => (c.wordBank ?? []).flatMap((t) => t.words.map((w) => w.word));
for (const c of below) learn([...study(c).flatMap(({ l }) => own(l).map((w) => w.word)), ...bankOf(c)]);
const bank = new Set(bankOf(course).flatMap((w) => forms(w.toLowerCase())));
const later = new Set(study(course).flatMap(({ l }) => own(l).flatMap((w) => forms(w.word.toLowerCase()))));

const names = new Set<string>();
const tokens = (t: string) => t.replace(/’/g, "'").match(/[A-Za-z]+(?:-[A-Za-z]+)*/g) ?? [];
function unknown(t: string): string[] {
  // a word that is only ever written with a capital is a name
  const all = tokens(t);
  const small = new Set(all.filter((w) => w === w.toLowerCase()));
  for (const w of all) if (w !== w.toLowerCase() && !small.has(w.toLowerCase()) && !bank.has(w.toLowerCase())) names.add(w);
  return [...new Set(all.map((w) => w.toLowerCase()).filter((w) => w.length > 1 && !known.has(w)))].map((w) => `${w}${bank.has(w) ? "+" : later.has(w) ? ">" : names.has(w[0].toUpperCase() + w.slice(1)) ? "(name?)" : "!"}`);
}

const words: string[] = [];
study(course).forEach(({ l, chapter }, i) => {
  const n = String(i + 1).padStart(2, "0");
  writeFileSync(`${folder}/${n}-${l.slug}.txt`, text(l, i + 1, chapter));
  learn(own(l).map((w) => w.word));
  learn(extrasOf(LESSON_PARTS[slug]?.[l.slug]));
  const said = unknown((step(l, "dialogue")?.lines ?? []).map((x) => x.en).join(" "));
  const read = unknown((step(l, "reading")?.paragraphs ?? []).join(" "));
  words.push(`${n} ${l.slug}\n   talk: ${said.join(" ")}\n   read: ${read.join(" ")}\n   gloss: ${(step(l, "reading")?.glossary ?? []).map((g) => g.word).join(", ")}`);
});
writeFileSync(`${folder}/new-words.txt`, `${words.join("\n")}\n`);
console.log(`${words.length} lessons in ${folder}`);
