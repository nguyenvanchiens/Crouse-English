import { describe, expect, it } from "vitest";
import { appWindow, CARRY_PATH, chromeIntent, fullText, IN_APP_FLAG, inAppBrowser, lineText, noticeFor, triedText } from "./in-app";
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

  it("takes what was learned along to Chrome, and comes back to the page it was tapped on when there is no Chrome", () => {
    expect(chromeIntent("https://hoc.example.vn/mang-theo#cabc", "https://hoc.example.vn/luyen#chua-mo-duoc")).toBe(
      "intent://hoc.example.vn/mang-theo#cabc#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fhoc.example.vn%2Fluyen%23chua-mo-duoc;end",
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

  it("stays away from the page that takes progress along, which has its own way out", () => {
    for (const finished of [0, 5]) expect(noticeFor({ ...zalo, finished, path: CARRY_PATH })).toBeNull();
  });

  it("says before the first session that what is learnt here does not go along by itself, and where to", () => {
    expect(lineText("Zalo", "Chrome")).toBe("Tiến độ học trong Zalo không tự theo sang Chrome.");
    expect(lineText("Messenger", "Safari")).toBe("Tiến độ học trong Messenger không tự theo sang Safari.");
    expect(lineText("ứng dụng này", "Chrome")).toBe("Tiến độ học trong ứng dụng này không tự theo sang Chrome.");
  });

  it("tells who has learnt something that it stays in this window until they take it along, and by which button", () => {
    for (const [browser, button] of [["Chrome", "Mở Chrome"], ["Safari", "Chép link"]] as const) {
      const { title, text } = fullText("Zalo", browser);
      expect(title).toBe("Bạn đang học trong Zalo");
      expect(text).toContain(`“${button}”`);
      expect(text).toMatch(new RegExp(`đi theo.*${browser}|${browser}.*đi theo`));
      expect(text).not.toContain("từ đầu");
    }
  });

  it("says what became of a tap, and shows the other way out when the window refused it", () => {
    expect(triedText("copied", "Safari")).toMatch(/^Đã chép link.*Safari/);
    expect(triedText("opened", "Chrome")).toMatch(/^Đã mở trong Chrome/);
    for (const refused of [triedText("refused", "Safari"), triedText("stayed", "Chrome")]) expect(refused).toMatch(/^Chưa .*ba chấm.*mở bằng trình duyệt/);
  });

  it("does not send who has something to take along through the window's own menu, which would leave it behind", () => {
    for (const refused of [triedText("refused", "Safari", true), triedText("stayed", "Chrome", true)]) {
      expect(refused).toMatch(/^Chưa /);
      expect(refused).not.toContain("ba chấm");
    }
    expect(triedText("copied", "Safari", true)).toBe(triedText("copied", "Safari"));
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

  it("is kept neither on the page that takes progress along", () => {
    expect(mark(UA.zalo, CARRY_PATH)).toEqual([]);
  });

  it("is kept on no page of the games", () => {
    for (const path of ["/tro-choi", "/tro-choi/nong-trai"]) expect(mark(UA.zalo, path), path).toEqual([]);
    expect(mark(UA.zalo, "/tu-vung")).toEqual(["data-in-app"]);
  });
});
