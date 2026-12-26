/** The shop on a phone: a gift is bought with one tap or two, worn, taken off and put on again, and the page says so where the finger is. */
export default async function shop({ page, as, screen, expect, saved, words, misfits, facts }) {
  const row = (name) => page.locator("li", { hasText: name }).first(); // the second is in the history of points
  const press = (name) => row(name).getByRole("button");
  const middle = (name) => press(name).evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const twice = async (name) => {
    await middle(name);
    const { x, y, width, height } = await press(name).boundingBox();
    for (const gap of [120, 700]) {
      await page.mouse.click(x + width / 2, y + height / 2);
      await page.waitForTimeout(gap);
    }
  };
  await screen(360);
  await as("words due", "/doi-qua"); // 240 points
  await page.getByRole("heading", { name: "Ảnh đại diện" }).waitFor();
  facts.height = await page.evaluate(() => document.body.scrollHeight);
  expect((await page.locator("main li button:disabled").count()) === 0, "a gift out of reach has a button that does nothing");
  expect((await row("Huyền thoại C1").innerText()).includes("800 điểm, còn thiếu 560"), `what is missing: ${await row("Huyền thoại C1").innerText()}`);

  await twice("Cú mèo chăm học");
  const note = await page.getByRole("status").filter({ hasText: "Đã đổi và dùng ngay" }).locator("p").boundingBox();
  expect(note && note.y >= 0 && note.y + note.height < 640, `the notice is out of sight: ${JSON.stringify(note)}`);
  let { points, rewards } = await saved();
  expect(rewards.avatar === "avatar-owl" && points.spent === 50, `two taps on a gift: ${rewards.avatar}, ${points.spent} points spent`);
  expect((await row("Cú mèo chăm học").innerText()).includes("Đang dùng"), "the gift does not say that it is worn");
  await press("Cú mèo chăm học").click();
  await page.waitForTimeout(500);
  expect((await row("Cú mèo chăm học").innerText()).includes("Đã đổi") && (await saved()).rewards.avatar === null, "the gift is not taken off");
  await press("Cú mèo chăm học").click();
  await page.waitForTimeout(500);
  expect((await saved()).rewards.avatar === "avatar-owl", "the gift is not put on again");

  await twice("Thẻ đóng băng chuỗi");
  ({ points, rewards } = await saved());
  expect(rewards.freezes === 1 && points.spent === 110, `two taps on a freeze: ${rewards.freezes} bought, ${points.spent} points spent`);
  expect((await row("Thẻ đóng băng chuỗi").innerText()).includes("Bạn đang có 1 thẻ"), "the freeze does not say how many there are");
  facts.said = (await words()).slice(0, 120);
  for (const width of [320, 360, 1280]) {
    await screen(width);
    const out = await misfits();
    expect(out.length === 0, `at ${width}: ${out}`);
  }
}
