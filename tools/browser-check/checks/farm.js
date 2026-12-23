/**
 * The farm of a learner on the live site and in the new build, with the same chance and the same clock: every line
 * it shows, what it saves and the points it takes are the same. For a change that must leave the farm alone.
 */
export default async function farm({ page, base, learners, expect, swap, facts }) {
  const look = async (site) => {
    await swap(site);
    const tab = await page.context().newPage();
    await tab.setViewportSize({ width: 1280, height: 800 });
    await tab.addInitScript(() => {
      let s = 12345;
      Math.random = () => (s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
      const [Clock, noon] = [Date, new Date(2026, 5, 15, 12).getTime()];
      window.Date = class extends Clock {
        constructor(...a) {
          super(...(a.length ? a : [noon]));
        }
        static now() {
          return noon;
        }
      };
    });
    await tab.goto(`${base}/offline`);
    await tab.evaluate(async (v) => {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
      for (const k of await caches.keys()) await caches.delete(k);
      localStorage.clear();
      localStorage.setItem("ce:progress:v1", v);
    }, learners["words due"].saved);
    await tab.goto(`${base}/tro-choi/nong-trai`);
    await tab.waitForSelector("canvas");
    const lines = new Set();
    for (let n = 0; n < 32; n++) {
      for (const l of (await tab.evaluate(() => document.querySelector("main").innerText)).split("\n")) if (l.trim()) lines.add(l.trim());
      await tab.waitForTimeout(250);
    }
    const left = await tab.evaluate(() => [localStorage.getItem("ce:farm:v1"), JSON.stringify(JSON.parse(localStorage.getItem("ce:progress:v1")).points)]);
    await tab.close();
    return { lines: [...lines].sort(), farm: left[0], points: left[1] };
  };
  const [live, built] = [await look("live"), await look("new")];
  expect(live.lines.length > 20 && live.farm, "the farm did not open");
  const apart = [...live.lines.filter((l) => !built.lines.includes(l)).map((l) => `only live: ${l}`), ...built.lines.filter((l) => !live.lines.includes(l)).map((l) => `only new: ${l}`)];
  for (const l of apart) expect(false, l);
  expect(live.farm === built.farm, "the farm saves something else");
  expect(live.points === built.points, `points: ${live.points}, now ${built.points}`);
  facts.lines = live.lines.length;
}
