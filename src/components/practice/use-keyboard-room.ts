"use client";

import { useEffect, type RefObject } from "react";
import { roomOver } from "@/lib/keyboard-room";

const isField = (el: Element | null): el is HTMLElement => (el instanceof HTMLInputElement && el.type !== "checkbox") || el instanceof HTMLTextAreaElement;

/**
 * A phone's keyboard lies over a page without making it smaller. While it is open the screen is as high as what is seen
 * over it: what is written stands in sight, and the button under it stays in reach.
 */
export function useKeyboardRoom(screen: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    let height = 0;
    const fit = () => {
      const root = screen.current;
      if (!root) return;
      const field = document.activeElement;
      // with reduced motion everything has a transition of a moment (see globals.css): the field is looked for at the height that holds
      root.style.transitionProperty = "none";
      const room = roomOver({ page: document.documentElement.clientHeight, seen: view.height, top: view.offsetTop, scale: view.scale, writing: isField(field) });
      root.style.height = room ? `${room.height}px` : "";
      root.style.marginTop = room ? `${room.top}px` : "";
      if (room && room.height !== height) field?.scrollIntoView({ block: "center" });
      height = room?.height ?? 0;
    };
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
    };
  }, [screen]);
}
