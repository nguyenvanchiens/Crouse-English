import type { DiscussPart, DrillPart, ExamSet, ListenPart, ReadPart, SetPart, TalkPart, WritePart } from "@/content/exam-sets/types";
import type { Exercise, Level } from "@/content/types";
import { groupsOf, isSheetItem, onButtons } from "./answer-sheet";
import { slipsIn } from "./slips";
import { unknownIn } from "./story-gloss";

/*
 * What a machine can find wrong in a set of exam practice: used while it is written (tools/exam-sets/check.ts) and by
 * the tests, over those the site has.
 */

export type MadeSet = Omit<ExamSet, "slug" | "level">;

export const VOICES = ["bf_emma", "bf_isabella", "bm_george", "bm_fable", "af_heart", "af_bella", "am_michael", "am_fenrir"];
/** the words a model talk has for each minute it is to last: slowly, with pauses */
const SPOKEN: Record<Level, number> = { A1: 60, A2: 70, B1: 85, B2: 100, C1: 110 };

const count = (s: string) => s.split(/\s+/).filter(Boolean).length;
const plain = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();

function itemFaults(prefix: string, items: Exercise[]): string[] {
  const out: string[] = [];
  for (const [i, d] of items.entries()) {
    const id = `${prefix}-${i + 1}`;
    if (d.id !== id) out.push(`${id}: its id is ${d.id}`);
    if (!("explain" in d) || !d.explain) out.push(`${id}: no explain`);
    if (d.kind === "multiple-choice") {
      if (d.options.length < 2 || d.options.length > 8) out.push(`${id}: ${d.options.length} options`);
      if (new Set(d.options.map(plain)).size !== d.options.length) out.push(`${id}: two options are the same`);
      if (!(Number.isInteger(d.answer) && d.answer >= 0 && d.answer < d.options.length)) out.push(`${id}: no option ${d.answer}`);
    } else if (d.kind === "fill-blank") {
      if (d.prompt.split("___").length !== 2) out.push(`${id}: not exactly one ___`);
      if (!d.answers?.length) out.push(`${id}: no answers`);
      if (d.prompt.includes("→") && !d.meaning?.en) out.push(`${id}: a sentence said in another way needs "meaning"`);
    } else if (d.kind === "reorder") {
      const same = (w: string[]) => JSON.stringify(w.map(plain).sort());
      for (const other of d.also ?? []) if (same(other) !== same(d.words)) out.push(`${id}: "also" has other words`);
    } else if (d.kind === "correct") {
      if (d.answers.some((a) => plain(a) === plain(d.wrong))) out.push(`${id}: the wrong sentence is among the answers`);
    } else out.push(`${id}: a kind of exercise that is not for here`);
  }
  // the same options for every question, as when people are matched: they stand in one order
  const lists = items.flatMap((d) => (d.kind === "multiple-choice" ? [d] : []));
  for (const d of lists) if (lists.filter((x) => x.options.join("|") === d.options.join("|")).length > 1 && !d.inOrder) out.push(`${d.id}: shares its options with another, and has no "inOrder": true`);
  return out;
}

/** The sound English of a part, in which a slip is a fault, or the checker's own. */
function* englishOf(p: SetPart): Generator<string> {
  for (const d of "items" in p ? p.items : []) {
    if (d.kind === "correct") yield* d.answers;
    if (d.kind === "fill-blank") for (const a of d.answers) yield (d.prompt.split("→").at(-1) ?? "").replace(/\s*\([^)]*\)\s*$/, "").replace("___", a);
    if (d.kind === "reorder") yield d.words.join(" ");
  }
  if (p.kind === "listen") for (const l of p.lines) yield l.en;
  if (p.kind === "read") for (const t of p.texts) yield* t.paras;
  if (p.kind === "drill") for (const w of p.words ?? []) yield w.ex;
  if (p.kind === "talk") yield* [...p.model, ...p.follow.flatMap((f) => [f.q, f.model])];
  if (p.kind === "discuss") for (const t of p.turns) yield* [t.partner, t.model];
  if (p.kind === "write") yield* [p.model, ...(p.given ?? []).flatMap((g) => g.lines)];
}

