/**
 * What every check works with. make.mjs sends it to the browser's runner as text, so it uses nothing from outside
 * itself. `learners`: see learners.ts.
 */
export function kit(page, { base, learners }) {
  const failures = [];
  const errors = [];
  const facts = {};
  const expect = (ok, what) => void (ok || failures.push(what));
  const main = page.locator("main");
  const flat = (text) => text.replace(/\s+/g, " ").trim();
  const goto = (path) => page.goto(base + path);
  const screen = (width, height = 740) => page.setViewportSize({ width, height });
  const words = async (where = "main", p = page) => flat(await p.locator(where).first().innerText());
  const saved = (key = "ce:progress:v1") => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key);
  const swap = (to) => page.request.get(`${base}/__swap?to=${to}`).then((r) => r.text());
  /** a phone's scroll bar takes no room */
  const noBars = () => page.addStyleTag({ content: "::-webkit-scrollbar{display:none}" });

  /** Opens a page as one of the learners, with nothing else saved. */
  const as = async (name, path) => {
    await page.bringToFront();
    await goto("/offline");
    await page.evaluate(({ saved, parts }) => {
      localStorage.clear();
      if (saved) localStorage.setItem("ce:progress:v1", saved);
      if (parts) localStorage.setItem("ce:parts:v1", parts);
    }, learners[name]);
    await goto(path);
    await page.waitForLoadState("networkidle").catch(() => undefined);
    await noBars();
  };

  /** What does not fit the screen, once all of it is in its place: a page wider than it, a text cut at the side by the box around it. */
  const misfits = () =>
    page.evaluate(async () => {
      // what swings in is wider on its way than where it ends
      const moving = document.getAnimations().filter((a) => a.playState === "running" && a.effect.getComputedTiming().endTime !== Infinity);
      await Promise.race([Promise.allSettled(moving.map((a) => a.finished)), new Promise((done) => setTimeout(done, 1500))]);
      const main = document.querySelector("main");
      const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      const found = wide > 0 ? [`the page is ${wide}px too wide`] : [];
      // a session's <main> scrolls by itself: up and down, never sideways. That of a page lets its strips reach the edges of the screen
      const inside = getComputedStyle(main).overflowX === "visible" ? 0 : main.scrollWidth - main.clientWidth;
      if (inside > 0) found.push(`what is in <main> is ${inside}px too wide`);
      const box = document.createRange();
      const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let t = texts.nextNode(); t; t = texts.nextNode()) {
        if (!t.data.trim() || getComputedStyle(t.parentElement).visibility === "hidden") continue;
        // `skip`: in a box that slides sideways, or in one a pixel wide, there to be read aloud only
        let [left, right, skip] = [0, window.innerWidth, false];
        for (let p = t.parentElement; p && !skip; p = p.parentElement) {
          const x = getComputedStyle(p).overflowX;
          if (x === "visible") continue;
          const r = p.getBoundingClientRect();
          const slides = (x === "auto" || x === "scroll") && p.tagName !== "MAIN" && p.scrollWidth > p.clientWidth;
          skip = slides || r.width <= 1;
          [left, right] = [Math.max(left, r.left), Math.min(right, r.right)];
        }
        box.selectNodeContents(t);
        if (!skip && [...box.getClientRects()].some((r) => r.width > 2 && r.height > 2 && (r.right > right + 1 || r.left < left - 1))) found.push(`cut: ${t.data.trim().slice(0, 60)}`);
      }
      return found;
    });

  /** The question on the screen, as the page itself holds it: read in the tree React shows now, not in the one before. */
  const question = () =>
    page.evaluate(() => {
      const first = (from, is) => {
        const left = [from];
        while (left.length) {
          const f = left.pop();
          if (is(f)) return f;
          if (f.sibling && f !== from) left.push(f.sibling);
          if (f.child) left.push(f.child);
        }
        return null;
      };
      for (const el of document.querySelectorAll('main [tabindex="-1"]')) {
        let root = el[Object.keys(el).find((k) => k.startsWith("__reactFiber$"))];
        while (root?.return) root = root.return;
        const here = root && first(root.stateNode.current, (f) => f.stateNode === el);
        const held = here && first(here, (f) => f.memoizedProps?.item?.kind && f.memoizedProps.item.id);
        if (held) return JSON.parse(JSON.stringify(held.memoizedProps.item));
      }
      return null;
    });
  const bare = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
  /** Taps the tiles with these words, in this order. */
  const tap = async (wanted) => {
    const tiles = main.getByRole("group", { name: "Các từ để chọn" }).getByRole("button");
    for (const w of wanted) await tiles.nth((await tiles.allInnerTexts()).findIndex((t) => bare(t) === bare(w))).click();
  };
  const onward = () => page.locator("footer button").last();
  let tappedAt = 0;
  /** Taps a button at the foot of a session, not so soon after the one before that the page takes it for a double tap. */
  const footTap = async (button = onward()) => {
    await page.waitForTimeout(Math.max(0, 480 - (Date.now() - tappedAt)));
    await button.click();
    tappedAt = Date.now();
  };

  /** Answers one question of a quick session, right or wrong. */
  const answer = async (item, right) => {
    const x = item.exercise ?? {};
    const pick = (n, of) => main.locator("ul button").nth(right ? n : (n + 1) % of).click();
    const write = (text) => main.locator("input,textarea").first().fill(right ? text : "zzz");
    if (item.kind === "speak") return footTap(page.getByRole("button", { name: "Chưa tiện nói" }));
    if (["teach", "tip", "text", "compare"].includes(item.kind)) return footTap();
    // the parts of a lesson: what is heard, said and written; only the questions about it are marked
    const press = (name) => footTap(page.locator("footer").getByRole("button", { name, exact: true }));
    const has = (name) => page.locator("footer").getByRole("button", { name, exact: true }).count();
    if (item.kind === "lines") return (await has("Bỏ qua")) ? press("Bỏ qua") : press("Tiếp tục");
    if (item.kind === "ask") return press("Tôi hỏi rồi").then(() => press("Tiếp tục"));
    if (item.kind === "tell") return (await has("Tôi đọc rồi")) ? press("Tôi đọc rồi") : footTap();
    if (item.kind === "frame" || item.kind === "compose") {
      await main.locator("input,textarea").first().fill(item.frame?.sample ?? "Hi Lan,\nI live in a small flat. It is near the park. I like my room.");
      return footTap();
    }
    if (item.kind === "scene" && (await has("Nghe"))) await press("Nghe");
    if (item.kind === "pairs") {
      const [en, vi] = ["Từ tiếng Anh", "Nghĩa tiếng Việt"].map((name) => main.getByRole("list", { name }));
      const join = async (a, b) => {
        await en.getByRole("button", { name: a.word.w, exact: true }).click();
        await vi.getByRole("button", { name: b.word.vi, exact: true }).click();
      };
      if (!right) await join(item.pairs[0], item.pairs[1]).then(() => page.waitForTimeout(500));
      for (const p of item.pairs) await join(p, p);
    } else {
      if (["meaning", "recall", "listen", "hear", "gap"].includes(item.kind)) await pick(item.answer, item.options.length);
      else if (item.kind === "spell") await write(item.word.w);
      else if (item.kind === "build") {
        const left = [...item.tiles];
        const inOrder = item.sentence.en.split(/\s+/).flatMap((w) => left.splice(left.findIndex((t) => bare(t) === bare(w)) >>> 0, 1));
        await tap(right ? inOrder : inOrder.slice(-1));
      } else if (x.kind === "multiple-choice" || x.kind === "listen-choose") await pick(x.answer, x.options.length);
      else if (x.kind === "reorder") await tap(right ? x.words : x.words.slice(-1));
      else await write(x.answers[0]);
      await (item.kind === "scene" ? press("Kiểm tra") : footTap());
    }
    await page.waitForFunction(() => document.querySelector("footer [role=status]")?.textContent, undefined, { timeout: 5000 });
  };

  /** The screen before a session of new words: taps so many of them away as known, and starts. Returns the words offered at first. */
  const chooseWords = async (known = 0, seen = async () => undefined) => {
    const start = page.locator("footer").getByRole("button", { name: /^(Học \d+ từ này|Kiểm lại \d+ từ)$/ });
    await start.waitFor({ timeout: 15000 });
    const offered = await main.locator("li button span[lang=en]").allInnerTexts();
    for (let i = 0; i < known; i++) await main.locator("ul").first().locator("li button").nth(i).click();
    await seen();
    await start.click();
    return offered;
  };

  /** Plays a quick session to its last question; `before` may take one over by returning true. Returns their kinds. */
  const play = async (isRight, before = async () => false) => {
    await page.waitForSelector('main [tabindex="-1"]', { timeout: 15000 });
    const kinds = [];
    for (let n = 0; n < 60; n++) {
      await page.waitForTimeout(120);
      const item = await question();
      if (!item) return kinds;
      kinds.push(item.kind);
      if (await before(item, n)) continue;
      await answer(item, isRight(item, n));
      if (await page.locator("footer [role=status]").innerText().catch(() => "")) {
        // a tap this soon after the answer is taken for the second of a double tap
        await page.waitForTimeout(480);
        await footTap();
      }
    }
    throw new Error("the session does not end");
  };
  /** Reads the screens after a session, to the last one. */
  const ending = async () => {
    const screens = [];
    let late = null;
    for (let n = 0; n < 6; n++) {
      await page.waitForTimeout(1300);
      if (late) await page.locator("footer a, footer button").last().evaluate((el, tap) => el.dispatchEvent(tap), late);
      screens.push(await words("body"));
      expect((await misfits()).length === 0, `the end of a session: ${await misfits()}`);
      const next = page.getByRole("button", { name: /^(Tiếp tục|Đặt mục tiêu|Để sau)$/ });
      if (!(await next.count())) return screens;
      // tapped twice, as some people do: the second tap passes no screen over, nor when a busy phone hands it on late
      late = await page.evaluateHandle(() => new MouseEvent("click", { bubbles: true, cancelable: true }));
      await next.first().dblclick();
    }
    throw new Error("the end screens do not end");
  };

  return { page, base, learners, failures, errors, facts, expect, main, flat, goto, screen, words, saved, swap, noBars, as, misfits, question, bare, tap, footTap, answer, chooseWords, play, ending };
}
