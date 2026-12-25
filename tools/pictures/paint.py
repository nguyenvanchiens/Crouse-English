"""
Writes a script for the browser that asks Meta AI (https://www.meta.ai, signed in) for some of the pictures and saves
them as they come:

    python tools/pictures/paint.py <chat> <folder> <name> [<name> ...]

`chat`: "new", or the address of a chat to go on with; pictures asked for in one chat keep one style, and the mascot
keeps its face only in its own. `folder`: where they are saved, as <name>-<n>.webp. The script goes to
.playwright-mcp/paint.js: give that path to the tool browser_run_code_unsafe of the Playwright server. It returns the
chat's address, and for each picture its files or what went wrong. About 20 seconds a picture: no more than six at a time.
A picture that comes too late is saved under the next name: look at them before believing the names.
"""
import json
import pathlib
import sys

from prompts import every

chat, folder, *names = sys.argv[1:]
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
  const { chat, folder, jobs } = %s;
  const pics = () => page.evaluate(() => [...document.querySelectorAll("img")].filter((i) => /fbcdn/.test(i.src) && i.naturalWidth > 600).map((i) => i.src));
  const at = chat === "new" ? "https://www.meta.ai/" : chat;
  if (page.url() !== at) {
    await page.goto(at);
    await page.waitForTimeout(5000);
  }
  const done = [];
  for (const { name, ask, n } of jobs) {
    const before = new Set(await pics());
    const box = page.locator("div[role=textbox][data-testid=composer-input]").first();
    await box.click();
    await box.fill(ask);
    await page.keyboard.press("Enter");
    const start = Date.now();
    let fresh = [];
    // some take over a minute, and one below the fold is not loaded until it is scrolled to
    while (Date.now() - start < 150000 && fresh.length === 0) {
      await page.waitForTimeout(1500);
      await page.mouse.wheel(0, 4000);
      fresh = (await pics()).filter((s) => !before.has(s));
    }
    await page.waitForTimeout(2000);
    fresh = (await pics()).filter((s) => !before.has(s));
    const files = [];
    for (const [i, src] of fresh.entries()) {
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
    done.push(files.length ? { name, files } : { name, failed: (await page.evaluate(() => document.body.innerText)).slice(-300) });
  }
  return { chat: page.url(), done };
}
"""
    % json.dumps({"chat": chat, "folder": folder.as_posix(), "jobs": jobs}, ensure_ascii=False),
    encoding="utf-8",
    newline="\n",
)
print(out, len(jobs), "pictures")