const partFaults: { [K in SetPart["kind"]]: (p: Extract<SetPart, { kind: K }>, level: Level, where: string) => string[] } = {
  listen: (p: ListenPart, _level, where) => [
    ...p.lines.flatMap((l, i) => [...(VOICES.includes(l.voice) ? [] : [`${where}.lines[${i}]: no voice "${l.voice}"`]), ...(l.en && l.vi ? [] : [`${where}.lines[${i}]: en or vi is empty`]), ...(count(l.en) > 75 ? [`${where}.lines[${i}]: ${count(l.en)} words in one line, cut it into lines of the same speaker`] : [])]),
    ...(p.items.length < 3 ? [`${where}: fewer than 3 questions`] : []),
  ],
  read: (p: ReadPart, level, where) => {
    const paras = p.texts.flatMap((t) => t.paras);
    const low = paras.map((x) => x.replace(/’/g, "'").toLowerCase());
    const unknown = unknownIn(level, paras, p.gloss);
    return [
      ...Object.keys(p.gloss).filter((k) => !low.some((x) => x.includes(k.toLowerCase()))).map((k) => `${where}.gloss "${k}": not in the text`),
      ...(unknown.length > 0 ? [`${where}: words nobody explains, for "gloss": ${unknown.slice(0, 40).join(", ")}`] : []),
      ...(p.items.length < 4 ? [`${where}: fewer than 4 questions`] : []),
    ];
  },
  drill: (p: DrillPart, _level, where) => [
    ...(p.items.length < 6 ? [`${where}: fewer than 6 exercises`] : []),
    ...(p.words ?? []).flatMap((w) => (w.en && w.vi && w.ex ? [] : [`${where}.words "${w.en}": something is empty`])),
  ],
  talk: (p: TalkPart, level, where) => {
    const words = count(p.model.join(" "));
    const want = p.talk * SPOKEN[level];
    return [
      ...(words < want || words > want * 1.45 ? [`${where}.model: ${words} words, not ${want} to ${Math.round(want * 1.45)}`] : []),
      ...(p.pictures && p.pictures.length > 3 ? [`${where}: ${p.pictures.length} pictures`] : []),
      ...(p.hints.length < 3 || p.checklist.length < 3 ? [`${where}: fewer than 3 hints or criteria`] : []),
      ...(p.follow.length < 1 ? [`${where}: no question afterwards`] : []),
    ];
  },
  discuss: (p: DiscussPart, _level, where) => [
    ...(p.turns.length < 6 || p.turns.length > 10 ? [`${where}: ${p.turns.length} turns, not 6 to 10`] : []),
    ...(VOICES.includes(p.voice) ? [] : [`${where}: no voice "${p.voice}"`]),
    ...(p.options.length < 3 ? [`${where}: fewer than 3 things to talk about`] : []),
    ...(p.checklist.length < 3 ? [`${where}: fewer than 3 criteria`] : []),
  ],
  write: (p: WritePart, _level, where) => {
    const words = count(p.model);
    return [
      ...(p.prompt ? [] : [`${where}: no prompt`]),
      ...(words < p.minWords || words > p.minWords * 1.8 ? [`${where}.model: ${words} words, not ${p.minWords} to ${Math.round(p.minWords * 1.8)}`] : []),
      ...(p.hints.length < 3 || p.checklist.length < 3 ? [`${where}: fewer than 3 hints or criteria`] : []),
      ...(p.pictures && p.pictures.length > 3 ? [`${where}: ${p.pictures.length} pictures`] : []),
    ];
  },
};

export function setFaults(slug: string, level: Level, m: MadeSet): string[] {
  const missing = ["vi", "lead", "how", "parts"].filter((k) => !(m as unknown as Record<string, unknown>)[k]);
  if (missing.length) return [`missing: ${missing.join(", ")}`];
  const out: string[] = [];
  const { blocks } = m.how;
  if (blocks.length < 3 || blocks.length > 9) out.push(`${blocks.length} blocks in how, not 3 to 9`);
  if (blocks.at(-1)?.kind !== "summary") out.push("how: does not end with a summary");
  for (const b of blocks) if (b.kind === "table" && (b.headers.length > 3 || b.rows.some((r) => r.length !== b.headers.length))) out.push("how: a table with too many or uneven columns");
  if (m.parts.length < 1 || m.parts.length > 5) out.push(`${m.parts.length} parts, not 1 to 5`);
  for (const [i, p] of m.parts.entries()) {
    const where = `parts[${i}]`;
    if (!p.title || !p.task) out.push(`${where}: no title or task`);
    // letters stand on the page only before a list that questions share
    const choices = "items" in p ? p.items.flatMap((d) => (d.kind === "multiple-choice" ? [d] : [])) : [];
    const lettered = choices.some((d) => d.options.some((o) => /\bA\b/.test(o))) || groupsOf(choices.filter(isSheetItem)).some((g) => g.list && !onButtons(g.list));
    if (/\(A[,–-]/.test(p.task) && choices.length > 0 && !lettered) out.push(`${where}: the task names letters, and its options have none`);
    out.push(...(partFaults[p.kind] as (p: SetPart, level: Level, where: string) => string[])(p, level, where));
    if ("items" in p) out.push(...itemFaults(`${slug}-${i + 1}`, p.items));
    for (const s of englishOf(p)) for (const x of slipsIn(s)) out.push(`${where}: "${x.was}" may be a mistake (${x.rule}): ${s.slice(0, 90)}`);
  }
  const all = JSON.stringify(m);
  if (/\p{Extended_Pictographic}/u.test(all.replace(/[→↔]/g, "")) || all.includes(" · ")) out.push('an emoji or " · "');
  return out;
}
