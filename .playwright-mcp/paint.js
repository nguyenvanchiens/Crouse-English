async (page) => {
  const { chat, folder, like, jobs } = {"chat": "new", "folder": "C:/Users/admin/AppData/Local/Temp/claude/s/185406330359/scratchpad/b2c1/meta", "like": null, "jobs": [{"name": "scene-tiec-nuoi-va-gia-dinh", "ask": "Create an image: a small meeting room. A Vietnamese man of about forty with short black hair, square glasses and a dark-red polo shirt, the team leader, sits on the left at a table, scratches his forehead and holds a pen over a blank notebook; a British woman with long wavy red hair and a teal jacket sits across the corner, holds up a phone whose screen shows only a big orange warning triangle and explains with one open hand. Between them a small paper rocket lies on its side beside two empty coffee cups. A little space above their heads, the room fills the whole picture. Style: flat cartoon illustration, friendly and simple, like a cheerful language app: thick dark navy outlines, solid colours with one soft shadow tone, palette of sky blue, sun yellow, tangerine orange, leaf green, soft purple and cream. Adults with simple friendly faces and correct hands. Clean, uncluttered background, no clocks. Absolutely no text, letters, numbers, logos or writing anywhere, no speech bubbles. Wide 16:9 landscape, the people in the middle of the picture, seen from the knees up.", "n": 0}, {"name": "scene-thuyet-trinh", "ask": "Create an image: a small meeting room in the late afternoon. On the left a Vietnamese woman in her thirties with a low black ponytail and an emerald-green blazer stands beside a big screen, shows it with one open hand and holds a small remote control in the other; on the screen only one big blue water drop, no writing. On the right a tanned Australian man with ginger hair, a ginger beard and an orange polo shirt sits at the table, listens and raises one flat hand in a friendly way, smiling. On the table a white water filter with a blue tap and two glasses of water. A little space above their heads, the room fills the whole picture. Style: flat cartoon illustration, friendly and simple, like a cheerful language app: thick dark navy outlines, solid colours with one soft shadow tone, palette of sky blue, sun yellow, tangerine orange, leaf green, soft purple and cream. Adults with simple friendly faces and correct hands. Clean, uncluttered background, no clocks. Absolutely no text, letters, numbers, logos or writing anywhere, no speech bubbles. Wide 16:9 landscape, the people in the middle of the picture, seen from the knees up.", "n": 0}]};
  const asked = () => page.evaluate(() => [...document.querySelectorAll("[data-user-message]")].map((m) => m.dataset.messageId));
  // the pictures of the answer to one sentence, which stands after it; none is loaded before it is scrolled to
  const answer = (id) =>
    page.evaluate((id) => {
      const it = document.querySelector(`[data-message-id="${id}"]`)?.nextElementSibling;
      const pics = [...(it?.querySelectorAll("img") ?? [])].filter((i) => /fbcdn/.test(i.src));
      (pics.at(-1) ?? it)?.scrollIntoView({ block: "center" });
      return pics.filter((i) => i.naturalWidth > 600).map((i) => i.src);
    }, id);
  const wait = async (id, long) => {
    for (const start = Date.now(); Date.now() - start < long; await page.waitForTimeout(1500)) {
      if ((await answer(id)).length === 0) continue;
      await page.waitForTimeout(2000);
      return answer(id);
    }
    return [];
  };
  const save = async (name, n, srcs) => {
    const files = [];
    for (const [i, src] of srcs.entries()) {
      const came = page.waitForEvent("download", { timeout: 20000 });
      await page.evaluate(async (u) => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(await (await fetch(u)).blob());
        a.download = "picture.webp";
        document.body.append(a);
        a.click();
        a.remove();
      }, src);
      const file = `${folder}/${name}-${n + i}.webp`;
      await (await came).saveAs(file);
      files.push(file);
    }
    return files;
  };
  const at = chat === "new" ? "https://www.meta.ai/" : chat;
  if (page.url() !== at) {
    await page.goto(at);
    await page.waitForTimeout(5000);
  }
  const done = [];
  for (const { name, ask, n } of jobs) {
    const before = new Set(await asked());
    const box = page.locator("div[role=textbox][data-testid=composer-input]").first();
    await box.click();
    await box.fill(ask);
    // after the words: filling the box throws out a picture that is already in it
    if (like) {
      await page.locator("input[type=file]").first().setInputFiles(like);
      await page.waitForTimeout(7000);
      if ((await page.locator("img[src^='blob:']").count()) === 0) {
        done.push({ name, failed: "the picture to go by was not taken" });
        break;
      }
      await box.click();
    }
    await page.keyboard.press("Enter");
    let id;
    for (let i = 0; i < 40 && !id; i++) {
      await page.waitForTimeout(500);
      id = (await asked()).findLast((m) => !before.has(m));
    }
    // some take over a minute
    const files = id ? await save(name, n, await wait(id, 120000)) : [];
    done.push(files.length ? { name, files } : { name, n, id, failed: (await page.evaluate(() => document.body.innerText)).slice(-300) });
  }
  for (const late of done.filter((d) => d.id)) {
    const files = await save(late.name, late.n, await wait(late.id, 30000));
    if (files.length) Object.assign(late, { files, failed: undefined });
  }
  return { chat: page.url(), done };
}
