/*
 * Whether two servers show the same words and lead to the same places, for learners at different points: what to run
 * after a change that should not be seen (what a page carries, how it is built).
 *
 *   node tools/browser-check/same.mjs <old server> <new server> <address,address,...> [learner] [learner] ...
 *
 * Reads each page at 1280 px, where a lesson shows its contents too. Chance is taken out of both. Learners: learners.ts.
 */
import { address, known, launch, learners } from "./browser.mjs";
import { kit } from "./kit.mjs";

const [was, is, pages, ...names] = process.argv.slice(2);
const jobs = (names.length ? names : [""]).flatMap((name) => pages.split(",").map((p) => ({ name: known(name), path: address(p) })));
const browser = await launch();
const read = async (base, { name, path }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  await context.addInitScript(() => {
    let seed = 7;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  });
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(120000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  try {
    await kit(page, { base, learners }).as(name, path);
    await page.waitForTimeout(700);
    // shut chapters are read too
    await page.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
    await page.waitForTimeout(200);
    const rows = await page.evaluate(() => [
      ...document.body.innerText.split("\n").map((s) => s.trim()).filter(Boolean),
      ...[...document.querySelectorAll("a[href]")].map((a) => `${a.getAttribute("href")} <- ${(a.getAttribute("aria-label") ?? a.textContent).trim().slice(0, 60)}`),
    ]);
    return [...rows, ...errors.map((e) => `ERROR ${e}`)];
  } finally {
    await context.close();
  }
};
let bad = 0;
const next = jobs.entries();
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (const [, job] of next) {
      const [a, b] = await Promise.all([read(was, job), read(is, job)]);
      const at = a.findIndex((x, i) => x !== b[i]);
      const same = at < 0 && a.length === b.length;
      if (!same) bad++;
      console.log(`${same ? "same  " : "DIFFER"} ${job.name || "nobody"} ${job.path} (${a.length} lines)${same ? "" : `\n   old: ${a.slice(Math.max(at, 0), at + 3).join(" | ").slice(0, 300)}\n   new: ${b.slice(Math.max(at, 0), at + 3).join(" | ").slice(0, 300)}`}`);
    }
  }),
);
await browser.close();
process.exitCode = bad ? 1 : 0;
