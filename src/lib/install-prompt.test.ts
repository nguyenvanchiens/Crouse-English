import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EARLY_OFFER } from "./early-offer";
import { offerFor, offerText } from "./install-prompt";
import { APPS, BROWSERS, NAMELESS } from "./user-agents";

describe("the browser's offer to install", () => {
  const kept = new Map<string, string>();
  beforeEach(() => kept.clear());
  afterEach(() => vi.unstubAllGlobals());

  /** The site opened at `path`, `early` coming before the page is alive (`banner`: the browser shows its own then): of an earlier visit it knows what was stored. */
  const open = async (path: string, early?: Event) => {
    const page = Object.assign(new EventTarget(), {
      location: { pathname: path },
      localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) },
    });
    vi.stubGlobal("window", page);
    new Function("window", "location", "addEventListener", EARLY_OFFER)(page, page.location, page.addEventListener.bind(page));
    const banner = early ? page.dispatchEvent(early) : null;
    vi.resetModules();
    const { install, installState, watchInstall } = await import("./install-prompt");
    watchInstall();
    return { page, install, state: installState, banner };
  };

  /** What Chrome sends: a dialog that opens once, with the answer the learner will give in it. */
  const offer = (answer: "accepted" | "dismissed" = "accepted") => {
    let opened = 0;
    const prompt = async () => {
      if (opened++) throw new Error("may only be called once");
    };
    return Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome: answer }), opened: () => opened });
  };

  it("is kept from whichever page it came on, for the button on another", async () => {
    for (const path of ["/", "/luyen/tieng-anh-a1/chao-hoi", "/tro-choi", "/tro-choi/nong-trai"]) {
      const { page, install, state } = await open(path);
      expect(state(), path).toBe("none");
      const event = offer();
      page.dispatchEvent(event);
      page.location.pathname = "/cai-app";
      expect(state(), path).toBe("ready");
      expect(await install(), path).toBe("accepted");
      expect(event.opened(), path).toBe(1);
    }
  });

  it("is kept as well when it comes before the page is alive, as it does on a slow phone", async () => {
    for (const [path, shown] of [["/", false], ["/luyen", false], ["/tro-choi/nong-trai", true]] as const) {
      const early = offer();
      const { install, state, banner } = await open(path, early);
      expect(banner, path).toBe(shown);
      expect(state(), path).toBe("ready");
      expect(await install(), path).toBe("accepted");
      expect(early.opened(), path).toBe(1);
    }
  });

  it("holds back the browser's own banner where one learns, and leaves it to the browser where one plays, each time", async () => {
    const { page } = await open("/");
    const bannerAt = (path: string) => {
      page.location.pathname = path;
      return page.dispatchEvent(offer());
    };
    for (const path of ["/", "/luyen", "/cai-app", "/tong-quan"]) expect(bannerAt(path), path).toBe(false);
    for (const path of ["/tro-choi", "/tro-choi/nong-trai", "/tro-choi/lo-trinh/a1"]) expect(bannerAt(path), path).toBe(true);
    expect(bannerAt("/")).toBe(false);
  });

  it("goes with the first press; turned down, it is back as soon as the browser offers again", async () => {
    const { page, install, state } = await open("/cai-app");
    const first = offer("dismissed");
    page.dispatchEvent(first);
    const answer = install();
    expect(state()).toBe("asking");
    expect(await install()).toBeNull();
    expect(await answer).toBe("dismissed");
    expect(first.opened()).toBe(1);
    expect(state()).toBe("none");
    page.dispatchEvent(offer());
    expect(state()).toBe("ready");
  });

  it("tells when the browser does not open its dialog, and leaves no button that does nothing", async () => {
    const { page, install, state } = await open("/cai-app");
    expect(await install()).toBeNull();
    const used = offer();
    await used.prompt();
    page.dispatchEvent(used);
    expect(await install()).toBeNull();
    expect(state()).toBe("none");
  });

  it("leaves an app on its way, then one that is there: known on the next visit too, until the browser offers it anew", async () => {
    const first = await open("/cai-app");
    first.page.dispatchEvent(offer());
    await first.install();
    expect(first.state()).toBe("installing");
    first.page.dispatchEvent(new Event("appinstalled"));
    expect(first.state()).toBe("installed");
    const next = await open("/");
    expect(next.state()).toBe("installed");
    next.page.dispatchEvent(offer());
    expect(next.state()).toBe("ready");
  });

  it("is over as well when the app was put there from the browser's own menu, or before the answer was read", async () => {
    const menu = await open("/");
    menu.page.dispatchEvent(offer());
    menu.page.dispatchEvent(new Event("appinstalled"));
    expect(menu.state()).toBe("installed");
    const quick = await open("/cai-app");
    quick.page.dispatchEvent(offer());
    const answer = quick.install();
    quick.page.dispatchEvent(new Event("appinstalled"));
    expect(await answer).toBe("accepted");
    expect(quick.state()).toBe("installed");
  });
});

