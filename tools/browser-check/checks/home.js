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
    } else {
      expect(await page.getByRole("link", { name: /Học thử ngay/ }).first().isVisible(), `${name}: no way to try a lesson`);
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
