/** A level test failed in two chapters, then taken again at once with other questions, and passed. */
export default async function levelTest({ page, as, screen, main, expect, words, saved, question, tap, misfits, facts }) {
  const COURSE = "tieng-anh-a1";
  const answer = async (x, right) => {
    if (x.kind === "multiple-choice" || x.kind === "listen-choose") await main.locator("form label, form [role=radio]").nth(right ? x.answer : (x.answer + 1) % x.options.length).click();
    else if (x.kind === "fill-blank") await main.getByLabel("Từ còn thiếu").fill(right ? x.answers[0] : "zzz");
    else if (x.kind === "correct") await main.locator("textarea").fill(right ? x.answers[0] : "zzz zzz");
    else await tap(right ? x.words : [...x.words].reverse());
    await main.getByRole("button", { name: "Kiểm tra", exact: true }).click();
    await main.getByRole("button", { name: /Câu tiếp|Xem kết quả/ }).click();
  };
  const take = async (isRight) => {
    await page.waitForSelector("main form");
    let n = 0;
    for (; n < 60; n++) {
      await page.waitForTimeout(80);
      const x = await question();
      if (!x) break;
      await answer(x, isRight(n));
    }
    await page.waitForTimeout(900);
    for (const w of [360, 320, 1280]) {
      await screen(w);
      await page.waitForTimeout(200);
      for (const m of await misfits()) expect(false, `the result, ${w}px: ${m}`);
    }
    await screen(360);
    return n;
  };
  const seen = async () => Object.entries((await saved("ce:seen:v1")) ?? {}).find(([k]) => k.startsWith("final:"))?.[1].length ?? 0;

  await screen(360);
  await as("at the test", "/");
  await page.getByRole("link", { name: "Làm bài kiểm tra" }).first().click();
  await page.waitForURL(`**/hoc/${COURSE}/**`);
  // the questions come chapter by chapter: the second and the third go wrong
  const asked = await take((n) => n < 5 || n >= 15 || n % 5 === 4);
  facts.failed = (await words()).slice(0, 400);
  let test = (await saved()).tests[COURSE];
  expect(test.score < 70 && test.weak.length === 2, `after a failed test: ${JSON.stringify(test)}`);
  expect(await main.getByRole("link", { name: /Ôn chương 2/ }).first().isVisible(), "a failed test does not lead to its first weak chapter");

  await main.getByRole("button", { name: /Làm lại ngay/ }).click();
  expect((await take(() => true)) === asked, "the second test is not as long as the first");
  facts.passed = (await words()).slice(0, 400);
  test = (await saved()).tests[COURSE];
  expect(test.score === 100, `after a test with every answer right: ${JSON.stringify(test)}`);
  expect((await words()).includes("Lên cấp A2!"), "a passed test does not say which level it opens");
  expect((await seen()) > asked, `the second test asked the same questions: ${await seen()} seen in two tests of ${asked}`);
  await page.getByRole("link", { name: "Về trang học" }).first().click();
  await page.waitForSelector("#today-title");
  facts.home = await words("section[aria-labelledby=today-title]");
  expect(/lên cấp A2/i.test(facts.home), `the home page after a passed test: ${facts.home}`);
}
