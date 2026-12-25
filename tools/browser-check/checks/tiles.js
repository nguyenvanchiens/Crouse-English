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

const LONG = ["counterproductive", "misunderstanding", "comprehensiveness", "straightforward"].map((w) => ({ w, ipa: "/x/", vi: w === "straightforward" ? "dễ hiểu" : "nghiêng nghiêng" }));
/** Long words, asked in every way that puts them in half a phone's width or beside a button. */
const NARROW = [
  { id: "n1", kind: "meaning", word: LONG[0], key: "n1", options: ["một", "hai", "ba", "bốn"], answer: 0 },
  { id: "n2", kind: "recall", word: LONG[0], key: "n2", options: LONG.map((x) => x.w), answer: 0 },
  { id: "n3", kind: "listen", word: LONG[1], key: "n3", options: LONG.map((x) => x.w), answer: 1 },
  { id: "n4", kind: "pairs", pairs: LONG.map((word) => ({ key: word.w, word })) },
];

/**
 * A small phone. A sentence to put together: every word is in sight, and nothing moves while the words are placed.
 * Long words: each stays inside its box.
 */
export default async function tiles({ page, screen, goto, noBars, question, tap, bare, expect, flat, facts }) {
  const open = async (queue) => {
    await goto("/offline");
    await page.evaluate((queue) => {
      localStorage.clear();
      const now = new Date();
      const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
      const at = { queue, index: 0, answer: null, graded: null, outcomes: [], resolved: 0, combo: 0, seconds: 0, marks: [], heard: [] };
      localStorage.setItem("ce:session:v1", JSON.stringify({ v: 1, key: "tieng-anh-a1/chao-hoi-va-gioi-thieu/words", day, now: at }));
    }, queue);
    await goto("/luyen/tieng-anh-a1/chao-hoi-va-gioi-thieu?phan=words");
    await noBars();
  };
  /** Letters that stand nearer than this to the edge of their box, or outside it. */
  const EDGE = 6;
  for (const width of [320, 360]) {
    await screen(width, 640);
    for (const item of NARROW) {
      await open([item]);
      await page.waitForFunction(() => document.querySelector("main button, main [lang=en]"));
      await page.waitForTimeout(400);
      const out = await page.evaluate((edge) => {
        const words = [...document.querySelectorAll("main li button"), ...document.querySelectorAll("main p[lang=en]")];
        const over = [];
        for (const el of words) {
          const text = document.createRange();
          text.selectNodeContents(el);
          const [letters, box] = [Math.max(...[...text.getClientRects()].map((r) => r.right)), (el.matches("button") ? Math.min(el.getBoundingClientRect().right, el.closest("ul").getBoundingClientRect().right) : innerWidth) - edge];
          if (letters > box) over.push(`${el.innerText.trim()} by ${Math.round(letters - box)}px`);
        }
        return { over, asked: words.length };
      }, EDGE);
      expect(out.asked >= 4, `${item.id}, ${width}px: nothing to look at`);
      expect(out.over.length === 0, `${item.id}, ${width}px, over the edge: ${out.over.join(", ")}`);
    }
  }

  await screen(360, 640);
  await open(SENTENCES);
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
