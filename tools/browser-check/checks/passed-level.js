/**
 * A level passed without its lessons, on a device that reads aloud: its result leads to each part left out. In a full
 * lesson the steps open in any order, and the last one alone does not make a full lesson. A conversation without a
 * recording, as in the pronunciation course, is heard before it is read (full-lesson.js has one with a recording).
 */
export default async function passedLevel({ page, as, goto, screen, main, expect, words, saved, question, tap, misfits, flat, facts }) {
  const COURSE = "tieng-anh-c1";
  // a voice that says any line in a moment: an English one, unless the tab asks for another
  await page.addInitScript(() => {
    const voice = { name: "A voice", voiceURI: "A voice", lang: sessionStorage.getItem("voice") ?? "en-US", default: true, localService: true };
    let now = null;
    const speechSynthesis = Object.assign(new EventTarget(), {
      getVoices: () => [voice],
      speak(said) {
        now = said;
        setTimeout(() => now === said && said.onstart?.(), 5);
        setTimeout(() => now === said && said.onend?.(), 60);
      },
      cancel: () => void (now = null),
    });
    Object.defineProperty(window, "speechSynthesis", { value: speechSynthesis });
    window.SpeechSynthesisUtterance = class {
      constructor(text) {
        this.text = text;
      }
    };
  });
  const fits = async (what) => {
    for (const width of [320, 1280, 360]) {
      await screen(width);
      expect((await misfits()).length === 0, `${what}, ${width}px: ${await misfits()}`);
    }
  };
  const steps = main.getByRole("list", { name: "Các bước của bài" }).getByRole("button");
  const lines = main.locator("[data-line]");
  const bar = "[data-over-page=all]";

  await screen(360);
  await as("on C1", `/hoc/${COURSE}/kiem-tra-cuoi-khoa`);
  await page.waitForSelector("main form");
  for (let n = 0; n < 60; n++) {
    const x = await question();
    if (!x) break;
    if (x.kind === "multiple-choice" || x.kind === "listen-choose") await main.locator("form label, form [role=radio]").nth(x.answer).click();
    else if (x.kind === "fill-blank") await main.getByLabel("Từ còn thiếu").fill(x.answers[0]);
    else if (x.kind === "correct") await main.locator("textarea").fill(x.answers[0]);
    else await tap(x.words);
    await main.getByRole("button", { name: "Kiểm tra", exact: true }).click();
    await main.getByRole("button", { name: /Câu tiếp|Xem kết quả/ }).click();
    await page.waitForTimeout(80);
  }
  const rows = main.locator("section[aria-labelledby=level-gaps] a");
  await rows.first().waitFor();
  facts.rows = (await rows.allInnerTexts()).map(flat);
  expect(/^Từ mới Đã gặp \d+\/\d+ từ; Hội thoại Đã nghe 0\/\d+ bài; Luyện câu Đã luyện câu 0\/\d+ bài; Bài đọc Đã đọc 0\/\d+ bài; Nói và viết Đã nói và viết 0\/\d+ bài$/.test(facts.rows.join("; ")), `what a passed level still lacks: ${facts.rows.join("; ")}`);
  await fits("the result");

  // the row of the conversations opens the first lesson's
  await rows.nth(1).click();
  await page.waitForURL("**/luyen/**");
  const lesson = new URL(page.url()).pathname.replace("/luyen/", "");
  facts.lesson = lesson;
  expect(lesson.startsWith(`${COURSE}/`) && new URL(page.url()).search === "?phan=talk", `the row of the conversations opens ${page.url()}`);

  // a conversation that the device's voice says: first for the ear
  const SPOKEN = "phat-am-ipa/nguyen-am-doi";
  await goto(`/hoc/${SPOKEN}?buoc=hoi-thoai`);
  await main.getByRole("heading", { name: "Bạn nghe được gì?" }).waitFor();
  expect((await words("main [aria-current=step]")).includes("Hội thoại"), `the address opens another step: ${await words("main [aria-current=step]")}`);
  const unheard = await main.evaluate((el) => el.textContent);
  await fits("before it is heard");
  await main.getByRole("button", { name: "Nghe", exact: true }).first().click();
  await lines.first().waitFor({ timeout: 30000 });
  const said = await lines.locator("[lang=en]").allInnerTexts();
  facts.lines = said.length;
  expect(said.every((text) => !unheard.includes(text)), "a line of the conversation is in the page before it was heard");
  const english = await words("[data-line]");
  await main.getByRole("button", { name: "Hiện tiếng Việt" }).click();
  expect((await words("[data-line]")).length > english.length, "what the lines mean is there before it is asked for, or does not come");
  await fits("with its lines");

  // the last step of a full lesson alone
  await goto(`/hoc/${lesson}`);
  await steps.last().click();
  await main.locator("textarea").fill("word ".repeat(300));
  await main.getByRole("button", { name: "Xem bài mẫu để so sánh" }).click();
  await main.getByRole("button", { name: "Đã hoàn thành nhiệm vụ" }).click();
  facts.left = await words(bar);
  expect(/Còn 6 bước nữa là học đầy đủ bài này: Bài giảng, .*Làm bước 1: Bài giảng$/.test(facts.left), `after the last step alone: ${facts.left}`);
  await fits("with steps left out");
  // some people tap twice: the second tap leaves out no step
  const onward = page.locator(bar).getByRole("button").last();
  await onward.dblclick();
  expect((await words("main [aria-current=step]")).includes("Bài giảng"), `the bar does not lead to the first step left out: ${await words("main [aria-current=step]")}`);
  expect((await saved()).lessons[lesson]?.done !== true, "the last step alone makes a full lesson");

  // where nothing reads English, somebody new to the conversation reads it at once
  await page.evaluate((key) => {
    sessionStorage.setItem("voice", "vi-VN");
    localStorage.removeItem(key);
  }, `ce:lesson:v1:${SPOKEN}`);
  await goto(`/hoc/${SPOKEN}?buoc=hoi-thoai`);
  await lines.first().waitFor({ timeout: 10000 }).catch(() => undefined);
  expect((await lines.count()) === said.length, `without an English voice ${await lines.count()} of ${said.length} lines are there`);
  await fits("without an English voice");
}
