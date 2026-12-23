"use client";

import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { Copy, ExternalLink, X } from "lucide-react";
import { chromeIntent, inAppBrowser } from "@/lib/in-app";

const CLOSED_KEY = "ce:in-app-closed";
const noop = () => () => {};
const readApp = () => inAppBrowser(navigator.userAgent);
const readClosed = () => {
  try {
    return window.sessionStorage.getItem(CLOSED_KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * For a visitor who tapped the link in Facebook, Zalo…: that app's window keeps its own storage, so the streak
 * and the words learnt there are gone when they come back in their browser. It offers the way out before they
 * start. Not on the games' pages, whose map is sized to the screen.
 */
export function InAppNotice() {
  const pathname = usePathname();
  const app = useSyncExternalStore(noop, readApp, () => null);
  const closedBefore = useSyncExternalStore(noop, readClosed, () => true);
  const [closed, setClosed] = useState(false);
  const [copied, setCopied] = useState<boolean | null>(null);
  if (!app || closed || closedBefore || pathname.startsWith("/tro-choi")) return null;
  const android = /Android/i.test(navigator.userAgent);
  const close = () => {
    setClosed(true);
    try {
      window.sessionStorage.setItem(CLOSED_KEY, "1");
    } catch {
      // storage unavailable: it stays closed until the page is opened again
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <aside aria-label="Mở bằng trình duyệt" className="border-b-[2.5px] border-ink bg-sun-soft">
      <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-extrabold leading-tight">Bạn đang mở trong {app}</p>
          <p className="mt-1 text-[0.9375rem]">
            Tiến độ học ở đây sẽ không theo bạn khi mở lại bằng {android ? "Chrome" : "Safari"}. Hãy chuyển sang trình duyệt trước khi học.
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {android && (
              <a href={chromeIntent(window.location.href)} className="btn btn-primary min-h-11 px-4 py-2 text-base">
                <ExternalLink className="size-5" aria-hidden />
                Mở bằng Chrome
              </a>
            )}
            <button type="button" onClick={copy} className="btn btn-ghost min-h-11 px-4 py-2 text-base">
              <Copy className="size-5" aria-hidden />
              {copied ? "Đã chép link" : "Chép link"}
            </button>
          </div>
          <p role="status" className="mt-2 text-sm text-ink-soft">
            {copied === false
              ? `Chưa chép được. Địa chỉ trang: ${window.location.host}`
              : copied
                ? `Mở ${android ? "Chrome" : "Safari"} rồi dán link vào thanh địa chỉ.`
                : android
                  ? ""
                  : "Hoặc bấm nút ⋯ ở góc màn hình rồi chọn mở bằng trình duyệt."}
          </p>
        </div>
        <button type="button" onClick={close} aria-label="Đóng" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-card">
          <X className="size-5" aria-hidden />
        </button>
      </div>
    </aside>
  );
}
