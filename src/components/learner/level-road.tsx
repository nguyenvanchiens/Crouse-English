import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import { Mascot } from "@/components/ui/mascot";
import type { LevelRow } from "@/lib/pitch";

/** The calf as it is at that level, on a round patch, and beside or under it the level's name, what one can do with it and its size. */
function Stop({ row, tone, note }: { row: LevelRow; tone: string; note?: string }) {
  return (
    <>
      <div aria-hidden className={`relative mt-3 size-[4.5rem] shrink-0 rounded-full border-[2.5px] border-ink shadow-[0_4px_0_0_var(--color-ink)] lg:size-24 ${tone}`}>
        <Mascot pose={row.pose} className="absolute bottom-0 left-1/2 h-20 -translate-x-1/2 transition-transform duration-200 group-hover:-translate-y-1 lg:h-[6.75rem]" />
      </div>
      <div className="min-w-0 flex-1 pt-3 lg:flex lg:flex-col">
        {note && <p className="text-[0.9375rem] font-semibold text-leaf-ink">{note}</p>}
        <h3 className="text-balance font-display text-xl font-extrabold leading-tight group-hover:text-tangerine-ink">{row.title}</h3>
        <p className="mt-1 text-pretty leading-snug text-ink-soft">{row.can}</p>
        <p className="mt-2 flex items-center gap-2 text-[0.9375rem] font-semibold lg:mt-auto lg:pt-2">
          {row.size}
          <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
        </p>
      </div>
    </>
  );
}

/** The calf's way from A1 to C1, a dashed road from level to level, and the pronunciation course beside it. Each leads to its page. */
export function LevelRoad({ rows, className = "" }: { rows: LevelRow[]; className?: string }) {
  const road = rows.flatMap((r) => (r.level ? [{ ...r, tone: LEVEL_TONE[r.level].strong }] : []));
  const beside = rows.filter((r) => r.level === null);
  return (
    <div className={className}>
      <ol className="lg:grid lg:grid-cols-5 lg:gap-5">
        {road.map((r, i) => (
          <li key={r.href} className="relative">
            {i < road.length - 1 && (
              <span aria-hidden className="absolute bottom-[-0.75rem] left-[2.125rem] top-[5.5rem] border-l-[3px] border-dashed border-ink/50 lg:-right-5 lg:bottom-auto lg:left-24 lg:top-[3.75rem] lg:border-l-0 lg:border-t-[3px]" />
            )}
            <Link href={r.href} className="group flex gap-4 rounded-2xl pb-5 lg:h-full lg:flex-col lg:gap-0 lg:pb-0">
              <Stop row={r} tone={r.tone} />
            </Link>
          </li>
        ))}
      </ol>
      {beside.map((r) => (
        <Link key={r.href} href={r.href} className="clay-soft group mt-6 flex gap-4 bg-leaf-soft p-4 lg:mt-12 lg:max-w-2xl">
          <Stop row={r} tone="bg-card" note="Học thêm" />
        </Link>
      ))}
    </div>
  );
}
