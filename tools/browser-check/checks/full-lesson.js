/** The conversation of a full lesson learned by ear: no word of it in the page until it was heard, then its lines, the replies, a role and the real people. */
export default async function fullLesson({ page, as, goto, screen, expect, saved, main, misfits, flat, facts }) {
  const lesson = "tieng-anh-a1/thoi-gian-va-lich-hen";
  const FIRST = "Sorry, I have a meeting on Tuesday.";
  const LAST_REAL = "Lời thoại";
  // the recordings eight times as fast, and a microphone that hears what it is told to
  await page.addInitScript(() => {
    const rate = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "playbackRate");
    Object.defineProperty(HTMLMediaElement.prototype, "playbackRate", { get: rate.get, set(v) { rate.set.call(this, v * 8); } });
    window.SpeechRecognition = window.webkitSpeechRecognition = class {
      start() {
        setTimeout(() => {
          this.onresult?.({ results: [[{ transcript: window.__says ?? "" }]] });
          this.onend?.();
        }, 50);
      }
      abort() {
        this.onend?.();
      }
    };
  });
  /** Opens the lesson at its conversation, as left there. */
  const open = async (more = {}) => {
    await page.evaluate(
      ([key, draft]) => localStorage.setItem(key, JSON.stringify(draft)),
      [`ce:lesson:v1:${lesson}`, { stepIndex: 2, completed: [true, true, false, false, false, false, false], results: {}, exerciseProgress: {}, taskProgress: {}, ...more }],
    );
    await goto(`/hoc/${lesson}`);
    await main.getByRole("heading", { name: LAST_REAL }).first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(400);
  };
  const talk = main.locator("article").first();
  const real = main.locator("article").nth(1);
  const inPage = async (where, text) => (await where.innerHTML()).includes(text);
  const marks = async () => ((await saved("ce:parts:v1"))?.marks?.[lesson] ?? []).join(" ");
  const fits = async (when) => expect((await misfits()).length === 0, `${when}: ${await misfits()}`);
  /** Answers a run of questions to its score. */
  const answerAll = async (where) => {
    for (let n = 0; n < 12; n++) {
      if (!(await where.locator("form").count())) return;
      const form = where.locator("form").first();
      await form.locator("label").first().click();
      await form.getByRole("button", { name: "Kiểm tra" }).click();
      await where.getByRole("button", { name: /^(Câu tiếp|Xem kết quả)$/ }).click();
    }
  };

  for (const width of [360, 1280]) {
    await screen(width);
    await as("newcomer", "/");
    await open();
    await fits("before it is heard");
    expect(!(await inPage(main, FIRST)), "a line of the conversation is in the page before it was heard");
    expect((await main.getByText("Mở ra khi lời thoại đã hiện").count()) === 1, "a role can be played before the lines are shown");
    await talk.getByRole("button", { name: "Nghe", exact: true }).first().click();
    await page.waitForTimeout(600);
    expect((await talk.getByRole("button", { name: "Dừng" }).count()) > 0, "the conversation does not play");
    expect(!(await inPage(main, FIRST)), "its lines come while it is still heard the first time");
    // the other scene of the page makes it stop
    await real.getByRole("button", { name: "Nghe", exact: true }).first().click();
    await page.waitForTimeout(300);
    expect((await talk.getByRole("button", { name: "Dừng" }).count()) === 0, "two scenes play at once");
    await talk.getByRole("button", { name: "Nghe tiếp" }).click();
    await talk.getByText(FIRST, { exact: false }).first().waitFor({ timeout: 20000 });
    expect((await marks()) === "heard:talk", `what is left of it: ${await marks()}`);
    expect((await talk.locator("[role=status]").allInnerTexts()).some((t) => flat(t) === "Đã hiện lời thoại"), "nothing tells that the lines came");
    await fits("with its lines");
    expect((await main.getByRole("button", { name: "Tiếp tục" }).isDisabled()) === true, "the step is over before its questions");

    // playing the first person, once: it takes the time of the conversation
    if (width === 360) await talk.getByRole("button", { name: /^Tôi là/ }).first().click();
    const said = [];
    for (let n = 0; width === 360 && n < 60 && !(await talk.getByText(/^Xong vai/).count()); n++) {
      if (await talk.getByText("Đến lượt bạn", { exact: true }).count()) {
        const line = talk.getByText("Đến lượt bạn", { exact: true }).locator("xpath=..").locator("[lang=en]");
        const text = await line.innerText();
        if (!said.includes(text)) {
          said.push(text);
          await page.evaluate((t) => (window.__says = t), text);
          await talk.getByRole("button", { name: "Nói câu của tôi" }).click();
          await talk.getByText("Rất tốt! Khớp 100%").waitFor({ timeout: 3000 });
          if (said.length === 1) await fits("a role being played");
          await talk.getByRole("button", { name: "Câu tiếp" }).last().click();
        }
      }
      await page.waitForTimeout(200);
    }
    if (width === 360) facts[`said at ${width}`] = said.length;
    if (width === 360) expect(said.length > 2 && (await talk.getByText(/^Xong vai/).count()) === 1, `the role does not come to its end: ${said.length} lines said`);

    // the questions, then the real people
    await answerAll(talk);
    expect((await talk.getByText(/Bạn làm đúng \d\/\d câu/).count()) === 2, "the questions and the replies do not both come to their score");
    expect((await main.getByRole("button", { name: "Tiếp tục" }).isEnabled()) === true, "the step is not over after its questions");
    const seen = await real.getByRole("button", { name: "Hiện chữ" }).count();
    expect(seen === 1, "the lines of the real people are shown before they were heard");
    await answerAll(real);
    expect((await marks()).split(" ").includes("hear"), `the questions about the real people leave nothing: ${await marks()}`);
    expect((await real.getByRole("button", { name: "Hiện chữ" }).count()) === 0, "their lines do not come after the questions");
    await fits("at its end");

    // come back to
    await goto(`/hoc/${lesson}`);
    await talk.getByText(FIRST, { exact: false }).first().waitFor({ timeout: 20000 });
    expect((await main.getByText(/Bạn làm đúng \d\/\d câu/).count()) === 3, "coming back loses a score");
  }

  // from far down the contents of a course the lesson opens at its top
  await as("newcomer", "/khoa-hoc/tieng-anh-a2");
  const far = page.locator('main a[href^="/hoc/tieng-anh-a2/"]:visible').last();
  await far.scrollIntoViewIfNeeded();
  expect((await page.evaluate(() => scrollY)) > 1000, "the contents of a course are not long enough to tell");
  await far.click();
  await page.waitForURL("**/hoc/tieng-anh-a2/**");
  await page.waitForTimeout(900);
  expect((await page.evaluate(() => scrollY)) === 0, `a lesson opens ${await page.evaluate(() => scrollY)}px down`);

  // a place kept from when there were more questions; asked to show the lines
  await as("newcomer", "/");
  await open({ exerciseProgress: { 2: { i: 9, correct: 3, score: null } } });
  expect((await talk.getByText(/^Câu 1\/\d$/).count()) >= 1, "a place that is no more does not open on the first question");
  await talk.getByRole("button", { name: "Hiện chữ" }).click();
  await page.waitForTimeout(200);
  expect(await inPage(talk, FIRST), "\"Hiện chữ\" does not show the lines");
  expect((await page.evaluate(() => document.activeElement?.textContent)) === "Lời thoại", "the keyboard is lost when the lines come");
  expect((await marks()) === "", `lines shown without being heard leave a mark: ${await marks()}`);
}
