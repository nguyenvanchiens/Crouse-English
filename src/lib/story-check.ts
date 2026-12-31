import type { StoryAsk } from "@/content/stories/types";
import type { Exercise, LectureBlock, Level, TaskStep } from "@/content/types";
import { slipsIn } from "./slips";
import { unknownIn } from "./story-gloss";

/*
 * What a machine can find wrong in a story: used while it is written (tools/stories/check.ts) and by the tests, over
 * the stories the site has.
 */

/** A story as its writer leaves it, without its English text (but for one of the course's own) and its recording. */
export interface MadeStory {
  title: string;
  vi: string;
  lead: string;
  by?: string;
  en?: string[];
  paras: string[];
  gloss: Record<string, string>;
  asks: StoryAsk[];
  words: { en: string; vi: string; ex: string }[];
  point: { title: string; blocks: LectureBlock[] };
  drill: Exercise[];
  retell: Omit<TaskStep, "type">;
}

const ASKS: Record<Level, number> = { A1: 5, A2: 6, B1: 6, B2: 7, C1: 7 };
const RETELL: Record<Level, number> = { A1: 25, A2: 45, B1: 70, B2: 110, C1: 150 };
const LENGTH: Partial<Record<Level, [number, number]>> = { A1: [150, 280], A2: [310, 490] };
const NEW: Partial<Record<Level, number>> = { A1: 12, A2: 20 };

const count = (s: string) => s.split(/\s+/).filter(Boolean).length;
const plain = (s: string) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();

/** Every text of a story in Vietnamese or for the learner to read, with where it stands. */
function* textsOf(m: MadeStory): Generator<[string, string]> {
  yield ["title", m.title];
  yield ["vi", m.vi];
  yield ["lead", m.lead];
  for (const [i, p] of m.paras.entries()) yield [`paras[${i}]`, p];
  for (const [k, v] of Object.entries(m.gloss)) yield [`gloss "${k}"`, v];
  for (const [i, a] of m.asks.entries()) for (const s of [a.q, ...a.options, a.explain]) yield [`asks[${i}]`, s];
  for (const [i, w] of m.words.entries()) for (const s of [w.en, w.vi]) yield [`words[${i}]`, s];
  yield ["point.title", m.point.title];
  for (const [i, b] of m.point.blocks.entries()) for (const s of Object.values(b).flat(2)) yield [`point.blocks[${i}]`, String(s)];
  for (const d of m.drill) for (const s of Object.values(d).flat(2)) yield [d.id, String(s)];
  for (const s of [m.retell.prompt, m.retell.model, ...m.retell.hints, ...m.retell.checklist]) yield ["retell", s];
}

/** The English that is said to be right: a slip in it is a fault, or the checker's own. */
function* englishOf(m: MadeStory): Generator<[string, string]> {
  for (const [i, a] of m.asks.entries()) yield [`asks[${i}].q`, a.q];
  for (const b of m.point.blocks) {
    if (b.kind === "example") yield ["point example", b.en];
    if (b.kind === "mistake") yield ["point mistake.right", b.right];
  }
  for (const d of m.drill) {
    if (d.kind === "correct") for (const a of d.answers) yield [d.id, a];
    if (d.kind === "fill-blank") for (const a of d.answers) yield [d.id, d.prompt.replace(/\s*\([^)]*\)\s*$/, "").replace("___", a)];
    if (d.kind === "reorder") for (const w of [d.words, ...(d.also ?? [])]) yield [d.id, w.join(" ")];
  }
  yield ["retell.model", m.retell.model];
}

const choices = (where: string, options: string[], answer: number, want: readonly number[]): string[] => [
  ...(want.includes(options.length) ? [] : [`${where}: ${options.length} options`]),
  ...(new Set(options.map(plain)).size === options.length ? [] : [`${where}: two options are the same`]),
  ...(Number.isInteger(answer) && answer >= 0 && answer < options.length ? [] : [`${where}: no option ${answer}`]),
];

function drillFaults(slug: string, drill: Exercise[]): string[] {
  const out: string[] = [];
  if (drill.length !== 8) out.push(`${drill.length} exercises in drill, not 8`);
  if (new Set(drill.map((d) => d.kind)).size < 3) out.push("drill: fewer than three kinds of exercise");
  for (const [i, d] of drill.entries()) {
    if (d.id !== `t-${slug}-${i + 1}`) out.push(`drill[${i}]: its id is not t-${slug}-${i + 1}`);
    if (!d.explain) out.push(`${d.id}: no explain`);
    if (d.kind === "multiple-choice") out.push(...choices(d.id, d.options, d.answer, [3, 4]));
    else if (d.kind === "fill-blank") {
      if (d.prompt.split("___").length !== 2) out.push(`${d.id}: not exactly one ___`);
      if (!d.answers?.length) out.push(`${d.id}: no answers`);
    } else if (d.kind === "reorder") {
      const same = (w: string[]) => JSON.stringify(w.map(plain).sort());
      if (d.words.length < 4) out.push(`${d.id}: too few words to put in order`);
      for (const other of d.also ?? []) if (same(other) !== same(d.words)) out.push(`${d.id}: "also" has other words`);
    } else if (d.kind === "correct") {
      if (d.answers.some((a) => plain(a) === plain(d.wrong))) out.push(`${d.id}: the wrong sentence is among the answers`);
    } else out.push(`drill[${i}]: a kind of exercise that is not for here`);
  }
  return out;
}

