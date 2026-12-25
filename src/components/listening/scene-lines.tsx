"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import type { Scene } from "@/lib/practice";
import { toneOf } from "./scene-stage";
import { canHear, type SceneControl } from "./use-scene-player";

/** After a scroll by hand, the lines are left where they are for this long. */
const LEFT_ALONE_MS = 4000;

/**
 * The lines of a scene in writing, said one after another: the one being said is marked and kept in sight. A tap on a
 * line says it again and shows what it means. `showVi`: every meaning at once. `tight`: in a low box that scrolls.
 * `asked`: the button that brought them is gone, the keyboard goes on at their start.
 */
export function SceneLines({
  scene,
  from = 0,
  to = scene.lines.length,
  player,
  showVi = false,
  follow = false,
  tight = false,
  asked = false,
  onLine,
}: {
  scene: Scene;
  from?: number;
  to?: number;
  player: SceneControl;
  showVi?: boolean;
  follow?: boolean;
  tight?: boolean;
  asked?: boolean;
  /** a line was tapped; without it the line is simply played */
  onLine?: (line: number) => void;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const byHand = useRef(0);
  const current = player.playing ? player.line : -1;
  useEffect(() => {
    if (asked) list.current?.focus({ preventScroll: true });
  }, [asked]);
  useEffect(() => {
    if (!follow || current < 0 || Date.now() - byHand.current < LEFT_ALONE_MS) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current?.querySelector(`[data-line="${current}"]`)?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
  }, [current, follow]);
  useEffect(() => {
    const touched = () => {
      byHand.current = Date.now();
    };
    window.addEventListener("wheel", touched, { passive: true });
    window.addEventListener("touchmove", touched, { passive: true });
    return () => {
      window.removeEventListener("wheel", touched);
      window.removeEventListener("touchmove", touched);
    };
  }, []);

  return (
    <ol ref={list} tabIndex={-1} className={`focus-quiet ${tight ? "" : "space-y-2.5 short:space-y-1.5"}`} aria-label="Lời thoại">
      {scene.lines.slice(from, to).map((l, k) => {
        const i = from + k;
        const said = i === current;
        const after = k > 0 && scene.joins?.includes(i);
        return (
          // with some of the next line under it, when it has to be brought into sight
          <li key={i} data-line={i} className={tight ? "scroll-my-1" : "scroll-mb-24 scroll-mt-4"}>
            {after && <p className={`text-center text-sm font-bold text-ink-soft ${tight ? "py-1" : "pb-1 pt-3"}`}>Cảnh tiếp theo</p>}
            <button
              type="button"
              aria-current={said || undefined}
              onClick={() => {
                setOpen((o) => (o === i && !player.playing ? null : i));
                if (onLine) onLine(i);
                else if (canHear(player)) player.play(i, i + 1);
              }}
              className={`flex w-full items-start gap-3 text-left transition-colors duration-150 ${
                tight
                  ? `min-h-11 px-3 py-2 ${said ? "bg-sun-soft" : "hover:bg-sky"}`
                  : `rounded-2xl border-2 px-3.5 py-2.5 short:py-1.5 ${said ? "border-ink bg-sun-soft" : "border-ink/15 bg-card hover:border-ink/40"}`
              }`}
            >
              <span aria-hidden className={`mt-1.5 size-3 shrink-0 rounded-full border border-ink ${toneOf(scene, l.who)}`} />
              <span className="min-w-0 flex-1">
                <span className={`text-sm font-bold text-ink-soft ${tight ? "mr-1.5" : "block"}`}>{l.who}</span>
                <span lang="en" className={`font-display text-lg font-semibold leading-snug ${tight ? "" : "block"}`}>
                  {l.en}
                </span>
                {l.note && <span className="block text-sm italic text-ink-soft">[{l.note}]</span>}
                {(showVi || open === i) && <span className="mt-0.5 block text-ink-soft">{l.vi}</span>}
              </span>
              {canHear(player) && <Volume2 aria-hidden className={`mt-1 size-5 shrink-0 ${said ? "text-tangerine-deep" : "text-ink/30"}`} />}
              <span className="sr-only">, chạm để nghe câu này và xem nghĩa</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
