import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { REVIEW_HREF } from "./learn-path";

const ORIGIN = "https://site.test";
type Asked = string | { url: string };
const urlOf = (r: Asked) => new URL(typeof r === "string" ? r : r.url, ORIGIN);
const hrefOf = (r: Asked) => urlOf(r).href;

/** public/sw.js, with a cache and a network of its own: `site` is what the network answers, by address. */
function worker(site: Record<string, string>) {
  const stores = new Map<string, Map<string, string>>();
  const listeners: Record<string, (e: unknown) => void> = {};
  const asked: string[] = [];
  const net = { online: true };
  const calls = { skipWaiting: 0 };
  /** how long it was told to wait, each time, in ms */
  const waits: number[] = [];
  const waiting: (() => void)[] = [];
  const open = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    const put = async (r: Asked, response: Response) => void store.set(hrefOf(r), await response.text());
    return {
      put,
      match: async (r: Asked) => (store.has(hrefOf(r)) ? new Response(store.get(hrefOf(r))) : undefined),
      add: async (r: Asked) => {
        const response = await network(r);
        if (!response.ok) throw new TypeError("not there");
        await put(r, response);
      },
    };
  };
  const network = async (r: Asked): Promise<Response> => {
    if (!net.online) throw new TypeError("no network");
    asked.push(hrefOf(r));
    const body = site[urlOf(r).pathname];
    return new Response(body ?? "", { status: body === undefined ? 404 : 200 });
  };
  runInNewContext(readFileSync("public/sw.js", "utf8"), {
    self: { location: { origin: ORIGIN }, skipWaiting: () => void calls.skipWaiting++, addEventListener: (type: string, f: (e: unknown) => void) => (listeners[type] = f) },
    caches: {
      open: async (name: string) => open(name),
      match: async (r: Asked) => {
        for (const name of stores.keys()) {
          const found = await open(name).match(r);
          if (found) return found;
        }
      },
    },
    fetch: network,
    setTimeout: (f: () => void, ms: number) => {
      waits.push(ms);
      waiting.push(f);
    },
    Response,
    URL,
  });
  /** What the browser gets for an address: opened as a page, or fetched by one. `meanwhile`: what goes on until the worker's time is up. */
  const answer = async (path: string, mode: "navigate" | "cors" = "navigate", meanwhile = async () => {}): Promise<Response> => {
    let given: Promise<Response> | undefined;
    const later: Promise<unknown>[] = [];
    listeners.fetch({
      request: { method: "GET", url: ORIGIN + path, mode },
      respondWith: (r: Promise<Response>) => (given = r),
      waitUntil: (p: Promise<unknown>) => later.push(p),
    });
    const response = await given!;
    const due = waiting.splice(0);
    await meanwhile();
    for (const f of due) f();
    await Promise.all(later);
    return response;
  };
  const get = async (...asking: Parameters<typeof answer>): Promise<string> => (await answer(...asking)).text();
  /** What the browser does when it first gets this file, or another version of it. */
  const install = async () => {
    let done: Promise<unknown> | undefined;
    listeners.install({ waitUntil: (p: Promise<unknown>) => (done = p) });
    await done;
  };
  return { net, asked, calls, waits, answer, get, install };
}

