/** A learner's progress taken from one browser to another, by link and by file, changed over and back; the games stay where they are. */
export default async function carry({ page, base, as, expect, words, saved, screen, misfits, noBars, facts }) {
  const PATH = "/mang-theo";
  const button = (name, p = page) => p.getByRole("button", { name, exact: true });
  const fits = async (what) => expect((await misfits()).length === 0, `${what}: ${await misfits()}`);
  const home = async (p) => {
    await p.goto(`${base}/`);
    await p.waitForTimeout(800);
    return words("main", p);
  };
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });

  await screen(320, 640);
  await as("", PATH);
  expect((await words()).includes("chưa có gì để mang đi"), "a newcomer is not told that there is nothing to take along");
  await fits("a newcomer");

  await as("words due", PATH);
  await fits("somebody with progress");
  await button("Chép link").click();
  await page.getByText("Đã chép link").waitFor();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  facts.link = link.length;
  const [download] = await Promise.all([page.waitForEvent("download"), button("Lưu thành tệp").click()]);
  const file = await download.path();
  facts.file = download.suggestedFilename();
  const sent = { main: await saved(), parts: await saved("ce:parts:v1"), home: await home(page) };

  // another browser, nobody there: the link
  const other = await page.context().browser().newContext({ viewport: { width: 360, height: 740 } });
  const there = await other.newPage();
  const at = (key) => there.evaluate((k) => localStorage.getItem(k), key);
  await there.goto(link);
  await button("Dùng tiến độ này", there).click();
  await there.waitForURL("**/mang-theo?xong");
  await there.getByRole("link", { name: "Học tiếp" }).waitFor();
  expect((await home(there)) === sent.home, "the home page is another one after the way over");
  // only the order of what is saved may differ
  const sorted = (v) => JSON.stringify(v, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x));
  expect(sorted(JSON.parse(await at("ce:progress:v1"))) === sorted({ ...sent.main }), "what is saved is not the same after the way over");
  expect(sorted(JSON.parse(await at("ce:parts:v1"))) === sorted(sent.parts), "the parts are not the same after the way over");
  await there.goto(link);
  await there.getByText("giống hệt").waitFor();
  await other.close();

  // somebody else is here already, with a farm of their own: the file
  await as("first part done", PATH);
  await page.evaluate(() => localStorage.setItem("ce:farm:v1", '{"gold":5000}'));
  const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  await page.locator("input[type=file]").setInputFiles({ name: "khac.txt", mimeType: "text/plain", buffer: Buffer.from("xin chào") });
  await page.getByText("Không đọc được tệp này").waitFor();
  await page.getByLabel("Dán link").fill(link.slice(0, -30));
  await button("Mở link").click();
  await page.getByText("Không đọc được link này").waitFor();
  expect((await page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()))) === before, "something was changed by what could not be read");
  await page.locator("input[type=file]").setInputFiles(file);
  await page.getByRole("heading", { name: "Bạn muốn học tiếp bản nào?" }).waitFor();
  await noBars();
  await fits("two learners to choose from");
  await button("Dùng tiến độ này").click();
  await page.waitForURL("**/mang-theo?xong");
  await button("Đổi lại").waitFor();
  expect(sorted(await saved()) === sorted(sent.main), "the learner of the file is not here");
  expect((await page.evaluate(() => localStorage.getItem("ce:farm:v1"))) === '{"gold":5000}', "the farm was touched");
  await fits("after the change");
  await button("Đổi lại").click();
  await page.waitForFunction((was) => JSON.stringify(Object.entries(localStorage).filter(([k]) => k !== "ce:replaced:v1").sort()) === was, before, { timeout: 5000 }).catch(() => expect(false, "the one before did not come back whole"));

  await page.goto(`${base}${PATH}${new URL(link).hash.slice(0, 200)}`);
  await page.getByText("Link này không còn đủ").waitFor();
  await fits("a link cut on its way");
}
