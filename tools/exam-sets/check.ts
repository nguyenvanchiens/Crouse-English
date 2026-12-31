/*
 * Looks for what a machine can find wrong in the sets of exam practice while they are written.
 *   npx vite-node --config vitest.config.ts tools/exam-sets/check.ts [slug ...]
 */
import { existsSync, readFileSync } from "node:fs";
import type { Level } from "@/content/types";
import { setFaults, type MadeSet } from "@/lib/exam-set-check";

const list = JSON.parse(readFileSync("tools/exam-sets/list.json", "utf8")) as Record<string, { level: Level }>;
const asked = process.argv.slice(2);
for (const slug of asked.length ? asked : Object.keys(list)) {
  const file = `tools/exam-sets/.work/made/${slug}.json`;
  if (!list[slug]) console.log(`${slug}: not in list.json`);
  else if (!existsSync(file)) console.log(`${slug}: not written yet`);
  else {
    try {
      const faults = setFaults(slug, list[slug].level, JSON.parse(readFileSync(file, "utf8")) as MadeSet);
      console.log(faults.length ? `${slug}\n${faults.map((f) => `  - ${f}`).join("\n")}` : `${slug}: OK`);
    } catch (e) {
      console.log(`${slug}: ${String(e).slice(0, 300)}`);
    }
  }
}
