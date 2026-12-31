/*
 * What a machine can find wrong in a story as it was written (see BRIEF.md):
 *
 *   npx vite-node --config vitest.config.ts tools/stories/check.ts [slug ...]
 */
import { existsSync, readFileSync } from "node:fs";
import type { Level } from "@/content/types";
import { faultsOf, type MadeStory } from "@/lib/story-check";

const work = "tools/stories/.work";
const list = JSON.parse(readFileSync("tools/stories/list.json", "utf8")) as Record<string, { level: Level; own?: true }>;
// the slugs come after the script's own name, however vite-node was started
const asked = process.argv.filter((a) => list[a]);
let bad = 0;
for (const slug of asked.length ? asked : Object.keys(list)) {
  const file = `${work}/made/${slug}.json`;
  if (!existsSync(file)) {
    console.log(`${slug}: not written yet`);
    bad++;
    continue;
  }
  let made: MadeStory;
  try {
    made = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    console.log(`${slug}: ${(e as Error).message}`);
    bad++;
    continue;
  }
  const en = list[slug].own ? (made.en ?? []) : (JSON.parse(readFileSync(`${work}/texts/${slug}.json`, "utf8")) as string[]);
  const faults = faultsOf(slug, list[slug].level, en, made, list[slug].own === true);
  bad += faults.length;
  console.log(faults.length ? `${slug}:\n${faults.map((f) => `  - ${f}`).join("\n")}` : `${slug}: OK`);
}
process.exitCode = bad ? 1 : 0;
