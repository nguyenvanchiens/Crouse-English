/** Some people tap every button twice: in a session the second tap passes no screen over, whatever has come in its place. */
export default async function doubleTap({ page, as, screen, expect, question, answer, play, ending, words, saved, facts }) {
  const foot = page.locator("footer button").last();
  const twice = async () => {
    await foot.click();
    await page.waitForTimeout(150);
    await foot.click({ timeout: 400 }).catch(() => undefined); // nothing to press there: as good as no tap
    await page.waitForTimeout(500);
  };
  const LESSON = "/luyen/tieng-anh-a2/hom-qua-ban-lam-gi";
  await screen(360);

  // on from an answer: the card of the next new word is not passed over
  await as("newcomer", LESSON);
  await page.waitForSelector('main [tabindex="-1"]');
  const order = [];
  for (let n = 0; n < 5; n++) {
    await page.waitForTimeout(500);
    const item = await question();
    order.push(item.kind);
    if (item.kind === "teach") await twice();
    else {
      await answer(item, true);
      await page.waitForTimeout(500);
      await twice();
    }
  }
  facts.order = order.join(" ");
  expect(/^teach (?!teach)\S+ teach (?!teach)\S+ teach$/.test(facts.order), `a card was passed over: ${facts.order}`);

  // the learner's own words: neither the partner's answer nor the look at the model
  await as("test passed", `${LESSON}?phan=own`);
  await page.waitForSelector('main [tabindex="-1"]');
  const met = new Set();
  for (let n = 0; n < 30 && !met.has("compare"); n++) {
    await page.waitForTimeout(500);
    const item = await question();
    met.add(item.kind);
    if (item.kind === "ask") {
      await twice();
      expect((await words()).includes("Người kia đáp") || (await words()).includes(item.card.reply), `what the partner answers was passed over: ${(await words()).slice(0, 120)}`);
      await foot.click();
    } else if (item.kind === "compose") {
      await page.locator("main textarea").first().fill("Hi Lan, I went to Hue last week. It was great. We visited my aunt.");
      await twice();
      expect((await question())?.kind === "compare", `the model was passed over: ${(await question())?.kind}`);
      break;
    } else {
      await answer(item, true);
      if (await page.locator("footer [role=status]").innerText().catch(() => "")) await page.waitForTimeout(500).then(() => foot.click());
    }
  }
  facts.own = [...met].join(" ");
  expect(met.has("ask") && met.has("compose"), `not all of the part was met: ${facts.own}`);
  expect((await saved()) !== null, "nothing is saved");

  // back to the home page, which has a button in the same place: nothing is begun there
  await screen(360, 640);
  await as("newcomer", LESSON);
  await play(() => true);
  await ending();
  const home = page.getByRole("link", { name: "Về trang học" }).last();
  const { x, y, width, height } = await home.boundingBox();
  for (const gap of [250, 0]) {
    await page.mouse.click(x + width / 2, y + height / 2);
    await page.waitForTimeout(gap);
  }
  await page.waitForTimeout(1500);
  facts.home = page.url();
  expect(new URL(page.url()).pathname === "/", `two taps on the way home end on ${page.url()}`);
}
