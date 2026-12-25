"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { onward } from "@/lib/lesson-steps";
import { TWICE_MS } from "@/lib/twice";

/** A tap this soon after a step has come was meant for the one before it: the second of a double tap. */

interface StepBarProps {
  /** the names of the lesson's steps, in order */
  names: string[];
  completed: boolean[];
  /** the step on the screen */
  at: number;
  /** its steps open in any order (see lib/lesson-steps) */
  open: boolean;
  /** the whole lesson was done in full once before */
  wasFull: boolean;
  /** what the step on the screen asks before it is done */
  hint: string;
  onStep: (k: number) => void;
  onFinish: () => void;
}

/**
 * At the bottom of every step: back, what is still to do, and the way on. A step of an open lesson can be left out; the
 * bar then names those left out once the last one is done, and leads to them: a full lesson is every step of it.
 */
export function StepBar({ names, completed, at, open, wasFull, hint, onStep, onFinish }: StepBarProps) {
  const cameAt = useRef(0);
  useEffect(() => {
    cameAt.current = performance.now();
  }, [at]);
  /** A tap in the bar, before its button gets it. */
  const beforeTap = (e: MouseEvent) => {
    if (performance.now() - cameAt.current < TWICE_MS) e.stopPropagation();
  };

  const done = completed[at];
  const next = onward(completed, at, open);
  const goesBack = typeof next === "number" && next < at;
  const ends = next === "finish" || (next === null && (open || at === names.length - 1));
  const missing = names.filter((_, k) => !completed[k]);

  const leftOut = wasFull
    ? "Bạn đã học đầy đủ bài này rồi, học lại bước nào cũng được."
    : `Còn ${missing.length} bước nữa là học đầy đủ bài này: ${missing.join(", ")}.`;
  const note = !done ? hint : goesBack ? leftOut : null;
  const tone = done ? "font-medium" : "text-ink-soft";

  let label = done || next === null ? "Tiếp tục" : "Bỏ qua bước này";
  if (ends) label = "Hoàn thành bài học";
  else if (goesBack) label = `Làm bước ${next + 1}: ${names[next]}`;

  return (
    // stays at the bottom of the screen: a lecture is long, and the way on should not be at its very end
    <div data-over-page="all" onClickCapture={beforeTap} className="sticky bottom-0 z-20 -mx-4 mt-10 border-t-[2.5px] border-ink bg-card/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:-mx-6 sm:px-6">
      <div role="status" className="sm:hidden">
        {note && <p className={`mb-2 text-sm ${tone}`}>{note}</p>}
      </div>
      <div className="flex items-center justify-between gap-3">
        <button type="button" className="btn btn-ghost px-4" disabled={at === 0} onClick={() => onStep(at - 1)} aria-label="Bước trước">
          <ChevronLeft className="size-5" aria-hidden />
          <span className="hidden sm:inline">Bước trước</span>
        </button>
        <p role="status" className={`hidden flex-1 text-right text-sm sm:block ${tone}`}>{note}</p>
        <button
          type="button"
          className={`btn flex-1 px-4 sm:flex-none sm:px-6 ${done || next === null ? "btn-primary" : "btn-ghost"}`}
          disabled={next === null}
          onClick={() => (next === "finish" ? onFinish() : next !== null && onStep(next))}
        >
          {next === null && <Lock className="size-4" aria-hidden />}
          {label}
          {typeof next === "number" && !goesBack && <ChevronRight className="size-5" aria-hidden />}
        </button>
      </div>
    </div>
  );
}
