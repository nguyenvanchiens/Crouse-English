/*
 * Runs the checks of this folder in a browser of its own, several at once, and fails when one does.
 *
 *   node tools/browser-check/run.mjs [check] [check] ...        all of them without a name: home full-lesson ...
 *
 *   BASE=http://localhost:3300      the built site (see serve.mjs), unless given
 *
 * Those that change what the server serves (`swap`) come one by one, after the others.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

process.env.BASE ??= "http://localhost:3300";
await import("./make.mjs"); // the learners, saved as of today
const { base, launch, learners } = await import("./browser.mjs");
const { kit } = await import("./kit.mjs");
const folder = join(dirname(fileURLToPath(import.meta.url)), "checks");
const asked = process.argv.slice(2);
const names = readdirSync(folder).map((f) => f.replace(/\.js$/, "")).filter((n) => asked.length === 0 || asked.includes(n));
if (names.length === 0) throw new Error(`no such check: ${asked.join(", ")}`);
const alone = (name) => /\bswap\b/.test(readFileSync(join(folder, `${name}.js`), "utf8"));
const browser = await launch();
let failed = 0;

async function run(name) {
  const { default: check } = await import(pathToFileURL(join(folder, `${name}.js`)).href);
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const site = kit(page, { base, learners });
  page.on("console", (m) => m.type() === "error" && site.errors.push(`${m.text().slice(0, 200)} ${m.location().url}`));
  page.on("pageerror", (e) => site.errors.push(String(e).slice(0, 300)));
  const began = Date.now();
  await check(site).catch((e) => site.failures.push(`stopped: ${String(e.stack ?? e).slice(0, 900)}`));
  await context.close();
  if (alone(name)) await fetch(`${base}/__swap?to=new`); // the server as it was before
  const failures = [...site.failures, ...site.errors.map((e) => `in the console: ${e}`)];
  if (failures.length > 0) failed++;
  console.log(`${failures.length === 0 ? "ok    " : "FAILED"} ${name}, ${Math.round((Date.now() - began) / 1000)} s\n${JSON.stringify(failures.length === 0 ? site.facts : { failures, facts: site.facts }, null, 1)}`);
}

const together = names.filter((n) => !alone(n));
for (let i = 0; i < together.length; i += 4) await Promise.all(together.slice(i, i + 4).map(run));
for (const name of names.filter(alone)) await run(name);
await browser.close();
process.exitCode = failed === 0 ? 0 : 1;
