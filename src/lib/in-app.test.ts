import { describe, expect, it } from "vitest";
import { appWindow, chromeIntent, fullText, IN_APP_FLAG, inAppBrowser, lineText, noticeFor, triedText } from "./in-app";
import { APPS as UA, BROWSERS as REAL, NAMELESS } from "./user-agents";

describe("a page opened inside another app", () => {
  it("names the app, so the learner knows which window this is", () => {
    expect(Object.fromEntries(Object.entries(UA).map(([k, ua]) => [k, inAppBrowser(ua)]))).toEqual({
      facebookAndroid: "Facebook",
      facebookIos: "Facebook",
      messengerAndroid: "Messenger",
      instagram: "Instagram",
      zalo: "Zalo",
      tiktok: "TikTok",
      messengerIos: "Messenger",
      zaloIos: "Zalo",
      tiktokIos: "TikTok",
    });
  });

  it("is known as well when the app does not say which it is", () => {
    for (const [k, ua] of Object.entries(UA)) expect(appWindow(ua, false), k).toBe(inAppBrowser(ua));
    for (const [k, ua] of Object.entries(NAMELESS)) expect(appWindow(ua, false), k).toBe("ứng dụng này");
  });

  it("leaves real browsers alone", () => {
    for (const [k, ua] of Object.entries(REAL)) expect(inAppBrowser(ua) ?? appWindow(ua, false), k).toBeNull();
  });

  it("leaves the site's own app on an iPhone alone, which says of itself what such a window says", () => {
    expect(appWindow(NAMELESS.iphone, true)).toBeNull();
    // but a window that gives its name is that app's, however it fills the screen
    expect(appWindow(UA.zalo, true)).toBe("Zalo");
  });

  it("opens the same page in Chrome on Android", () => {
    expect(chromeIntent("https://hoc.example.vn/luyen?x=1")).toBe(
      "intent://hoc.example.vn/luyen?x=1#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fhoc.example.vn%2Fluyen%3Fx%3D1;end",
    );
  });
});

describe("the notice over the page", () => {
  const zalo = { app: "Zalo", finished: 0, closed: false, path: "/" };

  it("is one line until something is finished, then the whole notice until it is closed", () => {
    expect(noticeFor(zalo)).toBe("line");
    expect(noticeFor({ ...zalo, finished: 1 })).toBe("full");
    expect(noticeFor({ ...zalo, finished: 1, closed: true })).toBeNull();
  });

  it("stays away from a browser and from the games", () => {
    expect(noticeFor({ ...zalo, app: null })).toBeNull();
    for (const finished of [0, 5]) for (const path of ["/tro-choi", "/tro-choi/nong-trai", "/tro-choi/lo-trinh/a1"]) expect(noticeFor({ ...zalo, finished, path }), path).toBeNull();
  });

  it("says before the first session that nothing learnt here goes along, and where to", () => {
    expect(lineText("Zalo", "Chrome")).toBe("Tiến độ học trong Zalo không theo bạn sang Chrome.");
    expect(lineText("Messenger", "Safari")).toBe("Tiến độ học trong Messenger không theo bạn sang Safari.");
    expect(lineText("ứng dụng này", "Chrome")).toBe("Tiến độ học trong ứng dụng này không theo bạn sang Chrome.");
  });

  it("tells who has learnt something that it is found again here only, and that the browser begins from the beginning", () => {
    const { title, text } = fullText("Zalo", "Safari");
    expect(title).toContain("Zalo");
    expect(text).toContain("mở lại từ Zalo để học tiếp");
    expect(text).toMatch(/Safari.*bắt đầu lại từ đầu/);
    // it stands there after the learner has begun
    expect(text).not.toContain("trước khi học");
  });

  it("shows an iPhone, where no button can open Safari, the window's own way there", () => {
    expect(fullText("Zalo", "Safari").tip).toMatch(/ba chấm.*mở bằng trình duyệt/);
    expect(fullText("Zalo", "Chrome").tip).toBe("");
  });

  it("says what became of a tap, and shows the other way out when the window refused it", () => {
    expect(triedText("copied", "Safari")).toMatch(/^Đã chép link.*Safari/);
    expect(triedText("opened", "Chrome")).toMatch(/^Đã mở trong Chrome/);
    for (const refused of [triedText("refused", "Safari"), triedText("stayed", "Chrome")]) expect(refused).toMatch(/^Chưa .*ba chấm.*mở bằng trình duyệt/);
  });
});

describe("the place kept for the line before the page is alive", () => {
  /** what the script in the root layout leaves on <html> in such a window */
  const mark = (userAgent: string, pathname = "/", standalone?: boolean) => {
    const marks: string[] = [];
    const document = { documentElement: { setAttribute: (name: string) => marks.push(name) } };
    new Function("navigator", "location", "document", IN_APP_FLAG)({ userAgent, standalone }, { pathname }, document);
    return marks;
  };

  it("is kept in the windows that get the line, and in no other", () => {
    for (const [k, ua] of Object.entries({ ...UA, ...NAMELESS })) expect(mark(ua), k).toEqual(["data-in-app"]);
    for (const [k, ua] of Object.entries(REAL)) expect(mark(ua), k).toEqual([]);
    expect(mark(NAMELESS.iphone, "/", true)).toEqual([]);
  });

  it("is kept on no page of the games", () => {
    for (const path of ["/tro-choi", "/tro-choi/nong-trai"]) expect(mark(UA.zalo, path), path).toEqual([]);
    expect(mark(UA.zalo, "/tu-vung")).toEqual(["data-in-app"]);
  });
});
