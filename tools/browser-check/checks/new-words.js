/** Eight new words from the home page to the end of their session, then the pages of the word bank that lead to them. */
export default async function newWords({ page, as, goto, words, answer, question, screen, expect, saved, chooseWords, play, ending, misfits, main, facts }) {
  await screen(360);
  await as("a part next", "/");
  const start = page.locator("section[aria-labelledby=today-title] a.btn").first();
  facts.home = await words("section[aria-labelledby=today-title]");
  const before = await saved();
  await start.click();
  await page.waitForURL("**/luyen/tu-moi");
  const offered = await chooseWords(2, async () => {
    const places = await main.locator("ul").first().locator("li").count();
    expect(places === 8, `${places} words offered once two were known`);
    for (const m of await misfits()) expect(false, `the words offered: ${m}`);
  });
  expect(offered.length === 8, `${offered.length} words offered at first`);
  // left in the middle, it goes on where it was
  await play(() => true, async (_, n) => {
    if (n === 4) throw new Error("enough");
    return false;
  }).catch(() => undefined);
  const at = await question();
  await page.reload();
  await page.waitForSelector('main [tabindex="-1"]');
  expect((await question()).id === at.id, "a session of new words begins again after the page was left");
  const wrong = new Set();
  facts.kinds = (await play((item) => {
    if (item.kind !== "gap" || wrong.size > 0) return true;
    wrong.add(item.key);
    return false;
  })).join(" ");
  const ends = await ending();
  facts.end = ends[0].slice(0, 300);
  facts.last = ends.at(-1).slice(-200);
  const after = await saved();
  const learned = Object.entries(after.srs).filter(([k]) => !(k in before.srs));
  expect(learned.length === 10, `${learned.length} words filed, not eight and the two known`);
  expect(learned.filter(([, c]) => c.box === 4).length === 2, "the words known already are not put off for two weeks");
  expect([...wrong].every((k) => after.srs[k].box === 0), "a word got wrong is not asked from the beginning");
  expect(after.bunch.at !== "" && after.topics.length > 0 && after.reviews.n === before.reviews.n, `saved: ${JSON.stringify([after.bunch, after.topics, after.reviews])}`);
  await goto("/");
  await page.waitForSelector("#today-title");
  facts.homeAfter = await words("#today-title");
  expect(!(await start.getAttribute("href")).includes("tu-moi"), "new words twice in a row");

  // the level's words: how many were met, looked for, and an old link to a topic
  await goto("/tu-vung/tieng-anh-a1");
  await page.waitForFunction(() => /đã gặp 1\d\/\d+/.test(document.querySelector("main").innerText), null, { timeout: 5000 }).catch(() => expect(false, "the level does not count the words met"));
  await main.locator("input").fill("thoi tiet");
  await page.waitForFunction(() => /Thấy \d+ từ/.test(document.querySelector("main").innerText), null, { timeout: 8000 }).catch(() => expect(false, "nothing found for thoi tiet"));
  facts.found = (await words()).slice(0, 300);
  await goto("/offline");
  await goto("/tu-vung/tieng-anh-a1#topic-gia-dinh");
  await page.waitForURL("**/tu-vung/tieng-anh-a1/gia-dinh", { timeout: 8000 }).catch(() => expect(false, "an old link to a topic leads nowhere"));
  facts.topic = (await words()).slice(0, 200);
  const its = await main.locator("tbody button span[lang=en]").allInnerTexts();
  await page.getByRole("link", { name: /^Học 8 từ của chủ đề này$/ }).click();
  await page.waitForURL("**/luyen/tu-moi?**");
  const asked = await chooseWords();
  expect(asked.length === 8 && asked.every((w) => its.includes(w)), `offered from the topic: ${asked.join(", ")}`);
  await answer(await page.waitForSelector('main [tabindex="-1"]').then(question), true);

  // taken out of the review and put back
  const topic = after.topics[0];
  await goto(`/tu-vung/${topic}`);
  await page.getByRole("button", { name: "Bỏ khỏi lịch ôn" }).click();
  expect((await words()).includes("Đã bỏ chủ đề này"), "a topic taken out does not say so");
  const out = await saved();
  expect(!out.topics.includes(topic) && out.bunch.off.includes(topic), "a topic taken out is still saved as in");
  await page.getByRole("button", { name: "Đưa trở lại lịch ôn" }).click();
  expect((await saved()).topics.includes(topic), "a topic put back is not saved");
}
