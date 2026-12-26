/*
 * Pictures of a page as learners see it, all of them at once, to be looked at.
 *
 *   node tools/browser-check/shot.mjs <folder> <sizes> <address> [learner] [learner] ...
 *   node tools/browser-check/shot.mjs /tmp/home 320x640,360x740,1280x800 / "words due" "a part next"
 *
 *   BASE=http://localhost:3000      the server, the one of `npm run dev` unless given
 *   FULL=1                          the whole page instead of its first screen
 *   PRESS="Hội thoại|Chương 2"      buttons or links to press first, one after the other, by a part of their name
 *   TOP="#path-title"               scrolls to this before the picture
 *   KEEP='{"ce:lesson:v1:...":{}}'   saved in the browser besides the learner, by its key
 *
 * Writes <learner>-<width>x<height>.png and says of each what does not fit, where the first main button ends, and what
 * the console reported. Learners: see learners.ts (run make.mjs first); without one nothing is saved in the browser.
 */
import { mkdirSync } from "node:fs";
import { address, base, known, launch, learners } from "./browser.mjs";
import { kit } from "./kit.mjs";

const [out, sizes, typed, ...names] = process.argv.slice(2);
const path = address(typed);
const { FULL: full, PRESS: press = "", TOP: top, KEEP: keep } = process.env;
mkdirSync(out, { recursive: true });
const jobs = (names.length ? names : [""]).flatMap((name) => sizes.split(",").map((size) => ({ name: known(name), size, w: Number(size.split("x")[0]), h: Number(size.split("x")[1]) })));
const browser = await launch();
const shoot = async ({ name, size, w, h }) => {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 700, isMobile: w < 700, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(120000);
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`${m.text().slice(0, 200)} ${m.location().url}`));
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  const site = kit(page, { base, learners });
  const file = `${out}/${(name || "nobody").replace(/[^\w]+/g, "-")}-${size}.png`;
  try {
    await site.as(name, path);
    if (keep) {
      await page.evaluate((all) => Object.entries(all).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v))), JSON.parse(keep));
      await page.reload();
      await page.waitForTimeout(800);
    }
    await page.addStyleTag({ content: "nextjs-portal{display:none}" });
    for (const text of press.split("|").filter(Boolean)) {
      await page.getByRole("button", { name: text }).or(page.getByRole("link", { name: text })).first().click();
      await page.waitForTimeout(400);
    }
    if (top) await page.locator(top).first().evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.waitForTimeout(500);
    // pictures further down are only fetched when a learner gets near them
    if (full) await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) {
        scrollTo({ top: y, behavior: "instant" });
        await new Promise((done) => setTimeout(done, 40));
      }
      await Promise.all([...document.images].map((i) => i.decode().catch(() => undefined)));
      scrollTo({ top: 0, behavior: "instant" });
    });
    const bad = await site.misfits();
    const main = await page.locator("main .btn-primary").first().boundingBox({ timeout: 500 }).catch(() => null);
    await page.screenshot({ path: file, fullPage: Boolean(full) });
    return `${file}${main ? `  main button ends at ${Math.round(main.y + main.height)}` : ""}${bad.length ? `  MISFIT ${JSON.stringify(bad)}` : ""}${errors.length ? `  ERRORS ${JSON.stringify(errors)}` : ""}`;
  } catch (e) {
    await page.screenshot({ path: file }).catch(() => undefined);
    return `${file}  FAILED ${String(e).slice(0, 300)}`;
  } finally {
    await context.close();
  }
};
// the first alone: a page of the dev server is made ready once
const lines = [await shoot(jobs[0])];
for (let i = 1; i < jobs.length; i += 6) lines.push(...(await Promise.all(jobs.slice(i, i + 6).map(shoot))));
console.log(lines.join("\n"));
await browser.close();
