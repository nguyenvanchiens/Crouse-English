"""
Writes a script for the browser that asks Meta AI (https://www.meta.ai, signed in) for some of the pictures and saves
them as they come:

    python tools/pictures/paint.py <chat> <folder> [like=<picture>] <name> [<name> ...]

`chat`: "new", or the address of a chat to go on with; pictures asked for in one chat keep one style, and the mascot
keeps its face only in its own. `folder`: where they are saved, as <name>-<n>.webp. The script goes to
.playwright-mcp/paint.js: give that path to the tool browser_run_code_unsafe of the Playwright server. It returns the
chat's address, and for each picture its files or what went wrong. `like`: a picture sent along with every sentence, for
one more pose of the mascot in a new chat; 600 pixels wide at most, so that it is not taken for the answer. About 20
seconds a picture: no more than six at a time.
One that comes too late is looked for once more after the last.
"""
import json
import pathlib
import sys

from prompts import every

chat, folder, *names = sys.argv[1:]
like = pathlib.Path(names.pop(0)[5:]).resolve().as_posix() if names[0].startswith("like=") else None
all_ = every()
jobs = [{"name": n, "ask": all_[n]} for n in names]
assert 0 < len(jobs) <= 6, "one to six pictures at a time"
folder = pathlib.Path(folder).resolve()
folder.mkdir(parents=True, exist_ok=True)
for job in jobs:
    job["n"] = len(list(folder.glob(f"{job['name']}-*.webp")))
out = pathlib.Path(__file__).resolve().parents[2] / ".playwright-mcp" / "paint.js"
out.write_text(
    """async (page) => {
  const { chat, folder, like, jobs } = %s;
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
"""
    % json.dumps({"chat": chat, "folder": folder.as_posix(), "like": like, "jobs": jobs}, ensure_ascii=False),
    encoding="utf-8",
    newline="\n",
)
print(out, len(jobs), "pictures")
