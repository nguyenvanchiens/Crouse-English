/*
 * Puts the stories together for the site: what was written (.work/made), the English (.work/texts), when each paragraph
 * is read (.work/times) and the recording, as src/content/stories/data/<slug>.json, the shelf, and
 * public/du-lieu/truyen/<slug>.<hash>.mp3.
 *
 *   npx vite-node --config vitest.config.ts tools/stories/build.ts
 *
 * A story that is not whole yet, or has a fault (check.ts), is left out and named.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import type { Story, StorySource } from "@/content/stories/types";
import type { Level } from "@/content/types";
import type { StoryCard } from "@/lib/stories";
import { faultsOf, type MadeStory } from "@/lib/story-check";

interface Entry { level: Level; after: number; own?: true; voa?: string; by?: string; reader?: string; url?: string }
const work = "tools/stories/.work";
const sounds = "public/du-lieu/truyen";
const read = <T,>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
const list = read<Record<string, Entry>>("tools/stories/list.json");
const pages = Object.keys(read<Record<string, unknown>>(`${work}/raw/voa.json`));

mkdirSync("src/content/stories/data", { recursive: true });
mkdirSync(sounds, { recursive: true });
const shelf: StoryCard[] = [];
const used = new Set<string>();
for (const [slug, e] of Object.entries(list)) {
  const [made, cut, times] = [`${work}/made/${slug}.json`, `${work}/cut/${slug}.mp3`, `${work}/times/${slug}.json`];
  const missing = [made, cut, times].filter((f) => !existsSync(f));
  if (missing.length) {
    console.log(`${slug}: no ${missing.join(", ")}`);
    continue;
  }
  const m = read<MadeStory>(made);
  const en = e.own ? m.en! : read<string[]>(`${work}/texts/${slug}.json`);
  const faults = faultsOf(slug, e.level, en, m, e.own === true);
  if (faults.length) {
    console.log(`${slug}: ${faults.join("; ")}`);
    continue;
  }
  const { at, seconds, said } = read<{ at: number[]; seconds: number; said?: string[] }>(times);
  if (said && JSON.stringify(said) !== JSON.stringify(en)) {
    console.log(`${slug}: its text has changed since it was recorded (say.py)`);
    continue;
  }
  if (at.length !== en.length) {
    console.log(`${slug}: ${at.length} times for ${en.length} paragraphs`);
    continue;
  }
  const mp3 = readFileSync(cut);
  const sound = createHash("sha256").update(mp3).digest("hex").slice(0, 8);
  copyFileSync(cut, `${sounds}/${slug}.${sound}.mp3`);
  used.add(`${slug}.${sound}.mp3`);
  const by = m.by ?? e.by;
  const source: StorySource = e.own
    ? { kind: "own" }
    : e.voa
      ? { kind: "voa", url: `https://learningenglish.voanews.com${pages.find((p) => p.endsWith(`/${e.voa}.html`))}`, ...(by ? { by } : {}) }
      : { kind: "original", by: by!, reader: e.reader ?? "", url: e.url! };
  const { title, vi, lead, gloss, asks, words, point, drill, retell } = m;
  const story: Story = { slug, level: e.level, title, vi, lead, source, paras: en.map((p, i) => ({ en: p, vi: m.paras[i] })), at, seconds, sound, bytes: mp3.length, gloss, asks, words, point, drill, retell };
  writeFileSync(`src/content/stories/data/${slug}.json`, `${JSON.stringify(story, null, 1)}\n`);
  shelf.push({ slug, level: e.level, after: e.after, title, vi, lead, ...(by ? { by } : {}), voice: source.kind, words: en.join(" ").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length, seconds });
}
for (const f of readdirSync(sounds)) if (!used.has(f)) rmSync(`${sounds}/${f}`);
for (const f of readdirSync("src/content/stories/data")) if (!shelf.some((s) => `${s.slug}.json` === f)) rmSync(`src/content/stories/data/${f}`);
writeFileSync(
  "src/content/stories/shelf.ts",
  `import type { StoryCard } from "@/lib/stories";\n\n/** Every story, in the order they come on the way. Made by tools/stories/build.ts. */\nexport const SHELF: readonly StoryCard[] = [\n${shelf.map((s) => `  ${JSON.stringify(s)},`).join("\n")}\n];\n`,
);
console.log(`${shelf.length} of ${Object.keys(list).length} stories, ${shelf.reduce((n, s) => n + s.words, 0)} words, ${Math.round(shelf.reduce((n, s) => n + s.seconds, 0) / 60)} minutes`);