describe("the offer on the home page", () => {
  const PHONE = { userAgent: BROWSERS.chromeAndroid, touchPoints: 5, ownApp: false, days: 3, ready: true, answered: false };
  const IPHONE = { ...PHONE, userAgent: BROWSERS.safari, ready: false };
  const onDays = (where: typeof PHONE) => [0, 1, 2, 3, 4, 20].map((days) => offerFor({ ...where, days }));

  it("comes on the third day of study, where the browser can install", () => {
    expect(onDays(PHONE)).toEqual([null, null, null, "install", "install", "install"]);
    expect(onDays({ ...PHONE, ready: false })).toEqual([null, null, null, null, null, null]);
  });

  it("comes on the second day in Safari on an iPhone or iPad, which forgets; after the third it no longer sends anyone away from what they have", () => {
    const days = [null, null, "safari-early", "safari-early", "safari-weekly", "safari-weekly"];
    expect(onDays(IPHONE)).toEqual(days);
    expect(onDays({ ...IPHONE, userAgent: BROWSERS.ipad })).toEqual(days);
    // the same words of itself, on a Mac
    expect(onDays({ ...IPHONE, userAgent: BROWSERS.ipad, touchPoints: 0 })).toEqual([null, null, null, null, null, null]);
  });

  it("takes no other browser for Safari, whatever it says of itself", () => {
    const warned = Object.entries(BROWSERS).filter(([, userAgent]) => offerFor({ ...IPHONE, userAgent }));
    expect(warned.map(([name]) => name)).toEqual(["safari", "ipad"]);
  });

  it("is never made in the window of an app, in the site's own app, or a second time", () => {
    for (const days of [2, 3, 20]) {
      for (const [name, userAgent] of [...Object.entries(APPS), ...Object.entries(NAMELESS)]) expect(offerFor({ ...PHONE, userAgent, days }), name).toBeNull();
      for (const where of [PHONE, IPHONE]) {
        expect(offerFor({ ...where, days, ownApp: true })).toBeNull();
        expect(offerFor({ ...where, days, answered: true })).toBeNull();
      }
    }
    expect(offerFor({ ...PHONE, userAgent: NAMELESS.iphone, ownApp: true })).toBeNull();
  });

  it("says on an iPhone, before anyone goes, that the app starts from nothing", () => {
    expect(offerText("safari-early", true)).toMatch(/^Nếu bạn nghỉ hơn 7 ngày, Safari có thể xóa tiến độ học\. Đưa Crouse ra màn hình chính để giữ\. .*bắt đầu lại từ đầu/);
  });

  it("tells who has learnt for days in Safari how to keep it there, and nothing of an app", () => {
    const text = offerText("safari-weekly", true);
    expect(text).toMatch(/^Nếu bạn nghỉ hơn 7 ngày, Safari có thể xóa tiến độ học\. .*[Mm]ỗi tuần/);
    expect(text).not.toMatch(/màn hình chính|app/);
  });

  it("speaks of the home screen on a phone, not on a computer", () => {
    expect(offerText("install", true)).toBe("Đưa Crouse ra màn hình chính, chạm một cái là học.");
    expect(offerText("install", false)).not.toMatch(/màn hình chính|chạm/);
  });
});
