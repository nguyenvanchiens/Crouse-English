/*
 * Puts the exam practice together for the site: what was written (.work/made) and its recordings (.work/cut, .work/times),
 * as src/content/exam-sets/data/<slug>.json, the shelf, and public/du-lieu/luyen-thi/<slug>-<part>.<hash>.mp3.
 *
 *   npx vite-node --config vitest.config.ts tools/exam-sets/build.ts
 *
 * A set that is not whole yet, or has a fault, is left out and named.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { ExamSet, SetPart } from "@/content/exam-sets/types";
import type { Level } from "@/content/types";
import { setFaults, type MadeSet } from "@/lib/exam-set-check";
import { saidIn, setMinutes, setSound } from "@/lib/exam-set-page";
import type { SetCard } from "@/lib/stories";

const work = "tools/exam-sets/.work";
const sounds = "public/du-lieu/luyen-thi";
const data = "src/content/exam-sets/data";
const read = <T,>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
const list = read<Record<string, { level: Level; after: number; skill: SetCard["skill"] }>>("tools/exam-sets/list.json");

/** A part with where its recording is and when each line begins; why not, when it has none that fits. */
function heard(slug: string, part: SetPart, i: number): SetPart | string {
  const said = saidIn(part);
  if (said.length === 0) return part;
  const [cut, times] = [`${work}/cut/${slug}-${i + 1}.mp3`, `${work}/times/${slug}-${i + 1}.json`];
  if (!existsSync(cut) || !existsSync(times)) return `part ${i + 1} is not recorded`;
  const { at, seconds, said: then } = read<{ at: number[]; seconds: number; said: string[] }>(times);
  if (JSON.stringify(then) !== JSON.stringify(said)) return `part ${i + 1} has changed since it was recorded (say.py)`;
  const mp3 = readFileSync(cut);
  const hash = createHash("sha256").update(mp3).digest("hex").slice(0, 8);
  const file = setSound(slug, i, hash).split("/").at(-1)!;
  copyFileSync(cut, `${sounds}/${file}`);
  used.add(file);
  return { ...part, sound: { hash, bytes: mp3.length, seconds, at } } as SetPart;
}

mkdirSync(data, { recursive: true });
mkdirSync(sounds, { recursive: true });
const used = new Set<string>();
const shelf: SetCard[] = [];
for (const [slug, { level, after, skill }] of Object.entries(list)) {
  const file = `${work}/made/${slug}.json`;
  if (!existsSync(file)) {
    console.log(`${slug}: not written yet`);
    continue;
  }
  const made = read<MadeSet>(file);
  const parts = made.parts.map((p, i) => heard(slug, p, i));
  const faults = [...setFaults(slug, level, made), ...parts.filter((p) => typeof p === "string")];
  if (faults.length) {
    console.log(`${slug}: ${faults.join("; ")}`);
    continue;
  }
  const set: ExamSet = { slug, level, vi: made.vi, lead: made.lead, how: made.how, parts: parts as SetPart[] };
  writeFileSync(`${data}/${slug}.json`, `${JSON.stringify(set, null, 1)}\n`);
  shelf.push({ slug, level, after, vi: set.vi, lead: set.lead, skill, minutes: setMinutes(set) });
}
for (const f of readdirSync(sounds)) if (!used.has(f)) rmSync(`${sounds}/${f}`);
for (const f of readdirSync(data)) if (!shelf.some((s) => `${s.slug}.json` === f)) rmSync(`${data}/${f}`);
const order = ["A1", "A2", "B1", "B2", "C1"];
shelf.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level) || a.after - b.after);
writeFileSync(
  "src/content/exam-sets/shelf.ts",
  `import type { SetCard } from "@/lib/stories";\n\n/** Every set of exam practice, in the order they come on the way. Made by tools/exam-sets/build.ts. */\nexport const EXAM_SETS: readonly SetCard[] = [\n${shelf.map((s) => `  ${JSON.stringify(s)},`).join("\n")}\n];\n`,
);
console.log(`${shelf.length} of ${Object.keys(list).length} sets, ${shelf.reduce((n, s) => n + s.minutes, 0)} minutes`);
