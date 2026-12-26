/** The pages of TOEIC and IELTS: every question can be answered, every recording is there, the drawings load, the clock runs. */
export default async function examTry({ page, base, failures, facts }) {
  const fail = (why) => failures.push(why);
  for (const [path, all] of [["toeic", 15], ["ielts", 7]]) {
    await page.goto(`${base}/khoa-hoc/${path}`, { waitUntil: "networkidle" });
    await page.evaluate(() => document.querySelectorAll("main details").forEach((d) => (d.open = true)));
    const heard = await page.locator("audio").evaluateAll(async (xs) => Promise.all(xs.map(async (a) => (await fetch(a.src)).ok)));
    if (heard.length === 0 || heard.includes(false)) fail(`${path}: a recording is missing: ${heard}`);
    // the first letter of each question: some right, some wrong
    const lists = page.locator("details ul:has(> li > button)");
    const n = await lists.count();
    for (let i = 0; i < n; i++) await lists.nth(i).locator("button").first().click();
    const said = await page.getByText(/^Đúng \d+\/\d+ câu đã làm/).innerText();
    if (n !== all || !said.includes(`/${all} câu`) || !said.includes("Nên luyện thêm")) fail(`${path}: ${n} questions, "${said}"`);
    const blank = await page.locator("main img").evaluateAll(async (xs) => { for (const x of xs) { x.scrollIntoView(); await x.decode().catch(() => {}); } return xs.filter((x) => !x.naturalWidth).length; });
    if (blank > 0) fail(`${path}: ${blank} drawings did not load`);
    facts[path] = said;
  }
  await page.getByRole("button", { name: "Nói 2 phút" }).click();
  await page.waitForTimeout(1600);
  if (!(await page.getByText(/^1:5\d$/).count())) fail("the clock of two minutes does not run");
}
