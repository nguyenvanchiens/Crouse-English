"use client";

import { createContext, useContext, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

/*
 * The two buttons under the thumb. Most questions leave them to the session ("Bỏ qua | Kiểm tra"); a screen that is
 * played, said or written has its own, which it puts in the session's footer from where it stands.
 */

export interface FootButton {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: ReactNode;
}

export function FootButtons({ side, main, mainRef, tone = "btn-primary" }: { side?: FootButton | null; main: FootButton; mainRef: RefObject<HTMLButtonElement | null>; tone?: string }) {
  return (
    <>
      {side && (
        <button type="button" onClick={side.onPress} disabled={side.disabled} className="btn btn-ghost min-h-14 shrink-0 px-4 text-base short:min-h-11">
          {side.icon}
          {side.label}
        </button>
      )}
      <button ref={mainRef} type="button" onClick={main.onPress} disabled={main.disabled} className={`btn min-h-14 flex-1 px-4 text-lg sm:min-w-48 sm:flex-none short:min-h-11 ${tone}`}>
        {main.icon}
        {main.label}
      </button>
    </>
  );
}

interface FootPlace {
  slot: HTMLElement | null;
  noteSlot: HTMLElement | null;
  mainRef: RefObject<HTMLButtonElement | null>;
}
const Place = createContext<FootPlace | null>(null);
/** `slot`, `noteSlot`: the elements of the footer that a screen's own buttons, and what it says above them, go into. */
export const FootProvider = Place.Provider;

/** A screen's own buttons, and what it has to say above them. */
export function Foot({ side, main, note }: { side?: FootButton | null; main: FootButton; note?: ReactNode }) {
  const place = useContext(Place);
  if (!place?.slot) return null;
  return (
    <>
      {createPortal(<FootButtons side={side} main={main} mainRef={place.mainRef} />, place.slot)}
      {note && place.noteSlot && createPortal(note, place.noteSlot)}
    </>
  );
}
