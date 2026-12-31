import type { KeyboardEvent } from "react";
import type { GlossPiece } from "@/lib/practice";

/**
 * The words of a paragraph, those with a meaning to be tapped, the harder ones underlined. They are not buttons to the
 * page: a button does not break with its line, and lets a full stop fall on the next one. `tapped`: the one last tapped.
 */
export function GlossWords({ pieces, tapped, onTap }: { pieces: readonly GlossPiece[]; tapped: number | null; onTap: (at: number) => void }) {
  return pieces.map((x, k) =>
    x.vi ? (
      <span
        key={k}
        role="button"
        tabIndex={x.hard ? 0 : -1}
        aria-pressed={tapped === k}
        onClick={() => onTap(k)}
        onKeyDown={(e: KeyboardEvent) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          e.stopPropagation();
          onTap(k);
        }}
        className={`cursor-pointer rounded-md box-decoration-clone ${x.hard ? "underline decoration-tangerine-deep decoration-dotted decoration-2 underline-offset-[5px]" : ""} ${tapped === k ? "bg-sun" : "hover:bg-sun-soft"}`}
      >
        {x.t}
      </span>
    ) : (
      <span key={k}>{x.t}</span>
    ),
  );
}
