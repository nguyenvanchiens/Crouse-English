/**
 * How soon a page shows itself on a slow phone.
 *
 *   node tools/browser-check/slow.mjs <built site>[,<another>] <address>...      e.g.  out,../before /  /luyen/...
 *
 * The built site is served the way Cloudflare does (HTTP/2, compressed) through a line of 1.6 Mbps with 150 ms there
 * and back, to a phone screen on a processor four times slower. The browser's own "slow 4G" shares the line evenly
 * between everything asked for; here what matters most comes first, as on a real line. ROUNDS=3 is the default; the middle
 * one is shown. TRY=nopreload|css changes the pages on the way (fonts not asked for early; styles inside the page).
 * DETAIL=1 lists what came down the line in the first round, in the order it ended.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { createSecureServer } from "node:http2";
import { connect, createServer } from "node:net";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import { launch } from "./browser.mjs";

const [sites, ...paths] = process.argv.slice(2);
const ROUNDS = Number(process.env.ROUNDS ?? 3);
const TRY = (process.env.TRY ?? "").split(",").filter(Boolean);
const DOWN = 1.6e6 / 8; // bytes a second
const ONE_WAY = 75; // ms
const SERVER = 60; // ms the server takes

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".txt": "text/plain", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon" };

const keys = mkdtempSync(join(tmpdir(), "slow-"));
const quiet = { stdio: "ignore", env: { ...process.env, MSYS_NO_PATHCONV: "1" } };
execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-subj", "/CN=localhost", "-days", "2", "-keyout", join(keys, "key"), "-out", join(keys, "cert")], quiet);
const pair = { key: readFileSync(join(keys, "key")), cert: readFileSync(join(keys, "cert")) };
rmSync(keys, { recursive: true });

function changed(site, html) {
  let page = html;
  if (TRY.includes("nopreload")) page = page.replace(/<link rel="preload"[^>]*as="font"[^>]*>/g, "");
  if (TRY.includes("css")) page = page.replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g, (_, href) => `<style>${readFileSync(join(site, href), "utf8").replaceAll("url(../media/", "url(/_next/static/media/")}</style>`);
  return page;
}

function serveSite(site) {
  const packed = new Map();
  const pack = (file) => {
    if (packed.has(file)) return packed.get(file);
    const ext = extname(file);
    const raw = ext === ".html" ? Buffer.from(changed(site, readFileSync(file, "utf8"))) : readFileSync(file);
    const text = [".html", ".js", ".css", ".json", ".txt", ".svg", ".webmanifest"].includes(ext);
    const one = { type: TYPES[ext] ?? "application/octet-stream", body: text ? brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } }) : raw, text };
    packed.set(file, one);
    return one;
  };
  const server = createSecureServer({ ...pair, allowHTTP1: true });
  server.on("session", (s) => s.on("error", () => {}));
  server.on("stream", (stream, headers) => {
    stream.on("error", () => {});
    const path = decodeURIComponent(headers[":path"].split("?")[0]);
    const file = [path === "/" ? "/index.html" : path, `${path}.html`].map((p) => join(site, p)).find((f) => existsSync(f) && statSync(f).isFile());
    setTimeout(() => {
      if (stream.destroyed) return;
      if (!file) return stream.respond({ ":status": 404 }, { endStream: true });
      const { type, body, text } = pack(file);
      stream.respond({ ":status": 200, "content-type": type, "content-length": body.length, ...(text ? { "content-encoding": "br" } : {}) });
      stream.end(body);
    }, SERVER);
  });
  return new Promise((ready) => server.listen(0, "127.0.0.1", () => ready(server)));
}

/** The slow line: what comes from the server waits in one queue, let out at DOWN bytes a second. */
function slowLine(to) {
  const queue = [];
  let last = performance.now();
  let credit = 0;
  const clock = setInterval(() => {
    const now = performance.now();
    credit = Math.min(credit + ((now - last) / 1000) * DOWN, DOWN / 20);
    last = now;
    while (queue.length && credit > 0) {
      const { from, out, chunk } = queue[0];
      const part = chunk.subarray(0, Math.ceil(credit));
      if (part.length === chunk.length) queue.shift();
      else queue[0].chunk = chunk.subarray(part.length);
      credit -= part.length;
      from.held -= part.length;
      if (from.held < 16384) from.resume();
      setTimeout(() => out.destroyed || out.write(part), ONE_WAY);
    }
  }, 4);
  const server = createServer((phone) => {
    const site = connect(to, "127.0.0.1");
    site.held = 0;
    for (const s of [phone, site]) s.setNoDelay(true).on("error", () => {});
    phone.on("data", (d) => setTimeout(() => site.destroyed || site.write(d), ONE_WAY));
    site.on("data", (d) => {
      queue.push({ from: site, out: phone, chunk: d });
      site.held += d.length;
      if (site.held >= 16384) site.pause();
    });
    phone.on("close", () => site.destroy());
    site.on("close", () => setTimeout(() => phone.destroy(), ONE_WAY));
  });
  server.on("close", () => clearInterval(clock));
  return new Promise((ready) => server.listen(0, "127.0.0.1", () => ready(server)));
}

const browser = await launch();
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

async function look(site, path) {
  const server = await serveSite(site);
  const line = await slowLine(server.address().port);
  const runs = [];
  for (let i = 0; i < ROUNDS; i++) {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: "block", ignoreHTTPSErrors: true });
    const page = await context.newPage();
    const devtools = await context.newCDPSession(page);
    await devtools.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      window.seen = { largest: [], shift: 0, fonts: 0 };
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.seen.largest.push([Math.round(e.startTime), e.element ? `${e.element.tagName} ${(e.element.textContent || e.element.currentSrc || "").trim().slice(0, 24)}` : e.url]))).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.seen.shift += e.hadRecentInput ? 0 : e.value))).observe({ type: "layout-shift", buffered: true });
      document.fonts?.addEventListener("loadingdone", () => (window.seen.fonts = Math.round(performance.now())));
    });
    await page.goto(`https://localhost:${line.address().port}${path}`, { waitUntil: "load", timeout: 60000 });
    await page.waitForTimeout(1200);
    runs.push(await page.evaluate(() => ({ ...window.seen, first: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1), load: Math.round(performance.getEntriesByType("navigation")[0].loadEventEnd), ready: Math.round(performance.getEntriesByType("navigation")[0].domInteractive) })));
    if (process.env.DETAIL && !i) for (const r of await page.evaluate(() => performance.getEntriesByType("resource").map((e) => [Math.round(e.startTime), Math.round(e.responseEnd), Math.round(e.encodedBodySize / 102.4) / 10, e.initiatorType, e.name.replace(/^https?:..[^/]+/, "")]))) console.log("     ", ...r);
    await context.close();
  }
  line.close();
  server.close();
  const of = (pick) => middle(runs.map(pick));
  return `first ${of((r) => r.first)}  largest ${of((r) => r.largest.at(-1)?.[0] ?? -1)}  last letterform ${of((r) => r.fonts)}  all ${of((r) => r.load)}  shift ${runs[0].shift.toFixed(3)}  | ${runs[0].largest.map((l) => l.join(" ")).join(" → ").slice(0, 150)}`;
}

for (const path of paths) for (const site of sites.split(",")) console.log(`${path}  ${site}${TRY.length ? ` (${TRY})` : ""}\n   ${await look(site, path)}`);
await browser.close();
process.exit(0);
