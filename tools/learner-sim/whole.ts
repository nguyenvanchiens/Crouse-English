import { fork } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, stop } from "esbuild";
import { WAYS, type Life } from "./whole-life";

/*
 * Somebody who knows no English goes the whole way, from the first session of A1 to the test of C1, on the site's own
 * code: how many days and hours it takes, what they hear, read, say and write, and how many words they know at the end
 * of each level.
 *   npx vite-node --config vitest.config.ts tools/learner-sim/whole.ts                 every way of learning
 *   SITE=folder …                                                                   on the code of another copy of this repo
 *   OUT=folder npx vite-node … whole.ts "2 sessions"                                    one of them; its words are kept in the folder
 */
const here = dirname(fileURLToPath(import.meta.url));
const only = process.argv.slice(2);
const ways = Object.keys(WAYS).filter((w) => only.length === 0 || only.some((x) => w.includes(x)));
const DAYS = Number(process.env.DAYS ?? 3000);

const folder = mkdtempSync(join(tmpdir(), "whole-"));
const file = join(folder, "life.mjs");
await build({ entryPoints: [join(here, "whole-life.ts")], bundle: true, platform: "node", format: "esm", outfile: file, alias: { "@": resolve(process.env.SITE ?? join(here, "../.."), "src") }, logLevel: "warning" });
await stop();
const began = Date.now();
const lives = await Promise.all(
  ways.map(
    (way, i) =>
      new Promise<Life>((done, failed) => {
        const child = fork(file);
        let life: Life | null = null;
        child.on("message", (m: Life | "ready") => {
          if (m === "ready") return void child.send({ way, seed: 4001 + 7919 * i, days: DAYS });
          life = m;
          child.disconnect();
        });
        child.on("exit", (code) => (life ? done(life) : failed(new Error(`${way}: ended with ${code}`))));
      }),
  ),
).finally(() => rmSync(folder, { recursive: true, force: true }));

for (const life of lives) {
  console.log(`\n${life.way}${life.end.done ? "" : `  (NOT at the end after ${life.end.day} days)`}`);
  const row = (s: Life["stages"][number] | Life["end"]) => ({
    day: s.day,
    months: Math.round(s.day / 30.4),
    sessions: s.sessions,
    stories: s.stories,
    sets: s.sets,
    hours: s.hours,
    "words met": s.met,
    "known that day": s.known.length,
    "heard, minutes": Math.round(s.did.heardSeconds / 60),
    "heard, words": s.did.heard,
    "read, words": s.did.read,
    "said, words": s.did.said,
    "written, words": s.did.wrote,
    ...("tries" in s ? { "tests taken": s.tries } : {}),
  });
  console.table(Object.fromEntries([...life.stages.map((s) => [s.course, row(s)] as const), ["the end", row(life.end)]]));
}
if (process.env.OUT) for (const life of lives) writeFileSync(join(process.env.OUT, `${life.way.replace(/[^a-z0-9]+/gi, "-")}.json`), JSON.stringify(life, null, 1));
console.log(`\n${lives.length} lives in ${Math.round((Date.now() - began) / 1000)} s`);
