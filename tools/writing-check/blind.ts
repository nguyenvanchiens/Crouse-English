/*
 * How much of what is wrong in learners' texts the checker of lib/slips finds, on texts it was not made with.
 *
 *   npx vite-node --config vitest.config.ts tools/writing-check/blind.ts <file> [show]
 *
 * <file>: texts/second.json (the rules were never fitted to it) or texts/first.json (they were, after its first measure);
 * both were written for this by an AI in the manner of Vietnamese learners. A mistake is found when a slip touches its place;
 * a slip that touches none is a false alarm, and so is any slip in the corrected text.
 */
import { readFileSync } from "node:fs";
import { slipsIn } from "@/lib/slips";

interface Text { level: string; text: string; right: string; mistakes: { was: string; better: string; kind: string }[] }
const texts = JSON.parse(readFileSync(process.argv[2], "utf8")) as Text[];
const show = process.argv[3] === "show";
const by = new Map<string, { of: number; found: number; false: number; texts: number; any: number }>();
const row = (k: string) => by.get(k) ?? by.set(k, { of: 0, found: 0, false: 0, texts: 0, any: 0 }).get(k)!;
let inRight = 0;
for (const t of texts) {
  const text = t.text.normalize("NFC");
  const slips = slipsIn(text);
  const places = t.mistakes.map((m) => ({ ...m, from: text.indexOf(m.was), to: text.indexOf(m.was) + m.was.length }));
  const hit = (m: { from: number; to: number }) => slips.some((s) => s.from < m.to && m.from < s.to);
  for (const m of places) {
    for (const k of [t.level, `kind ${m.kind}`, "all"]) {
      row(k).of++;
      if (hit(m)) row(k).found++;
    }
    if (show && !hit(m)) console.log(`${t.level} missed [${m.kind}] ${m.was} -> ${m.better}`);
  }
  for (const k of [t.level, "all"]) {
    row(k).texts++;
    if (slips.length) row(k).any++;
  }
  for (const s of slips.filter((x) => !places.some((m) => x.from < m.to && m.from < x.to))) {
    row(t.level).false++;
    row("all").false++;
    console.log(`${t.level} FALSE? ${s.rule}: "${s.was}" -> ${s.better}   in: ${text.slice(Math.max(0, s.from - 30), s.to + 30).replace(/\n/g, " ")}`);
  }
  for (const s of slipsIn(t.right)) {
    inRight++;
    console.log(`${t.level} IN RIGHT TEXT ${s.rule}: "${s.was}" -> ${s.better}   in: ${t.right.slice(Math.max(0, s.from - 30), s.to + 30).replace(/\n/g, " ")}`);
  }
}
console.table(Object.fromEntries([...by].map(([k, v]) => [k, { mistakes: v.of, found: v.found, "%": Math.round((100 * v.found) / v.of), "false alarms": v.false || "", texts: v.texts || "", "with a slip shown": v.any || "" }])));
console.log(`${inRight} slips shown in the corrected texts`);
