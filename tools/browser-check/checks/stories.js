/** A story from the home page to its last part: heard, its words tapped, its questions answered, told again; then the list, and a recording that does not come. */
export default async function stories({ page, as, goto, screen, expect, saved, main, misfits, words, question, tap, facts }) {
  // the recordings twenty times as fast
  await page.addInitScript(() => {
    const rate = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "playbackRate");
    Object.defineProperty(HTMLMediaElement.prototype, "playbackRate", { get: rate.get, set(v) { rate.set.call(this, Math.min(16, v * 12)); } });
  });
  const fits = async (when) => expect((await misfits()).length === 0, `${when}: ${await misfits()}`);
  const marks = async (slug) => ((await saved("ce:parts:v1"))?.marks?.[`truyen/${slug}`] ?? []).join(" ");
  const button = (name) => main.getByRole("button", { name, exact: true });
  /** Answers a run of questions to its score, all right but the first. */
  const answerAll = async () => {
    let n = 0;
    for (; n < 20 && !(await main.getByText(/Bạn làm đúng \d+\/\d+ câu/).count()); n++) {
      const x = await question();
      if (!x) throw new Error("no question is on the screen");
      const right = n > 0;
      if (x.kind === "multiple-choice") await main.locator("form label").nth(right ? x.answer : (x.answer + 1) % x.options.length).click();
      else if (x.kind === "reorder") await tap(right ? x.words : x.words.slice(-1));
      else await main.locator("form input, form textarea").first().fill(right ? x.answers[0] : "zzz");
      await button("Kiểm tra").click();
      const said = await words("main");
      if (right && x.kind !== "multiple-choice") expect(!/Đáp án đúng|Chưa đúng/.test(said), `${x.id}: its own answer is marked wrong`);
      if (n === 1) await fits(`a question answered (${x.kind})`);
      await main.getByRole("button", { name: /^(Câu tiếp|Xem kết quả)$/ }).click();
    }
    return n;
  };

  for (const width of [320, 1280]) {
    await screen(width);
    await as("a story next", "/");
    const way = main.locator('a[href^="/truyen/"]').first();
    await way.waitFor({ timeout: 10000 });
    await fits(`the home page with a story at ${width}px`);
    await way.click();
    await page.waitForURL("**/truyen/*");
    const slug = new URL(page.url()).pathname.split("/").at(-1);
    await button("Nghe truyện").waitFor({ timeout: 20000 });
    await fits(`a story at ${width}px`);

    // a word of it says what it means, and can be kept
    await main.locator('[data-para="0"] [role=button]').first().click();
    const meaning = (await main.locator("[role=status]").first().innerText()).replace(/\s+/g, " ");
    expect(/: \S/.test(meaning), `a tapped word does not say what it means: ${meaning}`);
    await fits("a word's meaning");
    await main.getByRole("button", { name: "Dịch đoạn này" }).first().click();
    expect((await main.getByRole("button", { name: "Ẩn nghĩa" }).count()) === 1, "a paragraph is not translated");

    // the paragraph being read is lit and in sight, over the player
    await button("Nghe truyện").click();
    await page.waitForFunction(() => Number(document.querySelector("[data-para].bg-sun-soft")?.dataset.para) >= 4, undefined, { timeout: 30000 }).catch(() => expect(false, "the light does not go on with the voice"));
    await page.waitForTimeout(700);
    const seen = await page.evaluate(() => {
      const lit = document.querySelector("[data-para].bg-sun-soft").getBoundingClientRect();
      const player = document.querySelector("main .sticky").getBoundingClientRect();
      const bar = [...document.querySelectorAll("nav")].map((n) => n.getBoundingClientRect()).find((r) => r.bottom >= innerHeight - 1 && r.height > 20 && r.height < 120);
      return { top: Math.round(lit.top), player: Math.round(player.top), foot: Math.round(player.bottom), bar: Math.round(bar?.top ?? innerHeight) };
    });
    expect(seen.top >= 0 && seen.top < seen.player - 30, `the paragraph being read is out of sight: ${JSON.stringify(seen)}`);
    expect(seen.foot <= seen.bar, `the player is under the bar at the bottom: ${JSON.stringify(seen)}`);
    await button("Dừng").click();
    expect((await button("Nghe tiếp").count()) === 1, "it does not stop where it is");
    // come back to: where it was left
    const left = await page.evaluate(() => Number(document.querySelector("[data-para].bg-sun-soft").dataset.para));
    await page.reload();
    await button("Nghe tiếp").waitFor({ timeout: 20000 });
    const again = await page.evaluate(() => Number(document.querySelector("[data-para].bg-sun-soft")?.dataset.para));
    expect(Math.abs(again - left) <= 1, `left at paragraph ${left}, opened at ${again}`);
    expect((await marks(slug)) === "", `a story not read to its end leaves ${await marks(slug)}`);

    await button("Đọc xong, sang câu hỏi").click();
    expect(/^read day:\S+$/.test(await marks(slug)), `read, it leaves ${await marks(slug)}`);
    const today = await saved();
    expect((today.points?.earned ?? 0) > 0, "a story read earns nothing");
    await fits("the questions of a story");
    const asked = await answerAll();
    expect((await marks(slug)).split(" ").includes("asked"), `its questions leave ${await marks(slug)}`);
    await button("Sang phần Điểm mới").click();
    await fits("the new point");
    const drilled = await answerAll();
    expect((await marks(slug)).split(" ").includes("point"), `the new point leaves ${await marks(slug)}`);
    await button("Sang phần Kể lại").click();
    await fits("telling it again");
    await main.locator("textarea").fill("Mr Tam have a old motorbike. He is very happy with it. His son want a new one for him. They go to a big shop in the city and look at many motorbikes there. The man in the shop wants to buy the old one, but Mr Tam says no.");
    await button("Xem bài mẫu để so sánh").click();
    await fits("the answer to compare with");
    await button("Đã hoàn thành nhiệm vụ").click();
    expect((await marks(slug)).split(" ").includes("told"), `told again, it leaves ${await marks(slug)}`);
    await main.getByRole("region", { name: "Truyện tiếp theo" }).waitFor({ timeout: 5000 });
    await fits("the end of a story");
    facts[`at ${width}`] = { slug, meaning, asked, drilled, marks: await marks(slug) };

    await goto("/");
    await page.waitForTimeout(500);
    expect((await main.locator('a[href^="/truyen/"].btn').count()) === 0, "another story comes on the same day");
    await goto("/truyen");
    await main.locator(`a[href$="/truyen/${slug}"]`).first().waitFor();
    await fits(`the list of stories at ${width}px`);
  }

  // put aside: the day goes on without it, and does not ask again
  await as("a story next", "/");
  await main.getByRole("button", { name: /^Để sau/ }).click();
  await page.waitForTimeout(400);
  expect((await main.locator('a[href^="/truyen/"].btn').count()) === 0, "a story put aside is still asked for");

  // a recording that does not come: said so, asked for again, and then it plays. Refused in the page itself: what the service worker asks for passes a route by
  await page.addInitScript(() => {
    const ask = window.fetch;
    window.fetch = (what, ...more) => (sessionStorage.getItem("refuse") && String(what.url ?? what).includes("/du-lieu/truyen/") ? Promise.reject(new TypeError("refused")) : ask(what, ...more));
  });
  await page.evaluate(() => sessionStorage.setItem("refuse", "1"));
  await goto("/truyen/yosemite");
  await button("Tải lại tiếng").waitFor({ timeout: 30000 }).catch(() => expect(false, "nothing says that the recording did not come"));
  await fits("without its recording");
  await page.evaluate(() => sessionStorage.removeItem("refuse"));
  await button("Tải lại tiếng").click();
  await button("Nghe truyện").waitFor({ timeout: 30000 }).catch(() => expect(false, "asked for again, it does not come"));
}
