/*
 * Draws the picture that Zalo and Facebook show beside a link to the site (public/og.png, named in src/app/layout.tsx):
 * a title, one line and the calf, large enough to be read 300 px wide in a chat. The letters and the colours are those
 * of the site itself, taken from a page of it.
 *
 *   npm run build && node tools/browser-check/serve.mjs 3210        any server of the site will do
 *   BASE=http://localhost:3210 node tools/pictures/share.mjs [file]
 *
 * Those who fetched the picture once may keep it for weeks: give it a new name, here and there, when it must be seen at once.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { base, launch } from "../browser-check/browser.mjs";

const at = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const calf = readFileSync(at("src/assets/mascot/wave.webp")).toString("base64");

// will-change: on a clear layer of their own the letters are smoothed in greys, without the coloured edges meant for a screen
const HTML = `
  <div style="position:fixed;inset:0;z-index:99;background:var(--color-sky);color:var(--color-ink)">
    <div style="position:absolute;inset:0 420px 0 64px;display:flex;flex-direction:column;justify-content:center;will-change:transform">
      <p style="font:800 96px/1.08 var(--font-display);letter-spacing:-.02em;white-space:nowrap">Mỗi ngày 5 phút,<br>tiếng Anh<br>tiến bộ thật.</p>
      <p style="margin-top:40px;font:600 44px/1.2 var(--font-sans);white-space:nowrap">Miễn phí, không cần tài khoản</p>
    </div>
    <div style="position:absolute;inset:0 0 0 auto;width:400px;background:var(--color-sun);border-left:6px solid var(--color-ink)">
      <img alt="" src="data:image/webp;base64,${calf}" style="position:absolute;bottom:24px;left:50%;height:470px;max-width:none;transform:translateX(-50%)">
    </div>
  </div>`;

const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`${base}/offline`, { waitUntil: "networkidle" });
  await page.evaluate((html) => document.body.insertAdjacentHTML("beforeend", html), HTML);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: process.argv[2] ?? at("public/og.png") });
} finally {
  await browser.close();
}
