import { readFileSync } from "node:fs";

/** Exam practice from the home page to its end: heard, answered on one sheet, marked; then a text, a drill, a talk and a discussion; and a recording that does not come. */
export default async function examSets({ page, as, goto, screen, expect, saved, main, misfits, words, facts }) {
  const setOf = (slug) => JSON.parse(readFileSync(`src/content/exam-sets/data/${slug}.json`, "utf8"));
  const fits = async (when) => expect((await misfits()).length === 0, `${when}: ${await misfits()}`);
  const marks = async (slug) => ((await saved("ce:parts:v1"))?.marks?.[`truyen/${slug}`] ?? []).join(" ");
  const button = (name) => main.getByRole("button", { name, exact: true });
  /** Answers a sheet, all right but the first, and has it marked. */
  const answerSheet = async (items, where) => {
    for (const [i, x] of items.entries()) {
      const wrong = i === 0;
      if (x.kind === "multiple-choice") await main.locator(`input[name="${x.id}"]`).nth(wrong ? (x.answer + 1) % x.options.length : x.answer).check({ force: true });
      else await main.getByLabel(`Câu ${i + 1}, chỗ trống`).fill(wrong ? "zzz" : x.answers.at(-1));
    }
    await fits(`${where}, answered`);
    await button("Chấm bài").click();
    await main.getByText(`Đúng ${items.length - 1}/${items.length} câu`).waitFor({ timeout: 5000 }).catch(async () => expect(false, `${where}: the sheet says ${(await words("main")).match(/Đúng \d+\/\d+ câu/)}`));
    await fits(`${where}, marked`);
  };
  const open = async (slug, name) => {
    await goto(`/luyen-thi/${slug}`);
    await button(name).first().waitFor({ timeout: 20000 });
    await button(name).first().click();
  };

  for (const width of [320, 1280]) {
    await screen(width);
    await as("a set next", "/");
    const way = main.locator('a[href^="/luyen-thi/"]').first();
    await way.waitFor({ timeout: 10000 });
    await fits(`the home page with exam practice at ${width}px`);
    await way.click();
    await page.waitForURL("**/luyen-thi/*");
    const slug = new URL(page.url()).pathname.split("/").at(-1);
    const set = setOf(slug);
    await button("Làm bài").waitFor({ timeout: 20000 });
    await fits(`how a task goes, at ${width}px`);
    await button("Làm bài").click();
    for (const [i, p] of set.parts.entries()) {
      const where = `${slug}, part ${i + 1}, ${width}px`;
      expect(p.kind === "listen", `${where} is of another kind`);
      await button("Nghe").waitFor({ timeout: 20000 });
      expect(!(await words("main")).includes(p.lines[0].en.slice(0, 40)), `${where}: its lines are shown before it is answered`);
      if (i === 0) {
        await button("Nghe").click();
        await page.waitForFunction(() => /0:0[1-9]/.test(document.querySelector("main .sticky")?.textContent ?? ""), undefined, { timeout: 15000 }).catch(() => expect(false, `${where}: it does not play`));
        await button("Dừng").click();
        // left in the middle, and come back to
        await main.getByLabel("Câu 1, chỗ trống").fill("abc");
        await page.reload();
        await button("Nghe").waitFor({ timeout: 20000 });
        expect((await main.getByLabel("Câu 1, chỗ trống").inputValue()) === "abc", `${where}: what was written is gone after a reload`);
      }
      await answerSheet(p.items, where);
      expect((await words("main")).includes(p.lines[0].en.slice(0, 40)), `${where}: its lines are not shown after it`);
      expect((await marks(slug)).split(" ").includes(`p${i + 1}`), `${where} leaves ${await marks(slug)}`);
      if (i + 1 < set.parts.length) await button(`Sang bài ${i + 2}`).click();
    }
    expect(/\bread day:\S+/.test(await marks(slug)), `all of it done leaves ${await marks(slug)}`);
    await main.getByRole("region", { name: "Làm gì tiếp" }).waitFor({ timeout: 5000 });
    await fits("the end of a set");
    facts[`at ${width}`] = { slug, marks: await marks(slug) };
    await goto("/");
    await page.waitForTimeout(500);
    expect((await main.locator('a[href^="/luyen-thi/"].btn').count()) === 0, "another set comes on the same day");

    // a text with sentences taken out: a tap says what a word means
    const gaps = setOf("thi-c1-dat-cau-vao-bai");
    await open("thi-c1-dat-cau-vao-bai", "Làm bài");
    await main.locator("[role=button]").first().click();
    expect(/: \S/.test(await main.locator("[role=status]").first().innerText()), "a tapped word does not say what it means");
    await answerSheet(gaps.parts[0].items, `a text with gaps, ${width}px`);

    // two pictures, a talk, the examiner's question, the model
    const talk = setOf("thi-b2-hai-buc-tranh");
    await open("thi-b2-hai-buc-tranh", "Bài 1");
    await page.waitForFunction(() => [...document.querySelectorAll("main figure img")].length === 2 && [...document.querySelectorAll("main figure img")].every((x) => x.complete && x.naturalWidth > 0), undefined, { timeout: 10000 }).catch(() => expect(false, "the two pictures do not come"));
    await fits(`two pictures, ${width}px`);
    expect(!(await words("main")).includes(talk.parts[0].model[0].slice(0, 40)), "the model is shown before the talk");
    await button("Tôi nói xong rồi").click();
    await main.getByRole("button", { name: "Trả lời xong, xem mẫu" }).first().click();
    const said = await words("main");
    expect(said.includes(talk.parts[0].model[0].slice(0, 40)) && said.includes(talk.parts[0].follow[0].q), "the model or the question asked after does not come");
    await fits(`a talk given, ${width}px`);

    // a discussion: a turn at a time, to its end
    const talked = setOf("thi-b2-ban-va-chon").parts.find((p) => p.kind === "discuss");
    await open("thi-b2-ban-va-chon", "Bài 1");
    await button("Nghe người kia nói").click();
    await button("Dừng").waitFor({ timeout: 10000 }).catch(() => expect(false, "the partner's line does not play"));
    for (const [i, t] of talked.turns.entries()) {
      expect(!(await words("main")).includes(t.model.slice(0, 40)), `turn ${i + 1}: an answer is shown before one is given`);
      await button("Tôi đáp rồi, xem mẫu").click();
      expect((await words("main")).includes(t.model.slice(0, 40)), `turn ${i + 1}: no answer to compare with`);
    }
    await button("Thảo luận lại từ đầu").waitFor({ timeout: 5000 });
    expect((await marks("thi-b2-ban-va-chon")).split(" ").includes("p1"), "a discussion had to its end leaves nothing");
    await fits(`a discussion over, ${width}px`);

    // a text to write from notes: the model comes only after enough words, and what was written is kept
    const essay = setOf("thi-c1-viet-bai-tu-ghi-chu");
    const toWrite = essay.parts.findIndex((p) => p.kind === "write");
    await open("thi-c1-viet-bai-tu-ghi-chu", essay.parts.length === 1 ? "Làm bài" : `Bài ${toWrite + 1}`);
    expect((await words("main")).includes(essay.parts[toWrite].given[0].lines[0].slice(0, 30)), "the notes to write from are not shown");
    expect(await button("Xem bài mẫu để so sánh").isDisabled(), "the model can be seen before anything is written");
    await main.locator("textarea").fill("This is one of many words. ".repeat(Math.ceil(essay.parts[toWrite].minWords / 6)));
    await page.reload();
    await button("Xem bài mẫu để so sánh").click({ timeout: 20000 });
    expect((await words("main")).includes(essay.parts[toWrite].model.slice(0, 40)), "the model text does not come");
    await fits(`a text written, ${width}px`);
    await button("Đã hoàn thành nhiệm vụ").click();
    expect((await marks("thi-c1-viet-bai-tu-ghi-chu")).split(" ").includes(`p${toWrite + 1}`), "a text written leaves nothing");
    // a part passed over is asked for at the last one, and what was done counts as a day of study already
    await button(`Bài ${essay.parts.length}`).click();
    await main.getByRole("button", { name: "Làm nốt bài 1, chưa xong" }).click();
    expect((await main.getByRole("button", { name: "Bài 1", exact: true }).getAttribute("aria-current")) === "step", "the part passed over does not open");

    // phrases to learn, then exercises
    await open("thi-b2-cum-dong-tu", "Bài 1");
    await main.getByText(/^Câu 1\/\d+$/).waitFor({ timeout: 5000 });
    await fits(`phrases and exercises, ${width}px`);
  }

  // put aside: the day goes on without it
  await as("a set next", "/");
  await main.getByRole("button", { name: /^Để sau/ }).click();
  await page.waitForTimeout(400);
  expect((await main.locator('a[href^="/luyen-thi/"].btn').count()) === 0, "a set put aside is still asked for");
}
