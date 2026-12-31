/*
 * The words of each story that a tap would not explain yet, for its glossary to say:
 *
 *   npx vite-node --config vitest.config.ts tools/stories/unknown.ts
 *
 * Reads .work/texts, writes .work/unknown/<slug>.json.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { unknownIn } from "@/lib/story-gloss";
import type { Level } from "@/content/types";

const work = "tools/stories/.work";
const list = JSON.parse(readFileSync("tools/stories/list.json", "utf8")) as Record<string, { level: Level }>;
mkdirSync(`${work}/unknown`, { recursive: true });
for (const file of readdirSync(`${work}/texts`)) {
  const slug = file.replace(".json", "");
  const paras = JSON.parse(readFileSync(`${work}/texts/${file}`, "utf8")) as string[];
  const unknown = unknownIn(list[slug].level, paras, {});
  writeFileSync(`${work}/unknown/${slug}.json`, JSON.stringify(unknown));
  const words = paras.join(" ").split(/\s+/).length;
  console.log(`${slug.padEnd(36)} ${words} words, ${unknown.length} to explain: ${unknown.slice(0, 14).join(", ")}`);
}
