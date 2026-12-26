/*
 * Runs the checks of this folder in a browser of its own, several at once, and fails when one does.
 *
 *   node tools/browser-check/run.mjs [check] [check] ...        all of them without a name: home full-lesson ...
 *
 *   BASE=http://localhost:3300      the built site (see serve.mjs), unless given
 *
 * Those that change what the server serves (`swap`) have a server of their own: the others would be handed another
 * site in the middle of their work.
 */
import { spawn } from "node:child_process";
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
const swaps = (name) => /\bswap\b/.test(readFileSync(join(folder, `${name}.js`), "utf8"));
/** The built site on a free port, until it is stopped. */
const ownServer = () =>
  new Promise((done, fail) => {
    const child = spawn(process.execPath, [join(folder, "..", "serve.mjs"), "0"], { stdio: ["ignore", "pipe", "inherit"] });
    child.stdout.on("data", (said) => done({ base: String(said).match(/http:\S+/)[0], stop: () => child.kill() }));
    child.on("exit", (code) => fail(new Error(`the server of a check ended with ${code}`)));
  });
const browser = await launch();
let failed = 0;

async function run(name) {
  const { default: check } = await import(pathToFileURL(join(folder, `${name}.js`)).href);
  const own = swaps(name) ? await ownServer() : null;
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const site = kit(page, { base: own?.base ?? base, learners });
  page.on("console", (m) => m.type() === "error" && site.errors.push(`${m.text().slice(0, 200)} ${m.location().url}`));
  page.on("pageerror", (e) => site.errors.push(String(e).slice(0, 300)));
  const began = Date.now();
  await check(site).catch((e) => site.failures.push(`stopped: ${String(e.stack ?? e).slice(0, 900)}`));
  await context.close();
  own?.stop();
  const failures = [...site.failures, ...site.errors.map((e) => `in the console: ${e}`)];
  if (failures.length > 0) failed++;
  console.log(`${failures.length === 0 ? "ok    " : "FAILED"} ${name}, ${Math.round((Date.now() - began) / 1000)} s\n${JSON.stringify(failures.length === 0 ? site.facts : { failures, facts: site.facts }, null, 1)}`);
}

for (let i = 0; i < names.length; i += 4) await Promise.all(names.slice(i, i + 4).map(run));
await browser.close();
process.exitCode = failed === 0 ? 0 : 1;
