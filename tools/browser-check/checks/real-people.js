/** The page of real people: a level at a time; a passage heard, asked about and read on its own page, and ticked in the list. */
export default async function realPeople({ page, as, goto, screen, expect, saved, main, misfits, words, facts }) {
  // the recordings eight times as fast
  await page.addInitScript(() => {
    const rate = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "playbackRate");
    Object.defineProperty(HTMLMediaElement.prototype, "playbackRate", { get: rate.get, set(v) { rate.set.call(this, v * 8); } });
  });
  const rows = main.locator('ol a[href^="/nghe/"]:visible');
  const fits = async (when) => expect((await misfits()).length === 0, `${when}: ${await misfits()}`);

  for (const width of [320, 1280]) {
    await screen(width);
    await as("newcomer", "/nghe");
    expect((await rows.count()) === 22, `a newcomer sees ${await rows.count()} passages, not A1's`);
    for (const level of ["A1", "A2", "B1", "B2", "C1"]) {
      await main.getByRole("button", { name: level, exact: true }).click();
      expect((await rows.count()) >= 17, `${level} has ${await rows.count()} passages`);
      expect((await rows.filter({ hasText: /\d giây|\d phút/ }).count()) === (await rows.count()), `${level}: a passage does not say how long it is`);
      await fits(`the list of ${level} at ${width}px`);
    }
    await main.getByRole("button", { name: "B2", exact: true }).click();
    const title = (await rows.first().locator("span span").first().innerText()).trim();
    await rows.first().click();
    await page.waitForURL("**/nghe/tieng-anh-b2/**");
    await main.getByRole("heading", { level: 1, name: title }).waitFor({ timeout: 10000 });
    await main.getByRole("button", { name: "Nghe", exact: true }).first().waitFor({ timeout: 10000 });
    expect(/NASA/.test(await words()), "nothing says whom it is taken from");
    expect((await main.locator("article [lang=en] ").filter({ hasText: /\w+ \w+ \w+ \w+ \w+ \w+/ }).count()) === 0 || (await main.getByRole("button", { name: "Hiện chữ" }).count()) === 1, "its lines are shown before it was heard");
    await fits(`a passage at ${width}px`);

    await main.getByRole("button", { name: "Nghe", exact: true }).first().click();
    await page.waitForTimeout(400);
    expect((await main.getByRole("button", { name: "Dừng" }).count()) > 0, "it does not play");
    await main.getByText("Chạm vào một câu để nghe riêng").waitFor({ timeout: 30000 });
    await fits(`a passage with its lines at ${width}px`);
    const place = new URL(page.url()).pathname.replace("/nghe/", "");
    const marks = (await saved("ce:parts:v1"))?.marks?.[place] ?? [];
    expect(marks.join() === "heard:hear", `what is left of it: ${marks}`);
    let asked = 0;
    for (; asked < 6 && (await main.locator("form").count()); asked++) {
      const form = main.locator("form").first();
      await form.locator("label").first().click();
      await form.getByRole("button", { name: "Kiểm tra" }).click();
      await main.getByRole("button", { name: /^(Câu tiếp|Xem kết quả)$/ }).click();
    }
    expect(asked >= 2 && (await main.getByText(/Bạn làm đúng \d\/\d câu/).count()) === 1, `its ${asked} questions do not come to a score`);
    facts[`at ${width}`] = { title, asked };
    // a listener's own time: no lesson, no session, no points come of it
    const { points, lessons, practiced, study, streak } = (await saved()) ?? {};
    const earned = { points: points?.earned, lessons, practiced, study, day: streak?.lastDay };
    expect(Object.values(earned).every((x) => !x || (typeof x === "object" && Object.keys(x).length === 0)), `it changed the progress: ${JSON.stringify(earned).slice(0, 200)}`);

    await main.getByRole("link", { name: /^Nghe đoạn tiếp/ }).click();
    await page.waitForFunction((was) => location.pathname !== was, `/nghe/${place}`);
    await main.getByRole("heading", { level: 1 }).waitFor();
    await goto("/nghe");
    await main.getByRole("button", { name: "B2", exact: true }).click();
    expect((await main.getByText("Đã nghe 1 đoạn").locator("visible=true").count()) === 1, "the list does not tell that one was heard");
    expect((await rows.first().getByText("Đã nghe").count()) === 1, "it is not ticked");
    // heard before: its lines are there from the start
    await goto(`/nghe/${place}`);
    await main.getByText("Chạm vào một câu để nghe riêng").waitFor({ timeout: 10000 });
  }
}
