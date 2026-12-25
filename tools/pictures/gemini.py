"""
The same as paint.py with Gemini (https://gemini.google.com, signed in), for a day on which Meta AI draws no more:

    python tools/pictures/gemini.py <folder> <like> <name> [<name> ...]

`like`: a picture already drawn, sent along so that the style stays the same. Every picture has a chat of its own, or the
people of the one before come back; three chats at a time. The script goes to .playwright-mcp/gemini.js, for the tool
browser_run_code_unsafe of the Playwright server; it saves <folder>/<name>-<n>.png and returns the files or what went wrong.
"""
import json
import pathlib
import sys

from prompts import every

folder, like, *names = sys.argv[1:]
like = pathlib.Path(like).resolve().as_posix()
folder = pathlib.Path(folder).resolve()
folder.mkdir(parents=True, exist_ok=True)
all_ = every()
BEFORE = (
    "The attached picture shows only the drawing style to follow: the same thick navy outlines, the same flat colours with one soft shadow tone, the same kind of "
    "simple faces. Do not repeat its people, clothes, room or objects. "
)
jobs = [{"name": n, "ask": BEFORE + all_[n], "n": len(list(folder.glob(f"{n}-*.*")))} for n in names]
assert 0 < len(jobs) <= 6, "one to six pictures at a time"
out = pathlib.Path(__file__).resolve().parents[2] / ".playwright-mcp" / "gemini.js"
out.parent.mkdir(exist_ok=True)
out.write_text(
    """async (page) => {
  const { folder, like, jobs } = %s;
  const one = async ({ name, ask, n }) => {
    const g = await page.context().newPage();
    try {
      await g.goto("https://gemini.google.com/app");
      const box = g.locator("div.ql-editor[contenteditable=true]").first();
      await box.waitFor({ timeout: 30000 });
      await g.waitForTimeout(2500);
      await box.click();
      await g.keyboard.insertText(ask);
      await g.locator('input[type=file][accept^="image"]').first().setInputFiles(like);
      await g.waitForTimeout(6000);
      if (!(await g.evaluate(() => [...document.querySelectorAll("img")].some((i) => /^blob:|^data:/.test(i.src))))) return { name, failed: "the picture to go by was not taken" };
      await g.getByRole("button", { name: "Gửi tin nhắn" }).click();
      const drawn = () => g.evaluate(() => [...document.querySelectorAll("model-response img, generated-image img")].filter((i) => i.naturalWidth > 500).length);
      for (const start = Date.now(); Date.now() - start < 150000 && !(await drawn()); ) await g.waitForTimeout(2000);
      if (!(await drawn())) return { name, failed: (await g.evaluate(() => document.querySelector("model-response")?.innerText ?? "")).slice(-300) };
      await g.waitForTimeout(3000);
      await g.locator("model-response img").filter({ visible: true }).last().scrollIntoViewIfNeeded();
      await g.locator("model-response").last().getByRole("button", { name: "Hiện thêm tuỳ chọn" }).first().click();
      const came = g.waitForEvent("download", { timeout: 60000 });
      await g.getByRole("menuitem", { name: "Tải hình ảnh xuống" }).click();
      const file = `${folder}/${name}-${n}.png`;
      await (await came).saveAs(file);
      return { name, file };
    } catch (e) {
      return { name, failed: String(e).slice(0, 300) };
    } finally {
      await g.close();
    }
  };
  const done = [];
  const next = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) done.push(await one(job));
  };
  await Promise.all([next(), next(), next()]);
  return done;
}
"""
    % json.dumps({"folder": folder.as_posix(), "like": like, "jobs": jobs}, ensure_ascii=False),
    encoding="utf-8",
    newline="\n",
)
print(out, len(jobs), "pictures")
