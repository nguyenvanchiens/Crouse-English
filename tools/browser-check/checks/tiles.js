const exercise = (id, words, vi) => ({ id, kind: "exercise", key: id, exercise: { kind: "reorder", id, prompt: "", words, explain: "", meaning: { en: words.join(" "), vi } } });
const build = (id, en, vi, tiles) => ({ id, kind: "build", sentence: { en, vi }, tiles });
/** The longest sentences of the courses, and a short one. */
const SENTENCES = [
  exercise("e1", ["The", "manager", "resigned,", "at", "which", "point", "the", "talks", "collapsed."], "Người quản lý từ chức, và ngay lúc đó các cuộc đàm phán đổ vỡ."),
  exercise("e2", ["Your", "complaint", "has", "been", "passed", "on", "to", "our", "manager."], "Khiếu nại của quý khách đã được chuyển tới quản lý của chúng tôi."),
  build("b1", "Notwithstanding the delays, the project stayed within budget.", "Bất chấp những sự chậm trễ, dự án vẫn nằm trong ngân sách.", ["delays", "the", "budget", "notwithstanding", "project", "the", "within", "calm", "stayed", "only"]),
  build("b2", "The article argues that tourism harms local communities.", "Bài báo lập luận rằng du lịch gây hại cho cộng đồng địa phương.", ["argues", "tourism", "article", "course", "communities", "local", "the", "harms", "overstates", "that"]),
  build("b3", "I am tired.", "Tôi mệt.", ["tired", "am", "is", "I", "are"]),
];

/** A sentence to put together on a small phone: every word is in sight, and nothing moves while the words are placed. */
export default async function tiles({ page, screen, goto, noBars, question, tap, bare, expect, flat, facts }) {
  await screen(360, 640);
  await goto("/offline");
  await page.evaluate((queue) => {
    localStorage.clear();
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    const at = { queue, index: 0, answer: null, graded: null, outcomes: [], resolved: 0, combo: 0, seconds: 0, marks: [], heard: [] };
    localStorage.setItem("ce:session:v1", JSON.stringify({ v: 1, key: "tieng-anh-a1/chao-hoi-va-gioi-thieu/words", day, now: at }));
  }, SENTENCES);
  await goto("/luyen/tieng-anh-a1/chao-hoi-va-gioi-thieu?phan=words");
  await noBars();
  const box = page.getByRole("group", { name: "Câu của bạn" });
  const look = () =>
    page.evaluate(() => {
      const [box, tray] = ["Câu của bạn", "Các từ để chọn"].map((name) => document.querySelector(`main [role=group][aria-label="${name}"]`));
      const bar = document.querySelector("footer").getBoundingClientRect().top;
      const at = [...tray.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
      const { top, bottom, height } = box.getBoundingClientRect();
      const placed = [...box.querySelectorAll("button")].map((b) => b.getBoundingClientRect());
      return {
        under: at.filter((r) => r.bottom > bar).length,
        lowest: Math.min(...at.map((r) => r.height)),
        still: `box ${Math.round(height)}, words from ${Math.round(tray.getBoundingClientRect().top)}`,
        unseen: placed.filter((r) => r.top < top || r.bottom > bottom).length,
        last: placed.length === 0 || (placed.at(-1).top >= top && placed.at(-1).bottom <= bottom),
      };
    });
  for (const { id } of SENTENCES) {
    await page.waitForFunction(() => document.querySelector("main [role=group]"));
    await page.waitForTimeout(400);
    const item = await question();
    expect(item.id === id, `${id} is asked as ${item.id}`);
    const right = item.exercise?.words ?? item.sentence.en.split(" ");
    const start = await look();
    facts[id] = start.still;
    expect(start.under === 0, `${id}: ${start.under} words under the bar at the bottom`);
    expect(start.lowest >= 44, `${id}: a word is ${start.lowest}px high`);
    for (const order of [[...right].reverse(), right]) {
      for (const [n, word] of order.entries()) {
        await tap([word]);
        await page.waitForTimeout(60);
        const now = await look();
        expect(now.still === start.still, `${id}: with ${n + 1} words placed ${now.still}, at first ${start.still}`);
        expect(now.last, `${id}: the word just placed is out of sight in the box`);
        if (order === right) expect(now.unseen === 0, `${id}: ${now.unseen} words of the right sentence out of sight in the box`);
      }
      const said = flat((await box.getByRole("button").allInnerTexts()).join(" "));
      expect(bare(said) === bare(order.join(" ")), `${id}: "${said}" stands in the box`);
      if (order !== right) while (await box.getByRole("button").count()) await box.getByRole("button").first().click();
    }
    await page.getByRole("button", { name: "Kiểm tra" }).click();
    await page.waitForTimeout(500);
    expect((await page.locator("footer [role=status]").innerText()).trim() !== "" && !(await page.getByText("Đáp án đúng:").count()), `${id}: the right sentence is called wrong`);
    await page.getByRole("button", { name: "Tiếp tục" }).click();
  }
}
