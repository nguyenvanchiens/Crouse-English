import { ChevronDown } from "lucide-react";
import type { Course } from "@/content/types";
import { levelBand } from "@/lib/learn-path";
import type { ProgressState } from "@/lib/progress-core";
import { percentOf, roadOf, USUAL } from "@/lib/road";

/** The road to C1 in one line at the very top of a phone's page, where its card is below the first screen; a tap leads down to that. */
export function RoadLine({ courses, state }: { courses: Course[]; state: ProgressState }) {
  const road = roadOf(courses, state, USUAL);
  if (!road) return null;
  const percent = percentOf(road.share);
  const band = levelBand(courses, state);
  return (
    <a href="#road-title" aria-label={`Bạn đang ở ${road.at.level}, đã học ${percent}%. Xem đường tới C1`} className="mt-1.5 flex min-h-11 items-center gap-2.5 rounded-full border-2 border-ink bg-card px-3.5 font-display font-extrabold tabular-nums lg:hidden short:hidden">
      <span className="shrink-0">{road.at.level}: {percent}%</span>
      <span aria-hidden className="flex flex-1 gap-1">
        {band.map((b, i) => (
          <span key={b.course.slug} className="h-3 flex-1 overflow-hidden rounded-full border-[1.5px] border-ink bg-sky">
            <span className={`block h-full bg-leaf ${i + 1 === road.place && percent > 0 ? "min-w-1.5" : ""}`} style={{ width: `${i + 1 === road.place ? percent : b.state === "passed" || b.state === "placed" ? 100 : 0}%` }} />
          </span>
        ))}
      </span>
      <span className="shrink-0">C1</span>
      <ChevronDown className="size-5 shrink-0" aria-hidden />
    </a>
  );
}
