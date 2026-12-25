"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Copy, ExternalLink, X } from "lucide-react";
import { copyText } from "@/lib/copy-text";
import { appWindow, chromeIntent, fullText, isOwnApp, lineText, noticeFor, triedText, type PhoneBrowser, type Tried } from "@/lib/in-app";
import { thingsFinished } from "@/lib/keep-data";
import { useProgress } from "@/lib/progress";
import type { ProgressState } from "@/lib/progress-core";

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

/** The link that opens elsewhere what was learned here, made anew when there is more of it; null until it is made. */
function useCarryLink(state: ProgressState): string | null {
  const [link, setLink] = useState<string | null>(null);
  useEffect(() => {
    let wanted = true;
    // for the few who need it: not in the bundle of every page
    void import("@/lib/carry")
      .then(({ carryLink }) => carryLink(window.location.origin))
      .then(
        (made) => wanted && setLink(made),
        () => {},
      );
    return () => {
      wanted = false;
    };
  }, [state]);
  return link;
}

/** The ways out of such a window, to this page or to what `carried` opens, and what became of the last tap on one. */
function useWayOut(carried: string | null = null) {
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
    toChrome: { href: chromeIntent(carried ?? page, page + CAME_BACK), onClick: () => setTried("opening") },
    copyLink: async () => setTried((await copyText(carried ?? page)) ? "copied" : "refused"),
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

function Full({ app, browser, state, onClose }: Shown & { state: ProgressState; onClose: () => void }) {
  const carried = useCarryLink(state);
  const { tried, toChrome, copyLink } = useWayOut(carried);
  const { title, text } = fullText(app, browser);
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
            {tried && triedText(tried, browser, carried !== null)}
            {carried && (tried === "stayed" || tried === "refused") && (
              <>
                {" "}
                {/* there the address itself holds what was learned, so the window's own menu takes it along */}
                <a href={carried} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-4">Xem cách khác</a>
              </>
            )}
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
function Notice({ finished, closed, path, state, onClose, ...shown }: Shown & { finished: number; closed: boolean; path: string; state: ProgressState; onClose: () => void }) {
  const [atFirst] = useState(finished);
  const notice = noticeFor({ app: shown.app, finished: atFirst, closed, path });
  if (notice === "line") return <Line {...shown} />;
  return notice && <Full {...shown} state={state} onClose={onClose} />;
}

/**
 * For a visitor who tapped the link in Facebook, Zalo…: that app's window keeps its own storage, so the streak
 * and the words learnt there are gone when they come back in their browser. It offers the way out: in one line
 * before they start, and once they have something to lose, a link that takes it along. Not on the games' pages, whose
 * map is sized to the screen.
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
  return <Notice key={path} app={app} browser={browser} state={state} finished={thingsFinished(state)} closed={closed || closedBefore} path={path} onClose={close} />;
}
