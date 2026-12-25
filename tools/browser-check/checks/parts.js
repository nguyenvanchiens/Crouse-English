/** A lesson learned in its five short sessions, one after the other, by the button of the home page alone. */
export default async function parts({ page, as, goto, screen, expect, saved, play, ending, misfits, facts }) {
  await screen(360);
  await as("first part done", "/");
  const names = ["words", "talk", "hear", "read", "own"];
  let lesson = null;
  for (const [i, part] of names.entries()) {
    if (i === 0) continue;
    const link = page.locator("section[aria-labelledby=today-title] a.btn").first();
    await link.waitFor();
    const says = (await link.innerText()).trim();
    if (!says.startsWith(`Học phần ${i + 1}`)) {
      // old words come first some of the time: the lesson goes on after them
      expect(says.startsWith("Ôn ngay"), `the button says "${says}" when part ${i + 1} is next`);
      await link.click();
      await play(() => true);
      await ending();
      await goto("/");
    }
    await page.locator("section[aria-labelledby=today-title] a.btn").first().click();
    await page.waitForURL("**/luyen/tieng-anh-a1/**");
    const [here, asked] = page.url().split("/luyen/")[1].split("?phan=");
    lesson ??= here;
    expect(here === lesson && asked === part, `part ${i + 1} opens ${page.url()}`);
    let fits = [];
    const kinds = await play(
      () => true,
      async () => {
        fits.push(...(await misfits()));
        return false;
      },
    );
    facts[part] = kinds.join(" ");
    expect(fits.length === 0, `${part}: ${fits.slice(0, 3)}`);
    const ends = await ending();
    expect(ends.some((t) => t.includes(i === names.length - 1 ? "Đủ 5 phần" : `phần ${i + 1}/5`)), `the end of ${part} does not name it: ${ends[0].slice(0, 200)}`);
    expect((await saved("ce:parts:v1")).marks[lesson].includes(part), `${part} leaves no mark`);
    await goto("/");
  }
  const next = await page.locator("section[aria-labelledby=today-title] a.btn").first().getAttribute("href");
  expect(!next.includes(lesson), `with all five done the button still leads to it: ${next}`);
}
