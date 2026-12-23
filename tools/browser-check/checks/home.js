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
}
