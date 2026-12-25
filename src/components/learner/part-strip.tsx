import { BookOpenText, Check, Headphones, Layers, MessagesSquare, PenLine, Puzzle, type LucideIcon } from "lucide-react";
import type { LessonPart } from "@/content/types";
import type { PartMark } from "@/lib/part-text";

/** The sign of each short session, the same on every screen. */
export const PART_ICONS: Record<LessonPart, LucideIcon> = { words: Layers, talk: MessagesSquare, hear: Headphones, drill: Puzzle, read: BookOpenText, own: PenLine };

const TILE: Record<PartMark["state"], string> = {
  done: "border-ink bg-leaf text-card",
  now: "border-ink bg-tangerine text-ink shadow-[0_3px_0_0_var(--color-ink)] -translate-y-[3px]",
  ahead: "border-ink/30 bg-card text-ink-soft",
};

/**
 * The five short sessions of a lesson in a row, each with its sign: those done, the one that is next, those to come. What
 * it shows is said once, for who does not see it. `lit`: the one just finished, which pops in and keeps a rim of light.
 */
export function PartStrip({ marks, lit = null, className = "" }: { marks: PartMark[]; lit?: LessonPart | null; className?: string }) {
  if (marks.length === 0) return null;
  return (
    <div role="img" aria-label={`Đã xong ${marks.filter((m) => m.state === "done").length}/${marks.length} phần`} className={`flex gap-1.5 ${className}`}>
      {marks.map(({ part, state }) => {
        const Icon = PART_ICONS[part];
        return (
          <span key={part} className={`relative grid h-10 flex-1 place-items-center rounded-xl border-2 ${TILE[state]} ${part === lit ? "practice-pop ring-4 ring-sun [animation-delay:350ms]" : ""}`}>
            <Icon className="size-5" strokeWidth={2.4} aria-hidden />
            {state === "done" && (
              <span className="absolute -right-1 -top-1.5 grid size-4 place-items-center rounded-full border-2 border-ink bg-card text-leaf">
                <Check className="size-2.5" strokeWidth={5} aria-hidden />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

const ARC: Record<PartMark["state"], string> = { done: "var(--color-leaf)", now: "var(--color-tangerine)", ahead: "var(--color-card)" };
/** Of the hundred its box is wide. */
const RADIUS = 44;
/** Between two arcs, in degrees. */
const GAP = 16;

/** The same as a ring to put around a lesson's button on the path, from the top clockwise. A decoration: the button says how far the lesson is. */
export function PartRing({ marks, className = "" }: { marks: PartMark[]; className?: string }) {
  const each = 360 / marks.length;
  const point = (deg: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(50 + RADIUS * Math.cos(a)).toFixed(2)} ${(50 + RADIUS * Math.sin(a)).toFixed(2)}`;
  };
  const arc = (i: number) => `M ${point(i * each + GAP / 2)} A ${RADIUS} ${RADIUS} 0 0 1 ${point((i + 1) * each - GAP / 2)}`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={className} fill="none" strokeLinecap="round">
      {marks.map(({ part, state }, i) => (
        <g key={part}>
          <path d={arc(i)} stroke="var(--color-ink)" strokeWidth={9} opacity={state === "ahead" ? 0.3 : 1} />
          <path d={arc(i)} stroke={ARC[state]} strokeWidth={5} />
        </g>
      ))}
    </svg>
  );
}
