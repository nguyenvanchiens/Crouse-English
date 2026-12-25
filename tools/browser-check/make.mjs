/*
 * The built site in a real browser, checked against what its own rules say it must show today. To run every check in
 * a browser of its own, see run.mjs; this one makes files for the browser of the Playwright server.
 *
 *   npm run build
 *   node tools/browser-check/serve.mjs         in another window, for as long as the checks run
 *   node tools/browser-check/make.mjs          writes .out/<check>.js here, with learners saved as of today
 *
 * Each of those files is one function for Playwright, `async (page) => result`: in Claude Code give its path to the
 * tool browser_run_code_unsafe of the Playwright server. The result is { ok, failures, facts }. A check empties what
 * the browser saved for that address before it starts, so never point it at the real site.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { kit } from "./kit.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, ".out");
const base = process.env.BASE ?? "http://localhost:3300";
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) throw new Error(`${base} is not a server of this computer`);
mkdirSync(out, { recursive: true });
const file = join(out, "learners.json");
execFileSync("npx", ["vite-node", "--config", "vitest.config.ts", "tools/browser-check/learners.ts", `"${file}"`], { cwd: resolve(here, "../.."), stdio: "inherit", shell: true });
const given = { base, learners: JSON.parse(readFileSync(file, "utf8")) };

for (const name of readdirSync(join(here, "checks"))) {
  const { default: check } = await import(pathToFileURL(join(here, "checks", name)).href);
  writeFileSync(
    join(out, name),
    `async (page) => {
const site = (${kit})(page, ${JSON.stringify(given)});
const onConsole = (m) => m.type() === "error" && site.errors.push(m.text().slice(0, 200) + " " + m.location().url);
const onError = (e) => site.errors.push(String(e).slice(0, 300));
page.on("console", onConsole);
page.on("pageerror", onError);
try {
  await site.swap("new");
  await page.goto("about:blank");
  await (${check})(site);
} catch (e) {
  site.failures.push("stopped: " + String(e.stack ?? e).slice(0, 600));
} finally {
  await site.swap("new");
  page.off("console", onConsole);
  page.off("pageerror", onError);
}
const failures = [...site.failures, ...site.errors.map((e) => "in the console: " + e)];
return { check: "${name}", ok: failures.length === 0, failures, facts: site.facts };
}
`,
  );
  console.log(`tools/browser-check/.out/${name}`);
}
