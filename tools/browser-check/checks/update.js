/**
 * A learner of the site as it is live now, on the day the new build is put there: nothing of theirs is lost, a tab
 * left open still works, and after a review home and another review open with no network at all.
 */
export default async function update({ page, base, learners, errors, as, goto, screen, expect, words, saved, swap, play, facts }) {
  const mine = async () => {
    const s = await saved();
    return { earned: s.points.earned, streak: s.streak.current, words: Object.keys(s.srs), lessons: Object.keys(s.practiced), full: Object.keys(s.lessons) };
  };
  const kept = (was, now) => now.earned >= was.earned && now.streak >= was.streak && ["words", "lessons", "full"].every((k) => was[k].every((x) => now[k].includes(x)));
  await screen(360);
  await swap("live");
  await as("words due", "/");
  await page.waitForSelector("#today-title");
  // one session of the live site, saved by its own code
  await page.locator("section[aria-labelledby=today-title] a.btn").first().click();
  await page.waitForURL("**/luyen/**");
  await play(() => true);
  await page.waitForTimeout(1500);
  const was = await mine();
  expect(was.earned > JSON.parse(learners["words due"].saved).points.earned, "the session on the live site was not saved");
  const tab = await page.context().newPage();
  await tab.goto(`${base}/`);
  await tab.waitForSelector("#today-title");

  await swap("new");
  await page.bringToFront();
  await goto("/");
  await page.waitForSelector("#today-title");
  await page.waitForTimeout(800);
  expect(kept(was, await mine()), `lost by the update: ${JSON.stringify([was, await mine()]).slice(0, 400)}`);
  facts.home = (await words("section[aria-labelledby=today-title]")).slice(0, 200);

  await tab.bringToFront();
  await tab.locator("section[aria-labelledby=today-title] a.btn").first().click();
  await tab.waitForURL("**/luyen/**");
  // a question, or the words to choose from before the first one
  const works = await tab.locator('main [tabindex="-1"], footer button:has-text("từ này")').first().waitFor({ timeout: 15000 }).then(() => true, () => false);
  facts.tab = `${new URL(tab.url()).pathname}: ${(await words("body", tab)).slice(0, 160)}`;
  expect(works, "a tab left open from before the update opens no session");
  await tab.close();

  await page.bringToFront();
  await goto("/luyen/on-tap");
  await play((_, n) => n % 6 !== 4);
  await page.waitForTimeout(3000);
  expect(kept(was, await mine()) && (await saved()).reviews.n > 0, "a review after the update is not saved");

  const online = errors.length;
  await swap("dead");
  const question = 'main [tabindex="-1"]';
  for (const [path, opened, shows] of [["/", "/", "#today-title"], ["/luyen", "/luyen/on-tap", question], ["/luyen/on-tap", "/luyen/on-tap", question]]) {
    await goto(path);
    const there = await page.waitForSelector(shows, { timeout: 15000 }).then(() => true, () => false);
    expect(there && page.url() === base + opened, `without a network ${path} is ${page.url()}: ${(await words("body")).slice(0, 120)}`);
  }
  await goto("/khoa-hoc/tieng-anh-b2");
  facts.neverOpened = (await words("body")).slice(0, 160);
  // what a page asked for and did not get is in the console, some of it late: that is the network, not the site
  await page.goto("about:blank");
  await page.waitForTimeout(500);
  errors.splice(online);
}
