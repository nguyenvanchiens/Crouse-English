import { GAMES, isGamePage } from "./game-pages";

/*
 * A link tapped in Facebook, Messenger, Zalo… opens in that app's own window, not in the phone's browser. Its
 * storage is its own: what is learnt there is not found again when the site is opened in Chrome or Safari, and
 * the microphone and "add to home screen" are missing. These tell such a window from a real browser.
 */
const APPS: [RegExp, string][] = [
  // Messenger also says FBAV, so it comes before Facebook
  [/Orca-Android|MessengerForiOS|MessengerLiteForiOS/i, "Messenger"],
  [/FBAN|FBAV|FB_IAB/, "Facebook"],
  [/Instagram/, "Instagram"],
  [/\bZalo\b/i, "Zalo"],
  [/BytedanceWebview|musical_ly|TikTok|\btrill_/i, "TikTok"],
];

/** The app whose window the page is open in, or null in a real browser. */
export const inAppBrowser = (userAgent: string): string | null => APPS.find(([re]) => re.test(userAgent))?.[1] ?? null;

/**
 * The window of an app that does not say which it is: Android marks it (and Opera Mini, a browser all the same), on
 * an iPhone it lacks the "Safari" that every browser there says of itself.
 */
const NAMELESS = /; wv\)(?!.* OPR\/)|\((iPhone|iPad|iPod)(?!.* Safari\/)/;

/** What to call the app whose window this is, or null in a browser and in the site's own app, which on an iPhone looks the same. */
export const appWindow = (userAgent: string, ownApp: boolean): string | null =>
  inAppBrowser(userAgent) ?? (!ownApp && NAMELESS.test(userAgent) ? "ứng dụng này" : null);

/** Whether the site is open as the app on the home screen (an iPhone has a word of its own for it, not in the DOM typings). */
export const isOwnApp = (): boolean => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** The page that takes what was learned to another browser or device (lib/carry); in such a window it has its own way out. */
export const CARRY_PATH = "/mang-theo";

/** What stands over a page in such a window: one line until something is finished, then the whole notice until it is closed. */
export function noticeFor({ app, finished, closed, path }: { app: string | null; finished: number; closed: boolean; path: string }): "line" | "full" | null {
  if (!app || isGamePage(path) || path === CARRY_PATH) return null;
  if (finished === 0) return "line";
  return closed ? null : "full";
}

/** The phone's own browser, where the learner goes from such a window. */
export type PhoneBrowser = "Chrome" | "Safari";

export const lineText = (app: string, browser: PhoneBrowser): string => `Tiến độ học trong ${app} không tự theo sang ${browser}.`;

/** For who has something to lose by going: it goes with them. No page can open Safari, so an iPhone gets the link to paste there. */
export const fullText = (app: string, browser: PhoneBrowser): { title: string; text: string } => ({
  title: `Bạn đang học trong ${app}`,
  text:
    browser === "Chrome"
      ? "Tiến độ đang chỉ có ở đây. Bấm “Mở Chrome”, những gì đã học đi theo sang Chrome, lần sau bạn học ở đó."
      : "Tiến độ đang chỉ có ở đây. Bấm “Chép link” rồi dán vào Safari, những gì đã học đi theo sang đó.",
});

/** What became of a tap on the notice: Chrome is being opened, has come up, has not; the link is copied, or the window did not allow it. */
export type Tried = "opening" | "opened" | "stayed" | "copied" | "refused";

/** the way out that every such window has of its own */
const MENU = "Bấm ba chấm ở góc, chọn mở bằng trình duyệt.";
/** `along`: there is progress to take; the window's own menu would leave it behind, the page for it shows another way. */
export const triedText = (tried: Tried, browser: PhoneBrowser, along = false): string =>
  ({
    opening: `Đang mở ${browser}…`,
    opened: `Đã mở trong ${browser}. Bạn học ở bên đó nhé.`,
    stayed: along ? `Chưa mở được ${browser}.` : `Chưa mở được. ${MENU}`,
    copied: `Đã chép link. Mở ${browser} rồi dán vào thanh địa chỉ.`,
    refused: along ? "Chưa chép được." : `Chưa chép được. ${MENU}`,
  })[tried];

/**
 * Runs before the page paints: marks a page in such a window, so that the line's place is kept from the first moment
 * and nothing moves under the thumb when the line comes.
 */
export const IN_APP_FLAG = `try{if(!navigator.standalone&&location.pathname.indexOf("${GAMES}")&&location.pathname.indexOf("${CARRY_PATH}")&&[${[...APPS.map(([re]) => re), NAMELESS].join()}].some(function(m){return m.test(navigator.userAgent)}))document.documentElement.setAttribute("data-in-app","")}catch(e){}`;

/** A link that opens `href` in Chrome from inside another Android app; without Chrome this window opens `back`. */
export function chromeIntent(href: string, back = href): string {
  const url = new URL(href);
  // Android takes the last "#" for its own
  return `intent://${url.host}${url.pathname}${url.search}${url.hash}#Intent;scheme=${url.protocol.replace(":", "")};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(back)};end`;
}