export function faultsOf(slug: string, level: Level, en: readonly string[], m: MadeStory, own: boolean): string[] {
  const out: string[] = [];
  const missing = ["title", "vi", "lead", "paras", "gloss", "asks", "words", "point", "drill", "retell"].filter((k) => !(m as unknown as Record<string, unknown>)[k]);
  if (missing.length) return [`missing: ${missing.join(", ")}`];
  if (m.paras.length !== en.length) out.push(`${m.paras.length} paragraphs in Vietnamese for ${en.length} in English`);
  for (const [i, p] of m.paras.entries()) if (en[i] && count(p) < 0.5 * count(en[i]) && count(en[i]) > 12) out.push(`paras[${i}]: much shorter than the English`);

  const whole = ` ${plain(en.join(" "))} `;
  // cut as a tap cuts it: a phrase is unbroken by a comma
  const pieces = en.map((p) => p.replace(/’/g, "'").toLowerCase());
  for (const key of Object.keys(m.gloss)) if (!pieces.some((p) => p.includes(key.toLowerCase()))) out.push(`gloss "${key}": not in the text`);
  const unknown = unknownIn(level, en, m.gloss);
  if (unknown.length > (own ? 0 : 2)) out.push(`words nobody explains: ${unknown.slice(0, 40).join(", ")}`);

  if (m.asks.length !== ASKS[level]) out.push(`${m.asks.length} questions, not ${ASKS[level]}`);
  for (const [i, a] of m.asks.entries()) {
    out.push(...choices(`asks[${i}]`, a.options, a.answer, level === "B2" || level === "C1" ? [4] : [3]));
    if (!(a.para >= 0 && a.para < en.length)) out.push(`asks[${i}]: no paragraph ${a.para}`);
    if (!a.explain) out.push(`asks[${i}]: no explain`);
  }
  if (new Set(m.asks.map((a) => a.answer)).size < 3) out.push("asks: the right answers stand in fewer than three places");

  if (m.words.length < 6 || m.words.length > 8) out.push(`${m.words.length} words to keep, not 6 to 8`);
  for (const w of m.words) if (!whole.includes(` ${plain(w.ex)} `)) out.push(`words "${w.en}": its sentence is not in the text`);

  const { blocks } = m.point;
  if (blocks.length < 5 || blocks.length > 9) out.push(`${blocks.length} blocks in point, not 5 to 8`);
  if (blocks.at(-1)?.kind !== "summary") out.push("point: does not end with a summary");
  for (const b of blocks) if (b.kind === "table" && (b.headers.length > 3 || b.rows.some((r) => r.length !== b.headers.length))) out.push("point: a table with too many or uneven columns");
  out.push(...drillFaults(slug, m.drill));

  const long = count(m.retell.model);
  if (m.retell.minWords !== RETELL[level]) out.push(`retell.minWords is ${m.retell.minWords}, not ${RETELL[level]}`);
  if (long <= RETELL[level]) out.push(`retell.model has ${long} words, not more than ${RETELL[level]}`);
  if (m.retell.hints.length < 3 || m.retell.checklist.length < 3) out.push("retell: fewer than 3 hints or criteria");

  if (own) {
    const [from, to] = LENGTH[level] ?? [0, Infinity];
    const words = count(en.join(" "));
    if (words < from || words > to) out.push(`${words} words, not ${from} to ${to}`);
    const news = unknownIn(level, en, {});
    if (news.length > (NEW[level] ?? Infinity)) out.push(`${news.length} words from outside the level: ${news.join(", ")}`);
    for (const [i, p] of en.entries()) for (const s of slipsIn(p)) out.push(`en[${i}]: "${s.was}" may be a mistake (${s.rule})`);
  }
  for (const [where, s] of textsOf(m)) {
    if (/\p{Extended_Pictographic}/u.test(s) || s.includes(" · ")) out.push(`${where}: an emoji or " · "`);
    if (!s.trim() && !where.startsWith("gloss")) out.push(`${where}: empty`);
  }
  for (const [where, s] of englishOf(m)) for (const x of slipsIn(s)) out.push(`${where}: "${x.was}" may be a mistake (${x.rule}): ${s.slice(0, 80)}`);
  return out;
}
