/** The home page of every learner, on three screens: the one thing to do now, the course's path, and nothing that does not fit. */
export default async function home({ page, learners, as, screen, expect, words, misfits, facts }) {
  for (const [name, { card }] of Object.entries(learners)) {
    await screen(360);
    await as(name, "/");
    if (card) {
      await page.waitForSelector("#today-title", { timeout: 8000 });
      const link = page.locator("section[aria-labelledby=today-title] a.btn").first();
      const shown = { title: await words("#today-title"), button: (await link.innerText()).trim(), href: await link.getAttribute("href") };
      expect(JSON.stringify(shown) === JSON.stringify(card), `${name}: ${JSON.stringify(shown)}, not ${JSON.stringify(card)}`);
      facts[name] = `${shown.title} → ${shown.href}`;
      // where they are on the way to C1, and when they would be there: sooner with more a day
      const road = page.locator("section[aria-labelledby=road-title]");
      expect(await road.isVisible(), `${name}: no road to C1`);
      // and it is said at the top of a phone, with the day's button still on the first screen
      const line = await page.locator('a[href="#road-title"]').boundingBox();
      expect(line && line.y + line.height < 330, `${name}: how far they are is not at the top, ${JSON.stringify(line)}`);
      const button = await link.boundingBox();
      expect(button.y + button.height <= 740 - 66, `${name}: the day's button is below the first screen, ${JSON.stringify(button)}`);
      const when = () => road.locator("dd").last().innerText();
      await road.getByRole("button", { name: /12 phút/ }).click();
      const slow = await when();
      await road.getByRole("button", { name: /24 phút/ }).click();
      expect(/năm|tháng/.test(slow) && slow !== (await when()), `${name}: the pace changes nothing, ${slow}`);
    } else {
      const ways = await page.locator("main ul").first().getByRole("link").evaluateAll((all) => all.map((a) => ({ to: a.getAttribute("href"), end: a.getBoundingClientRect().bottom })));
      expect(/^\/luyen\/tieng-anh-a1\/chao-hoi-va-gioi-thieu \/luyen\/tieng-anh-a2\/\S+ \/kiem-tra-trinh-do$/.test(ways.map((w) => w.to).join(" ")), `${name}: the ways in are ${JSON.stringify(ways)}`);
      // the whole question is on the first screen of a phone, above the bar at the bottom
      const bar = await page.evaluate(() => Math.min(innerHeight, ...[...document.querySelectorAll("nav")].filter((n) => getComputedStyle(n).position === "fixed" && n.offsetHeight).map((n) => n.getBoundingClientRect().top)));
      expect(ways.every((w) => w.end <= bar), `${name}: an answer is below the first screen, ${JSON.stringify({ bar, ways })}`);
      expect(!(await page.locator("header").getByRole("link", { name: /Bắt đầu/ }).count()), `${name}: a second way in in the header`);
      expect(!(await page.locator("#today-title").count()), `${name}: a learning page for who has not begun`);
    }
    // the whole course's path, not only today's chapter
    await page.evaluate(() => document.querySelectorAll('section[aria-labelledby=path-title] h3 button[aria-expanded="false"]').forEach((b) => b.click()));
    for (const [w, h] of [[360, 740], [320, 640], [1280, 800]]) {
      await screen(w, h);
      await page.waitForTimeout(120);
      for (const m of await misfits()) expect(false, `${name}, ${w}px: ${m}`);
    }
  }

  // what a newcomer's phone was sent is what stays: built again once the progress is read, a slow phone showed the title a second and a half later
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => (window.sent = document.querySelector("h1"))));
  await as("", "/");
  await page.waitForFunction(() => !document.querySelector("main .animate-pulse"), null, { timeout: 8000 });
  expect(await page.evaluate(() => Boolean(window.sent) && document.querySelector("h1") === window.sent), "a newcomer's page was built a second time");
  // the mark of a learner outlives a progress that was put away on this very page
  await page.evaluate(() => document.documentElement.setAttribute("data-learner", ""));
  expect(await page.locator("h1").isVisible(), "nothing to see for who has put their progress away");
}
