import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { COURSES } from "@/content";
import type { SetPart } from "@/content/exam-sets/types";
import { storyOf } from "@/content/stories";
import { SHELF } from "@/content/stories/shelf";
import type { Exercise, LectureBlock, Level } from "@/content/types";
import type { MadeSet } from "@/lib/exam-set-check";

/*
 * What the site teaches, level by level, as text: for whoever judges what somebody who has done a level could do in an
 * exam written by somebody who never saw the site (see README.md).
 *   npx vite-node --config vitest.config.ts tools/level-exam/syllabus.ts        writes .work/lessons-<level>.txt, words-<level>.txt, stories-<level>.txt and sets-<level>.txt
 */
const out = join(dirname(fileURLToPath(import.meta.url)), ".work");
mkdirSync(out, { recursive: true });
const NAMES: Record<string, string> = { "phat-am-ipa": "sounds" };

const blockText = (b: LectureBlock): string => {
  switch (b.kind) {
    case "summary": return b.points.map((x) => `  * ${x}`).join("\n");
    case "table": return `  table: ${b.headers.join(" | ")}\n${b.rows.map((r) => `    ${r.join(" | ")}`).join("\n")}`;
    case "example": return `  example: ${b.en}`;
    case "mistake": return `  mistake: ${b.wrong} -> ${b.right}`;
    default: return "body" in b ? `  ${b.body}` : "";
  }
};
const drillText = (x: Exercise): string => `  ${x.kind}: ${"prompt" in x && x.prompt ? x.prompt : ""}${"wrong" in x ? x.wrong : ""} [${"answers" in x ? x.answers[0] : "words" in x ? x.words.join(" ") : "options" in x ? x.options[x.answer] : ""}]`;

const partText = (p: SetPart): string[] => [
  `## ${p.kind}: ${p.title}`,
  p.task,
  ...(p.kind === "listen" ? p.lines.map((l) => `  ${l.who ?? ""}: ${l.en}`) : []),
  ...(p.kind === "read" ? p.texts.flatMap((t) => [t.title ?? "", ...t.paras]) : []),
  ...(p.kind === "drill" ? (p.words ?? []).map((w) => `  ${w.en}: ${w.vi}. ${w.ex}`) : []),
  ...(p.kind === "talk" ? [...(p.pictures ?? []).map((x) => `  picture: ${x.shows}`), `  to use: ${p.hints.join(" / ")}`, `  ${p.talk} minutes, then a model: ${p.model.join(" ")}`, ...p.follow.map((f) => `  asked after: ${f.q} model: ${f.model}`)] : []),
  ...(p.kind === "discuss" ? [`  to talk about: ${p.options.join("; ")}`, ...p.turns.map((t) => `  partner: ${t.partner}\n  the learner answers aloud (${t.you}), then sees: ${t.model}`)] : []),
  ...(p.kind === "write" ? [...(p.pictures ?? []).map((x) => `  picture: ${x.shows}`), ...(p.given ?? []).flatMap((g) => [g.title ?? "", ...g.lines]), `  written, ${p.minWords} words or more: ${p.prompt}`, `  model: ${p.model}`] : []),
  ...("items" in p ? p.items.map(drillText) : []),
];
/** The sets of exam practice as they were written: they need no recording to be judged. */
const sets = JSON.parse(readFileSync("tools/exam-sets/list.json", "utf8")) as Record<string, { level: Level; after: number }>;
for (const level of new Set(Object.values(sets).map((s) => s.level))) {
  const told = Object.entries(sets).filter(([slug, s]) => s.level === level && existsSync(`tools/exam-sets/.work/made/${slug}.json`)).map(([slug, { after }]) => {
    const s = JSON.parse(readFileSync(`tools/exam-sets/.work/made/${slug}.json`, "utf8")) as MadeSet;
    return [`# ${s.vi} (${slug}), after lesson ${after}`, `how: ${s.how.title}`, ...s.how.blocks.map(blockText), ...s.parts.flatMap(partText)].join("\n");
  });
  writeFileSync(join(out, `sets-${level}.txt`), told.join("\n\n") + "\n");
}

for (const c of COURSES.filter((x) => x.status === "open")) {
  const name = NAMES[c.slug] ?? c.level;
  const words = new Set<string>();
  const lines: string[] = [`# ${c.title} (${c.slug})`];
  for (const m of c.modules) {
    lines.push(`\n## ${m.id} ${m.title}`);
    for (const l of m.lessons) {
      if (l.review || l.final) {
        lines.push(`- [${l.review ? "review" : "final test"}] ${l.slug}`);
        continue;
      }
      lines.push(`\n### ${l.slug}: ${l.title}`);
      for (const s of l.steps) {
        if (s.type === "lecture") lines.push(`lecture: ${s.title}`, ...s.blocks.filter((b) => b.kind === "summary").map(blockText), ...s.blocks.flatMap((b) => (b.kind === "table" ? [`  table: ${b.headers.join(" | ")}`] : [])));
        if (s.type === "vocab") {
          s.words.forEach((w) => words.add(w.word));
          lines.push(`words: ${s.words.map((w) => w.word).join(", ")}`);
        }
        if (s.type === "dialogue") lines.push(`dialogue: ${s.title}`);
        if (s.type === "reading") lines.push(`reading: ${s.title}`);
        if (s.type === "task") lines.push(`writing: ${s.prompt}`);
        if (s.type === "speaking" && s.free) lines.push(`free speaking: ${s.free.question}`);
      }
      if (l.extras) lines.push(`more words: ${l.extras.join(", ")}`);
    }
  }
  const bank = c.wordBank ?? [];
  bank.forEach((t) => t.words.forEach((w) => words.add(w.word)));
  writeFileSync(join(out, `lessons-${name}.txt`), lines.join("\n") + "\n");
  writeFileSync(join(out, `words-${name}.txt`), `${bank.map((t) => `## ${t.title}\n${t.words.map((w) => w.word).join(", ")}`).join("\n\n")}\n\n# all ${words.size}\n${[...words].sort().join(", ")}\n`);
  const stories = SHELF.filter((s) => s.level === c.level && c.goal === "lo-trinh").map((s) => storyOf(s.slug));
  if (stories.length === 0) continue;
  const told = stories.map((s) =>
    [
      `# ${s.title} (${s.slug}), ${Math.round(s.seconds / 60)} minutes of sound`,
      "## text",
      ...s.paras.map((p) => p.en),
      "## words to keep",
      ...s.words.map((w) => `${w.en}: ${w.vi}`),
      "## explained by a tap",
      Object.entries(s.gloss).map(([en, vi]) => `${en}: ${vi}`).join("; "),
      "## questions, in English",
      ...s.asks.map((a) => `${a.q} [${a.options.map((o, i) => (i === a.answer ? `*${o}` : o)).join(" / ")}]`),
      `## the new point: ${s.point.title}`,
      ...s.point.blocks.map(blockText),
      "## practice of it",
      ...s.drill.map(drillText),
      "## told again, said for one or two minutes, then written",
      s.retell.prompt,
      `model: ${s.retell.model}`,
    ].join("\n"),
  );
  writeFileSync(join(out, `stories-${name}.txt`), told.join("\n\n") + "\n");
}
