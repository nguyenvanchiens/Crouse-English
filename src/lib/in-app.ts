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

/** A link that opens `href` in Chrome from inside another Android app; without Chrome it opens as usual. */
export function chromeIntent(href: string): string {
  const url = new URL(href);
  // Android takes the last "#" for its own
  return `intent://${url.host}${url.pathname}${url.search}${url.hash}#Intent;scheme=${url.protocol.replace(":", "")};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}
