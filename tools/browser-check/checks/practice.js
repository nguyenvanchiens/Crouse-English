/** A review from the home page to its end, one question not heard on the way; then a lesson practised until it is behind the learner. */
export default async function practice({ page, as, goto, words, answer, screen, expect, saved, question, play, footTap, ending, flat, facts }) {
  await screen(360);
  await as("words due", "/");
  await page.getByRole("link", { name: "Ôn ngay · 5 phút" }).click();
  await page.waitForURL("**/luyen/on-tap");
  let deaf = false;
  const kinds = await play(
    (_, n) => n % 6 !== 2,
    async (item) => {
      if (deaf) expect(item.kind !== "hear" && item.kind !== "listen", "a question by ear after \"Không nghe được\"");
      if (deaf || item.kind !== "hear") return false;
      deaf = true;
      await footTap(page.getByRole("button", { name: "Không nghe được" }));
      await page.waitForTimeout(150);
      const now = await question();
      expect(now.kind !== "hear" && now.key === item.key, "the word not heard is not asked by reading");
      return true;
    },
  );
  expect(deaf, "no question by ear in a review");
  facts.review = kinds.join(" ");
  let ends = await ending();
  expect(ends.some((t) => t.includes("Mai có gì?")), "a review ends without a word on tomorrow");
  facts.afterReview = ends.at(-1).slice(0, 300);
  const reviewed = await saved();
  expect(reviewed.reviews.n === 1 && reviewed.streak.current === 5, `saved after a review: ${JSON.stringify([reviewed.reviews, reviewed.streak])}`);

  await as("a lesson begun", "/");
  const before = Object.keys((await saved()).practiced);
  await page.getByRole("link", { name: /^Học phần \d · 5 phút$/ }).first().click();
  await page.waitForURL("**/luyen/tieng-anh-a1/**");
  facts.lesson = (await play((_, n) => n % 8 !== 5)).join(" ");
  ends = await ending();
  const { practiced } = await saved();
  const lesson = page.url().split("/luyen/")[1].split("?")[0];
  expect(before.includes(lesson) && practiced[lesson].n === 2, `the wrong lesson was practised: ${lesson}`);
  // what the site of before lessons had parts left keeps its words, and the second part is done
  const marks = (await saved("ce:parts:v1")).marks[lesson];
  expect(marks.includes("words") && marks.includes("talk"), `left by the second part: ${marks}`);
  expect(ends.some((t) => t.includes("phần 2/5")), `the end does not name the part: ${flat(ends[0]).slice(0, 200)}`);
  expect((await saved("ce:review:v1")) !== null, "no second copy of what an older version of the site would drop");
  facts.afterLesson = ends[0].slice(0, 300);

  // left once more on a day that counts already: nobody is told that it does not
  await goto(`/luyen/${lesson}?phan=read`);
  await play(() => true, async () => {
    throw new Error("enough");
  }).catch(() => undefined);
  await answer(await question(), true);
  await page.getByRole("button", { name: "Thoát bài luyện" }).click();
  facts.quit = await words("dialog[open]");
  expect(facts.quit.includes("đã được tính") && !facts.quit.includes("mới được tính"), `asked before leaving: ${facts.quit}`);
}
