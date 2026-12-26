/**
 * What the site sends is what a newcomer sees: the same words with the page still asleep (no script run yet) as once it
 * is awake. A page that sends an outline only keeps a slow phone waiting, and shows a search engine nothing.
 */
export default async function sent({ page, as, screen, expect, facts, base }) {
  // [address, how much of what it shows in the end must be there from the start]; questions are turned round by chance, so they come later
  const LIST = [
    ["/", 0.9], ["/khoa-hoc", 0.9], ["/khoa-hoc/tieng-anh-a1", 0.9], ["/khoa-hoc/phat-am-ipa", 0.9], ["/hoc/tieng-anh-a1/chao-hoi-va-gioi-thieu", 0.9], ["/hoc/tieng-anh-c1/bang-thai-cach", 0.9],
    ["/bat-dau", 0.9], ["/nghe", 0.9], ["/thi", 0.9], ["/thi-thu-a1", 0.9], ["/ngu-phap", 0.9], ["/bang-ipa", 0.9], ["/tu-vung", 0.9], ["/tu-vung/tieng-anh-a1", 0.9], ["/kiem-tra-trinh-do", 0.9], ["/cai-app", 0.9],
  ];
  const asleep = await page.context().browser().newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 740 } });
  const still = await asleep.newPage();
  const lines = (text) => text.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  await screen(360);
  for (const [path, share] of LIST) {
    await still.goto(base + path);
    const before = lines(await still.locator("main").first().innerText());
    await as("newcomer", path);
    await page.waitForTimeout(400);
    const after = lines(await page.locator("main").first().innerText());
    const [was, is] = [new Set(before), new Set(after)];
    const kept = after.filter((l) => was.has(l)).length / Math.max(1, after.length);
    const gone = before.filter((l) => !is.has(l));
    facts[path] = `${Math.round(kept * 100)}% of ${after.length} lines were sent; ${gone.length} gone: ${gone.slice(0, 4).join(" | ").slice(0, 160)}`;
    expect(kept >= share, `${path}: only ${Math.round(kept * 100)}% of what a newcomer sees was sent with it, first missing: ${after.filter((l) => !was.has(l)).slice(0, 3).join(" | ").slice(0, 200)}`);
  }
  await asleep.close();
}
