/*
 * Crouse English service worker: makes the installed app open fast and keep working without a network.
 *
 * - Pages: network first (always the latest when online), falling back to the copy saved on the last visit,
 *   then to /offline. Query strings (?ngay=…) share one saved copy, since the page reads them on the client.
 *   Those of PRECACHE are kept whole, with the build files they name: when this worker is installed, so after each
 *   update of this file, then whenever they are opened, and home and the review as every practice session ends too,
 *   for the next day. /luyen, which the day's reminder opens, then leads to the review: the lesson it would go on to
 *   may never have been opened on this device.
 * - Build files under /_next/static/ and the review's words and exercises under /du-lieu/ have their content's hash in
 *   their name, so a saved copy never goes stale: cache first.
 * - Images and fonts: saved copy first, refreshed in the background.
 * - Everything else on this site (router data, the manifest): network first, saved copy when offline.
 * - Requests to other sites (YouTube, Cambridge, CDNs) are left alone.
 *
 * Progress lives in localStorage on the same origin, so the app and the site in the browser share it.
 * Bump VERSION to drop every saved copy (e.g. after changing this file's strategy).
 */
const VERSION = "v1";
const PAGES = `ce-pages-${VERSION}`;
const ASSETS = `ce-assets-${VERSION}`;
const REVIEW = "/luyen/on-tap";
const NEXT_DAY = ["/", REVIEW];
/** How long a page just opened has to load its own files, in ms: kept as they come, they are not asked for twice. */
const LOADING = 5000;
const PRECACHE = [...NEXT_DAY, "/offline", "/hom-nay", "/tong-quan", "/ban-do-lo-trinh", "/lich-hoc", "/lo-trinh-cua-toi", "/on-tap-tu-vung", "/on-lai", "/manifest.webmanifest", "/icons/icon-192.png"];

/** One page after the other, since they name mostly the same files. */
async function precache() {
  for (const path of PRECACHE) {
    try {
      const response = await fetch(path);
      if (response.ok) await keepWhole(self.location.origin + path, response);
    } catch {
      // one that does not come whole must not stop the install: the one kept before stays, with its own files
    }
  }
}

self.addEventListener("install", (event) => event.waitUntil(precache().then(() => self.skipWaiting())));

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const pageKey = (request) => {
  const url = new URL(request.url);
  return url.origin + url.pathname;
};

async function page(event) {
  const { request } = event;
  const { pathname } = new URL(request.url);
  if (PRECACHE.includes(pathname)) return whole(event).catch(() => kept(request));
  const cache = await caches.open(PAGES);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(pageKey(request), response.clone());
    return response;
  } catch {
    if (pathname === "/luyen" && (await cache.match(REVIEW))) return Response.redirect(new URL(REVIEW, self.location.origin).href);
    return kept(request);
  }
}

/** The copy of a page to show without a network. */
async function kept(request) {
  const cache = await caches.open(PAGES);
  return (await cache.match(pageKey(request))) ?? (await cache.match("/offline")) ?? Response.error();
}

/**
 * Keeps a page once every build file it names is kept: a page without its files would stay on its first screen, and
 * the browser may have loaded some before this worker was there, or have only those of the version before.
 */
async function keepWhole(key, response) {
  const files = new Set((await response.clone().text()).match(/\/_next\/static\/[^"'\\<>()\s]+/g));
  const assets = await caches.open(ASSETS);
  await Promise.all([...files].map(async (file) => (await assets.match(file)) ?? assets.add(file)));
  await (await caches.open(PAGES)).put(key, response);
}

async function whole(event) {
  const { request } = event;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    const loaded = new Promise((done) => (request.mode === "navigate" ? setTimeout(done, LOADING) : done()));
    // a file that does not come: the page kept before stays, with its own files
    event.waitUntil(loaded.then(() => keepWhole(pageKey(request), copy)).catch(() => undefined));
  }
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(ASSETS);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) ?? Response.error();
  }
}

async function hashed(request) {
  const cache = await caches.open(ASSETS);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function fresh(request) {
  const cache = await caches.open(ASSETS);
  const saved = await cache.match(request);
  const update = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => saved ?? Response.error());
  return saved ?? update;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname === "/sw.js") return;
  if (request.mode === "navigate") event.respondWith(page(event));
  else if (NEXT_DAY.includes(url.pathname)) event.respondWith(whole(event));
  else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/du-lieu/")) event.respondWith(hashed(request));
  else if (/\.(png|svg|ico|jpe?g|webp|woff2?)$/.test(url.pathname)) event.respondWith(fresh(request));
  else event.respondWith(networkFirst(request));
});
