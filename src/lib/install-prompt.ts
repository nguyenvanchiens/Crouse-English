"use client";

import { useSyncExternalStore } from "react";
import type { EarlyOffer } from "./early-offer";
import { isGamePage } from "./game-pages";
import { appWindow } from "./in-app";
import { addSeen, getSeen } from "./seen";

/*
 * Crouse on the home screen. Chrome and its kin offer to install a site by an event that comes once, soon after a page
 * has loaded and whichever page that is: it is kept here for the buttons on other pages. Safari has no such offer.
 */

/** The browser's offer (not in the DOM typings): its dialog opens once. */
interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Nothing offered; offered; the browser's dialog is open; the app is on its way; it is on this device. */
export type InstallState = "none" | "ready" | "asking" | "installing" | "installed";

/** That it was installed is remembered: in the browser it was installed from, nothing else tells. */
const APP = "app";
const INSTALLED = "installed";

let offer: InstallPrompt | null = null;
let state: InstallState | null = null;
const listeners = new Set<() => void>();

export const installState = (): InstallState => (state ??= getSeen(APP).includes(INSTALLED) ? "installed" : "none");

function become(next: InstallState, kept: InstallPrompt | null = null) {
  offer = kept;
  state = next;
  listeners.forEach((l) => l());
}

/** Keeps the browser's offer from whichever page it comes on; returns how to stop. */
export function watchInstall() {
  const onOffer = (e: Event) => {
    // the browser's own banner would cover the buttons of a lesson; over a game it is left to the browser
    if (!isGamePage(window.location.pathname)) e.preventDefault();
    become("ready", e as InstallPrompt);
  };
  const onInstalled = () => {
    addSeen(APP, [INSTALLED]);
    become("installed");
  };
  const { earlyOffer } = window as EarlyOffer;
  if (earlyOffer) onOffer(earlyOffer);
  window.addEventListener("beforeinstallprompt", onOffer);
  window.addEventListener("appinstalled", onInstalled);
  return () => {
    window.removeEventListener("beforeinstallprompt", onOffer);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

/** Opens the browser's dialog: what was answered there, or null when it did not open. */
export async function install(): Promise<"accepted" | "dismissed" | null> {
  const asked = offer;
  if (!asked) return null;
  become("asking");
  let outcome: "accepted" | "dismissed" | null = null;
  try {
    await asked.prompt();
    ({ outcome } = await asked.userChoice);
  } catch {
    // no dialog: the steps by hand are left
  }
  // unless the app is there already, or the browser has offered again
  if (state === "asking") become(outcome === "accepted" ? "installing" : "none");
  return outcome;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useInstall = (): InstallState => useSyncExternalStore(subscribe, installState, () => "none");

/** What the home page offers, once, so that Crouse is at hand and what was learnt is kept. */
export type Offer = "install" | "safari-early" | "safari-weekly";

const OFFERS = "offers";
const INSTALL = "install";
export const offerAnswered = (): boolean => getSeen(OFFERS).includes(INSTALL);
export const answerOffer = () => addSeen(OFFERS, [INSTALL]);

/** Safari on an iPhone, or on an iPad, which calls itself a Mac; the other browsers there add a name to what it says. */
const isPhoneSafari = (userAgent: string, touchPoints: number): boolean =>
  (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)) && /Version\/[\d.]+ (Mobile\/\w+ )?Safari\/[\d.]+$/.test(userAgent);

/** `days`: how many the learner has studied; `ready`: the browser offers to install. */
export function offerFor(where: { userAgent: string; touchPoints: number; ownApp: boolean; days: number; ready: boolean; answered: boolean }): Offer | null {
  const { userAgent, touchPoints, ownApp, days, ready, answered } = where;
  if (answered || ownApp || appWindow(userAgent, ownApp)) return null;
  // Safari may clear what a site has saved when it is not visited for seven days. The app on its home screen is spared,
  // but starts empty: worth it for who has little to lose, the others keep what they have by coming back every week
  if (isPhoneSafari(userAgent, touchPoints)) return days < 2 ? null : days < 4 ? "safari-early" : "safari-weekly";
  return ready && days >= 3 ? "install" : null;
}

const SAFARI_FORGETS = "Nếu bạn nghỉ hơn 7 ngày, Safari có thể xóa tiến độ học.";
/** `touch`: a phone or a tablet, not a computer with a mouse. */
export const offerText = (offer: Offer, touch: boolean): string =>
  ({
    install: touch ? "Đưa Crouse ra màn hình chính, chạm một cái là học." : "Cài Crouse vào máy tính, bấm một cái là học.",
    "safari-early": `${SAFARI_FORGETS} Đưa Crouse ra màn hình chính để giữ. Ở đó bạn bắt đầu lại từ đầu, nên làm sớm nhé.`,
    "safari-weekly": `${SAFARI_FORGETS} Mỗi tuần vào học ít nhất một lần là giữ được.`,
  })[offer];