describe("a new version of the site", () => {
  const page = (...files: string[]) => files.map((f) => `<script src="/_next/static/${f}"></script>`).join("");
  const site = {
    "/": page("shared-1.js", "home-1.js"),
    "/offline": page("shared-1.js"),
    "/hom-nay": page("shared-1.js", "today-1.js"),
    [REVIEW_HREF]: page("shared-1.js", "review-1.js"),
    ...Object.fromEntries(["shared-1.js", "home-1.js", "today-1.js", "review-1.js"].map((f) => [`/_next/static/${f}`, f])),
  };
  /** The files a page opened without a network asks for and does not get. */
  const missing = async (w: ReturnType<typeof worker>, path: string) => {
    const files = (await w.get(path)).match(/\/_next\/static\/[^"]+/g) ?? ["the page itself"];
    const got = await Promise.all(files.map(async (f) => (f.startsWith("/") ? (await w.answer(f, "cors")).ok : false)));
    return files.filter((_, i) => !got[i]);
  };

  it("keeps the pages it brings with every file they name: the device has those of the version before", async () => {
    const w = worker(site);
    await w.install();
    // each file once, though every page names the shared one
    expect(w.asked.filter((a) => a.endsWith("shared-1.js"))).toHaveLength(1);
    w.net.online = false;
    for (const path of ["/", "/offline", "/hom-nay", REVIEW_HREF]) expect(await missing(w, path), path).toEqual([]);
  });

  it("leaves a page as it was when a file of the new one does not come, and still takes over", async () => {
    const now: Record<string, string> = { ...site };
    const w = worker(now);
    await w.install();
    now["/hom-nay"] = page("shared-1.js", "today-2.js");
    now["/"] = page("shared-1.js", "home-2.js");
    now["/_next/static/home-2.js"] = "home-2.js";
    await w.install();
    expect(w.calls.skipWaiting).toBe(2);
    w.net.online = false;
    expect(await w.get("/hom-nay")).toBe(site["/hom-nay"]);
    expect(await w.get("/")).toBe(now["/"]);
    expect([await missing(w, "/hom-nay"), await missing(w, "/")]).toEqual([[], []]);
  });

  it("and when it is opened, but the network ends before its files come", async () => {
    const now: Record<string, string> = { ...site };
    const w = worker(now);
    await w.install();
    for (const path of ["/", "/hom-nay", REVIEW_HREF]) {
      now[path] = page("shared-1.js", "late.js");
      expect(await w.get(path), path).toBe(now[path]);
      w.net.online = false;
      expect(await w.get(path), path).toBe(site[path as keyof typeof site]);
      expect(await missing(w, path), path).toEqual([]);
      w.net.online = true;
    }
    // once they do, the new one is kept
    now["/_next/static/late.js"] = "late.js";
    await w.get("/hom-nay?tu=lich");
    w.net.online = false;
    expect(await w.get("/hom-nay")).toBe(now["/hom-nay"]);
    expect(await missing(w, "/hom-nay")).toEqual([]);
  });

  it("lets a page just opened load its files first, and asks only for what it did not: nothing comes twice", async () => {
    const now: Record<string, string> = { ...site };
    const w = worker(now);
    await w.install();
    const files = ["shared-2.js", "home-2.js"].map((f) => `/_next/static/${f}`);
    Object.assign(now, { "/": page("shared-2.js", "home-2.js") }, Object.fromEntries(files.map((f) => [f, f])));
    // the browser has the second one from before this worker was there, and does not ask it
    await w.answer("/", "navigate", async () => void (await w.answer(files[0], "cors")));
    expect(files.map((f) => w.asked.filter((a) => a === ORIGIN + f).length)).toEqual([1, 1]);
    // time enough on a phone's network, and well within what a browser lets a worker live with nothing else to do
    for (const ms of w.waits) expect(ms >= 3_000 && ms <= 15_000, `${ms} ms`).toBe(true);
    w.net.online = false;
    expect(await w.get("/")).toBe(now["/"]);
    expect(await missing(w, "/")).toEqual([]);
  });

  it("nor puts the server's error in a page's place", async () => {
    const now: Record<string, string> = { ...site };
    const w = worker(now);
    await w.install();
    delete now["/"];
    await w.install();
    w.net.online = false;
    expect(await w.get("/")).toBe(site["/"]);
  });

  it("has the review from the start, for the offline page's button and the day's reminder", async () => {
    const w = worker(site);
    await w.install();
    w.net.online = false;
    expect(await w.get("/khoa-hoc")).toBe(site["/offline"]);
    expect(await w.get(REVIEW_HREF)).toBe(site[REVIEW_HREF]);
    expect((await w.answer("/luyen")).headers.get("location")).toBe(ORIGIN + REVIEW_HREF);
  });
});

describe("the site without a network", () => {
  const site = { "/": "home", "/offline": "no network", [REVIEW_HREF]: "the review", "/du-lieu/on-tap/a1.123.json": "words" };

  it("shows a page as it was last opened, and says so for one never seen", async () => {
    const w = worker(site);
    await w.get("/?ngay=1");
    await w.get("/offline");
    w.net.online = false;
    expect(await w.get("/")).toBe("home");
    expect(await w.get("/bang-gia")).toBe("no network");
  });

  it("with one, shows a page as it is now, not as it was kept", async () => {
    const now: Record<string, string> = { ...site };
    const w = worker(now);
    await w.get("/");
    now["/"] = "home, changed";
    expect(await w.get("/")).toBe("home, changed");
  });

  it("opens the review though it was never opened before: a session fetches its page at the end", async () => {
    const w = worker(site);
    await w.get("/offline");
    const waited = w.waits.length;
    await w.get(REVIEW_HREF, "cors");
    // kept at once: the learner may be leaving
    expect(w.waits.length).toBe(waited);
    w.net.online = false;
    expect(await w.get(REVIEW_HREF)).toBe("the review");
  });

  it("opens the review and the home page with every file they name, though the browser had some before this worker was there", async () => {
    const [shared, own, style] = ["chunks/shared.js", "chunks/review.js", "media/a-b_1.css"].map((f) => `/_next/static/${f}`);
    const pages = { "/": `<script src="${shared}">`, [REVIEW_HREF]: `<link href="${style}"/><script src="${shared}"></script><script>push([1,"${shared}\\",\\"${own}\\"])` };
    const w = worker({ ...site, ...pages, [shared]: "shared", [own]: "own", [style]: "style" });
    await w.get("/offline");
    await w.get(REVIEW_HREF, "cors");
    await w.get("/", "cors");
    // each file once, from the network
    expect(w.asked.filter((a) => a.includes("/_next/")).sort()).toEqual([own, shared, style].map((f) => ORIGIN + f).sort());
    w.net.online = false;
    expect(await Promise.all([shared, own, style].map((f) => w.get(f, "cors")))).toEqual(["shared", "own", "style"]);
    expect([await w.get("/"), await w.get(REVIEW_HREF)]).toEqual([pages["/"], pages[REVIEW_HREF]]);
  });

  it("does not open a review that lacks a file, which would stay blank: the one kept before does", async () => {
    const named = (f: string) => `<script src="/_next/static/${f}">`;
    const now: Record<string, string> = { ...site, [REVIEW_HREF]: named("gone.js") };
    const w = worker(now);
    await w.get("/offline");
    expect(await w.get(REVIEW_HREF, "cors")).toBe(named("gone.js"));
    w.net.online = false;
    expect(await w.get("/luyen")).toBe("no network");
    w.net.online = true;
    Object.assign(now, { [REVIEW_HREF]: named("a.js"), "/_next/static/a.js": "a" });
    await w.get(REVIEW_HREF, "cors");
    now[REVIEW_HREF] = named("gone.js");
    await w.get(REVIEW_HREF, "cors");
    // nor an error page in its place
    delete now[REVIEW_HREF];
    await w.get(REVIEW_HREF, "cors");
    w.net.online = false;
    expect(await w.get(REVIEW_HREF)).toBe(named("a.js"));
  });

  it("the day's reminder and the app's shortcut, which open /luyen, lead to that review", async () => {
    // opened before or not: the lesson it would go on to may not be on the device
    for (const opened of [false, true]) {
      const w = worker({ ...site, "/luyen": "what comes first" });
      await w.get("/offline");
      if (opened) expect(await w.get("/luyen")).toBe("what comes first");
      w.net.online = false;
      // no review kept: its files did not come when this worker was installed, and no session has ended since
      expect(await w.get("/luyen")).toBe(opened ? "what comes first" : "no network");
      w.net.online = true;
      await w.get(REVIEW_HREF, "cors");
      w.net.online = false;
      const answer = await w.answer("/luyen");
      expect([answer.status, answer.headers.get("location")]).toEqual([302, ORIGIN + REVIEW_HREF]);
    }
  });

  it("a lesson's practice opens as it was last, and one never opened says why it does not", async () => {
    const lesson = "/luyen/tieng-anh-a1/chao-hoi";
    const w = worker({ ...site, [lesson]: "the lesson", [`${lesson}-2`]: "another" });
    await w.get("/offline");
    await w.get(REVIEW_HREF, "cors");
    await w.get(lesson);
    w.net.online = false;
    expect([await w.get(lesson), await w.get(`${lesson}-2`)]).toEqual(["the lesson", "no network"]);
  });

  it("has the review's words, and with a network asks for them only once: their address changes with them", async () => {
    const w = worker(site);
    const words = "/du-lieu/on-tap/a1.123.json";
    expect([await w.get(words, "cors"), await w.get(words, "cors")]).toEqual(["words", "words"]);
    expect(w.asked).toEqual([ORIGIN + words]);
    w.net.online = false;
    expect(await w.get(words, "cors")).toBe("words");
  });

  it("nor keeps an error in their place: they may not be there yet as the site is updated", async () => {
    const words = "/du-lieu/on-tap/a1.456.json";
    const now: Record<string, string> = { ...site };
    const w = worker(now);
    await w.get(words, "cors");
    now[words] = "new words";
    expect(await w.get(words, "cors")).toBe("new words");
  });
});
