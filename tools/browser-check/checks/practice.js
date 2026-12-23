/** A review from the home page to its end, one question not heard on the way; then a lesson practised until it is behind the learner. */
export default async function practice({ page, as, screen, expect, saved, question, play, ending, flat, facts }) {
  await screen(360);
  await as("words due", "/");
  await page.getByRole("link", { name: "Ôn ngay · 3 phút" }).click();
  await page.waitForURL("**/luyen/on-tap");
  let deaf = false;
  const kinds = await play(
    (_, n) => n % 6 !== 2,
    async (item) => {
      if (deaf) expect(item.kind !== "hear" && item.kind !== "listen", "a question by ear after \"Không nghe được\"");
      if (deaf || item.kind !== "hear") return false;
      deaf = true;
      await page.getByRole("button", { name: "Không nghe được" }).click();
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
  await page.getByRole("link", { name: "Luyện nhanh · 3 phút" }).first().click();
  await page.waitForURL("**/luyen/tieng-anh-a1/**");
  facts.lesson = (await play((_, n) => n % 8 !== 5)).join(" ");
  ends = await ending();
  const { practiced } = await saved();
  const lesson = page.url().split("/luyen/")[1];
  expect(before.includes(lesson) && practiced[lesson].n === 2, `the wrong lesson was practised: ${lesson}`);
  expect(practiced[lesson].covered === ends.some((t) => t.includes("Đã qua bài này!")), `behind the learner: ${practiced[lesson].covered}, but the screen says ${flat(ends[0]).slice(0, 200)}`);
  expect((await saved("ce:review:v1")) !== null, "no second copy of what an older version of the site would drop");
  facts.afterLesson = ends[0].slice(0, 300);
}
