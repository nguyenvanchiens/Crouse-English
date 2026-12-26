/*
 *   node tools/browser-check/serve.mjs [port]      the built site (out/) on 127.0.0.1, port 3300 unless given, any free one for 0
 *
 * One address, three sites, for a check to go from one to the next: /__swap?to=new is out/, /__swap?to=live the
 * site as the world sees it now (read through this server, never written to), /__swap?to=dead no server at all.
 */
import { readFileSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const ROOT = resolve("out");
const LIVE = JSON.parse(readFileSync("src/site.json", "utf8")).url;
const port = Number(process.argv[2] ?? 3300);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json", ".ics": "text/calendar; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg",
};
const isFile = (p) => stat(p).then((s) => s.isFile(), () => false);
const kept = new Map();
let site = "new";

async function fromLive(address) {
  if (!kept.has(address)) {
    const r = await fetch(LIVE + address, { redirect: "manual" });
    const headers = { "content-type": r.headers.get("content-type") ?? "application/octet-stream" };
    if (r.headers.has("location")) headers.location = r.headers.get("location").replace(LIVE, "");
    kept.set(address, { status: r.status, headers, body: Buffer.from(await r.arrayBuffer()) });
  }
  return kept.get(address);
}

async function fromBuild(path) {
  const base = resolve(join(ROOT, path));
  if (base !== ROOT && !base.startsWith(ROOT + sep)) return { status: 403, headers: {} };
  let file = null;
  for (const p of path.endsWith("/") ? [join(base, "index.html")] : [base, `${base}.html`]) if (!file && (await isFile(p))) file = p;
  const status = file ? 200 : 404;
  file ??= join(ROOT, "404.html");
  return { status, headers: { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }, body: await readFile(file) };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/__swap") {
    site = url.searchParams.get("to");
    return res.end(site);
  }
  if (site === "dead") return req.socket.destroy();
  try {
    const { status, headers, body } = site === "live" ? await fromLive(url.pathname + url.search) : await fromBuild(decodeURIComponent(url.pathname));
    res.writeHead(status, { ...headers, "cache-control": "public, max-age=0, must-revalidate" });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch (e) {
    res.writeHead(502).end(String(e));
  }
}).listen(port, "127.0.0.1", () => console.log(`the built site is on http://localhost:${server.address().port}`));
