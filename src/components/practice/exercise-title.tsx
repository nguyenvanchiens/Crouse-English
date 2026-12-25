"use client";

import { createContext, useContext, type ReactNode } from "react";
import { Lightbulb } from "lucide-react";
import { ItemTitle } from "./item-ui";

const Tip = createContext<(() => void) | null>(null);
/** Opens the lesson's grammar point; null where it is of no help. */
export const TipProvider = Tip.Provider;

/** The title of an exercise, and beside it the way to the lesson's grammar point: on a row of its own it would push the question down. */
export function ExerciseTitle({ children }: { children: ReactNode }) {
  const openTip = useContext(Tip);
  return (
    <div className="flex items-center justify-between gap-2 [&>h2]:text-balance max-sm:[@media(max-height:44rem)]:[&>h2]:text-xl">
      <ItemTitle>{children}</ItemTitle>
      {openTip && (
        <button type="button" onClick={openTip} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-ink bg-leaf-soft px-4 font-semibold hover:bg-sun-soft">
          <Lightbulb className="size-5" aria-hidden />
          Xem mẹo
        </button>
      )}
    </div>
  );
}
