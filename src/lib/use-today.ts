import { useSyncExternalStore } from "react";
import { todayKey } from "./progress-core";

/** Calls `look` when a new day begins, and whenever the page is shown again. */
export function watchDay(look: () => void, page: EventTarget): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const wait = () => {
    const now = new Date();
    timer = setTimeout(turn, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() - now.getTime());
  };
  const turn = () => {
    look();
    wait();
  };
  const shown = () => {
    clearTimeout(timer);
    turn();
  };
  wait();
  page.addEventListener("visibilitychange", shown);
  return () => {
    clearTimeout(timer);
    page.removeEventListener("visibilitychange", shown);
  };
}

const subscribe = (look: () => void) => watchDay(look, document);

/** Today (todayKey), also on a page that was left open overnight. "" while the page is built. */
export const useToday = (): string => useSyncExternalStore(subscribe, () => todayKey(), () => "");
