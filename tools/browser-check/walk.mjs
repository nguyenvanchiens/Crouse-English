/*
 * Walks one short session as a learner would and keeps a picture of every screen, to be looked at.
 *
 *   node tools/browser-check/walk.mjs <folder> <width> <height> <address> [learner]
 *   python tools/browser-check/sheet.py <folder> [columns] [pictures on a sheet]        puts them side by side
 *
 *   BASE=http://localhost:3000      the server, the one of `npm run dev` unless given
 *   WRONG=scene,reading             answers these kinds of question wrong
 *   DEAF=1                          "Không nghe được" at the first question by ear
 *   SKIP=1                          "Bỏ qua" at the sentences about oneself
 *   KNOWN=2                         of new words, taps so many away as known
 *   LEAVE=8                         leaves after so many screens and comes back to the same address
 *
 * `learner`: a name of learners.ts (run make.mjs first). It empties what the browser saved for that address, so never
 * give it the real site. Playwright is the one `npx` keeps (npx playwright install chromium).
 */
import { mkdirSync, rmSync } from "node:fs";
import { address, base, known, launch, learners } from "./browser.mjs";
import { kit } from "./kit.mjs";

const [out, w, h, typed, learner = ""] = process.argv.slice(2);
const path = address(typed);
const { WRONG: wrong = "", DEAF: deaf, SKIP: skip, LEAVE: leave = "0", KNOWN: knows = "0" } = process.env;
known(learner);
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const browser = await launch();
const context = await browser.newContext({ viewport: { width: +w, height: +h }, hasTouch: true, isMobile: +w < 700, deviceScaleFactor: 1 });
const page = await context.newPage();
page.setDefaultTimeout(6000);
page.setDefaultNavigationTimeout(90000);
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(`${m.text().slice(0, 300)} ${m.location().url}`));
page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
const site = kit(page, { base, learners });
const t0 = Date.now();
let n = 0;
const shot = async (name) => page.screenshot({ path: `${out}/${String(n++).padStart(2, "0")}-${name}.png` });
const note = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...x);
const foot = async () => (await page.locator("footer button").allInnerTexts()).map(site.flat).join(" | ");
const press = (name) => site.footTap(page.locator("footer").getByRole("button", { name, exact: true }));
try {
  await site.as(learner, path);
  if (path.includes("tu-moi")) {
    await page.waitForTimeout(800);
    await shot("choose");
    note("offered", (await site.chooseWords(+knows, () => shot("chosen"))).join(", "));
  }
  const ready = async () => {
    await page.waitForSelector('main [tabindex="-1"]', { timeout: 60000 });
    await page.addStyleTag({ content: "nextjs-portal{display:none}::-webkit-scrollbar{display:none}" });
  };
  await ready();
  let left = +leave;
  let hears = !deaf;
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(450);
    if (left > 0 && i === left) {
      left = 0;
      await page.goto(site.base + "/offline");
      await page.goto(site.base + path);
      await ready();
      note("came back");
      await page.waitForTimeout(450);
    }
    const item = await site.question();
    if (!item) break;
    const cannot = page.locator("footer").getByRole("button", { name: "Không nghe được" });
    if (!hears && (await cannot.count())) {
      hears = true;
      await shot(`${item.kind}-by-ear`);
      await site.footTap(cannot);
      note("cannot listen now");
      continue;
    }
    const bad = await site.misfits();
    note(item.kind, item.of ?? "", "|", await foot(), bad.length ? "MISFIT " + JSON.stringify(bad) : "");
    await shot(item.kind);
    const right = !wrong.split(",").includes(item.kind);
    if (item.kind === "scene") {
      if (await page.locator("footer").getByRole("button", { name: "Nghe", exact: true }).count()) {
        await press("Nghe");
        await page.waitForTimeout(1500);
        note("  playing", await foot());
        await shot("scene-playing");
      }
      const x = item.exercise;
      await site.main.locator("ul button").nth(right ? x.answer : (x.answer + 1) % x.options.length).click();
      await page.waitForTimeout(200);
      note("  picked", await foot());
      await press("Kiểm tra");
      await page.waitForTimeout(500);
      note("  graded", await foot());
      await shot("scene-graded");
      await site.footTap();
    } else if (item.kind === "lines") {
      await page.waitForTimeout(1500);
      note("  lines", await foot());
      await shot("lines-playing");
      await page.getByRole("button", { name: "Hiện nghĩa" }).click();
      await page.waitForTimeout(300);
      await shot("lines-vi");
      await press("Bỏ qua").catch(() => press("Tiếp tục"));
    } else if (item.kind === "text") {
      await site.main.locator("[role=button]").nth(4).click();
      await page.waitForTimeout(200);
      await shot("text-word");
      await press("Trả lời câu hỏi");
    } else if (item.kind === "reading") {
      await page.getByRole("button", { name: "Xem lại bài" }).click();
      await page.waitForTimeout(300);
      await shot("reading-sheet");
      await page.getByRole("button", { name: "Quay lại câu hỏi" }).click();
      if (item.exercise.answers) await site.main.locator("input").fill(right ? item.exercise.answers[0] : "zzz");
      else await site.main.locator("ul button").nth(right ? item.exercise.answer : (item.exercise.answer + 1) % 3).click();
      await press("Kiểm tra");
      await page.waitForTimeout(500);
      await shot("reading-graded");
      await site.footTap();
    } else if (item.kind === "ask") {
      await press("Tôi hỏi rồi");
      await page.waitForTimeout(400);
      note("  asked", await foot());
      await shot("ask-model");
      await press("Tiếp tục");
    } else if (item.kind === "frame" && skip) {
      await press("Bỏ qua");
    } else if (item.kind === "frame") {
      // not every sentence has words to choose from, and some have them open
      const help = page.locator("main details:not([open]) summary");
      if (await help.count()) {
        await help.click();
        await page.waitForTimeout(200);
        await shot("frame-help");
      }
      await page.locator("main input").fill(item.frame.sample);
      await page.locator("main input").press("Enter");
    } else if (item.kind === "compose") {
      await page.locator("main textarea").fill("Hi Lan,\nI live in a small flat. It is near the park. I like my room.");
      await page.waitForTimeout(200);
      await shot("compose-written");
      await press("So với bài mẫu");
    } else if (item.kind === "compare") {
      await press("Tiếp tục");
    } else if (item.kind === "tell") {
      await site.footTap().catch(() => undefined);
      await page.waitForTimeout(600);
      note("  tell", await foot());
      await shot("tell-after");
      const ready = page.locator("footer").getByRole("button", { name: "Tôi đọc rồi" });
      if (await ready.count()) await ready.click();
    } else {
      await site.answer(item, right);
      // on after an answer only once it can be read (practice-session.tsx, TWICE_MS)
      await page.waitForTimeout(500);
      if (item.of || !right) await shot(`${item.of ?? item.kind}-graded`);
      if (await page.locator("footer [role=status]").innerText().catch(() => "")) await site.footTap();
    }
  }
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(1500);
    note("end", (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 260));
    await shot("end");
    const next = page.getByRole("button", { name: /^(Tiếp tục|Đặt mục tiêu|Để sau)$/ });
    if (!(await next.count())) break;
    await next.first().click();
  }
  const saved = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k).slice(0, 700)])));
  note("saved", JSON.stringify(saved, null, 1).slice(0, 2500));
} catch (e) {
  note("STOPPED", String(e.stack ?? e).slice(0, 900));
  await shot("stopped");
}
if (errors.length) note("ERRORS", errors);
await browser.close();
