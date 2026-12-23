import { describe, expect, it } from "vitest";
import { chromeIntent, inAppBrowser } from "./in-app";

const UA = {
  facebookAndroid: "Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/484.0.0.0.10;]",
  facebookIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 [FBAN/FBIOS;FBAV/488.0.0.0;FBBV/1;FBDV/iPhone15,2]",
  messengerAndroid: "Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/129.0.0.0 Mobile Safari/537.36 [FB_IAB/Orca-Android;FBAV/480.0.0.0;]",
  instagram: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 350.0.0.0 (iPhone15,2; iOS 18_1)",
  zalo: "Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/128.0.0.0 Mobile Safari/537.36 Zalo android/24100000 ZaloTheme/light ZaloLanguage/vi",
  tiktok: "Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/128.0.0.0 Mobile Safari/537.36 trill_360000 BytedanceWebview/d8a21c6",
};
const REAL = {
  chromeAndroid: "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  safari: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  desktop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  edge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
};

describe("a page opened inside another app", () => {
  it("names the app, so the learner knows which window this is", () => {
    expect(Object.fromEntries(Object.entries(UA).map(([k, ua]) => [k, inAppBrowser(ua)]))).toEqual({
      facebookAndroid: "Facebook",
      facebookIos: "Facebook",
      messengerAndroid: "Messenger",
      instagram: "Instagram",
      zalo: "Zalo",
      tiktok: "TikTok",
    });
  });

  it("leaves real browsers alone", () => {
    for (const [k, ua] of Object.entries(REAL)) expect(inAppBrowser(ua), k).toBeNull();
  });

  it("opens the same page in Chrome on Android", () => {
    expect(chromeIntent("https://hoc.example.vn/luyen?x=1")).toBe(
      "intent://hoc.example.vn/luyen?x=1#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fhoc.example.vn%2Fluyen%3Fx%3D1;end",
    );
  });
});
