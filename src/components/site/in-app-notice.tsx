"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Copy, ExternalLink, X } from "lucide-react";
import { appWindow, chromeIntent, fullText, isOwnApp, lineText, noticeFor, triedText, type PhoneBrowser, type Tried } from "@/lib/in-app";
import { thingsFinished } from "@/lib/keep-data";
import { useProgress } from "@/lib/progress";

const CLOSED_KEY = "ce:in-app-closed";
/** On the address that comes back to this window when the phone could not open Chrome. */
const CAME_BACK = "#chua-mo-duoc";
const BAR = "border-b-[2.5px] border-ink bg-sun-soft";

const noop = () => () => {};
const readApp = () => appWindow(navigator.userAgent, isOwnApp());
const readClosed = () => {
  try {
    return window.sessionStorage.getItem(CLOSED_KEY) === "1";
  } catch {
    return false;
  }
};

/** Copies the link; some of these windows refuse it to a page but still copy what is marked on it. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const button = document.activeElement;
    const box = document.createElement("textarea");
    box.value = text;
    box.readOnly = true;
    box.className = "fixed top-0 opacity-0";
    document.body.append(box);
    box.select();
    const copied = document.execCommand("copy");
    box.remove();
    if (button instanceof HTMLElement) button.focus();
    return copied;
  }
}

/** The ways out of such a window, and what became of the last tap on one. */
function useWayOut() {
  const [tried, setTried] = useState<Tried | null>(() => (window.location.hash === CAME_BACK ? "stayed" : null));
  useEffect(() => {
    if (tried !== "opening") return;
    const stayed = window.setTimeout(() => setTried("stayed"), 3000);
    const left = () => document.hidden && setTried("opened");
    document.addEventListener("visibilitychange", left);
    return () => {
      window.clearTimeout(stayed);
      document.removeEventListener("visibilitychange", left);
    };
  }, [tried]);
  const page = window.location.href.split("#")[0];
  return {
    tried,
    toChrome: { href: chromeIntent(page + CAME_BACK), onClick: () => setTried("opening") },
    copyLink: async () => setTried((await copyText(page)) ? "copied" : "refused"),
  };
}

interface Shown { app: string; browser: PhoneBrowser }

function Line({ app, browser }: Shown) {
  const { tried, toChrome, copyLink } = useWayOut();
  const look = "btn btn-ghost min-h-11 shrink-0 px-3 py-1 text-sm";
  return (
    <aside aria-label="Mở bằng trình duyệt" className={BAR}>
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 pb-2 pt-1 sm:px-6">
        <p role="status" className="min-w-0 flex-1 text-balance text-sm leading-snug">{tried ? triedText(tried, browser) : lineText(app, browser)}</p>
        {browser === "Chrome" ? (
          <a {...toChrome} className={look}>Mở Chrome</a>
        ) : (
          <button type="button" onClick={copyLink} className={look}>Chép link</button>
        )}
      </div>
    </aside>
  );
}

function Full({ app, browser, onClose }: Shown & { onClose: () => void }) {
  const { tried, toChrome, copyLink } = useWayOut();
  const { title, text, tip } = fullText(app, browser);
  const look = "btn min-h-11 px-4 py-2 text-base";
  return (
    <aside aria-label="Mở bằng trình duyệt" className={BAR}>
      <div className="relative mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <p className="pr-12 font-display text-lg font-extrabold leading-tight">{title}</p>
        <p className="mt-1 text-pretty text-[0.9375rem] leading-snug">{text}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2">
          {browser === "Chrome" && (
            <a {...toChrome} className={`${look} btn-primary`}>
              <ExternalLink className="size-5" aria-hidden />
              Mở Chrome
            </a>
          )}
          <button type="button" onClick={copyLink} className={`${look} btn-ghost`}>
            <Copy className="size-5" aria-hidden />
            Chép link
          </button>
          {/* beside the one button of an iPhone, under the two of the others */}
          <p role="status" className={`text-balance text-sm leading-snug text-ink-soft ${browser === "Safari" ? "min-w-0 flex-1" : "basis-full not-empty:mt-2"}`}>
            {tried ? triedText(tried, browser) : tip}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Đóng" className="absolute right-2 top-0.5 grid size-11 place-items-center rounded-full hover:bg-card sm:right-4">
          <X className="size-5" aria-hidden />
        </button>
      </div>
    </aside>
  );
}

/** The notice a page is opened with: finishing the level test must not move its result down under the learner. */
function Notice({ finished, closed, path, onClose, ...shown }: Shown & { finished: number; closed: boolean; path: string; onClose: () => void }) {
  const [atFirst] = useState(finished);
  const notice = noticeFor({ app: shown.app, finished: atFirst, closed, path });
  if (notice === "line") return <Line {...shown} />;
  return notice && <Full {...shown} onClose={onClose} />;
}

/**
 * For a visitor who tapped the link in Facebook, Zalo…: that app's window keeps its own storage, so the streak
 * and the words learnt there are gone when they come back in their browser. It offers the way out: in one line
 * before they start, with more to say once they have something to lose. Not on the games' pages, whose map is
 * sized to the screen.
 */
export function InAppNotice() {
  const path = usePathname();
  const { state, ready } = useProgress();
  const app = useSyncExternalStore(noop, readApp, () => null);
  const closedBefore = useSyncExternalStore(noop, readClosed, () => false);
  const [closed, setClosed] = useState(false);
  // the place of a newcomer's line, two lines of words or three, where the root layout has marked such a window (IN_APP_FLAG)
  if (!ready)
    return (
      <div aria-hidden className={`${BAR} hidden [[data-in-app]:not([data-learner])_&]:block`}>
        <div className="h-[4.359rem] min-[22rem]:h-14" />
      </div>
    );
  if (!app) return null;
  const close = () => {
    setClosed(true);
    try {
      window.sessionStorage.setItem(CLOSED_KEY, "1");
    } catch {
      // storage unavailable: it stays closed until the page is opened again
    }
  };
  const browser = /Android/i.test(navigator.userAgent) ? "Chrome" : "Safari";
  return <Notice key={path} app={app} browser={browser} finished={thingsFinished(state)} closed={closed || closedBefore} path={path} onClose={close} />;
}
