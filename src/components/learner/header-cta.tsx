"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Flame, type LucideIcon } from "lucide-react";
import { headerDays } from "@/lib/home-text";
import { useProgress } from "@/lib/progress";
import { useToday } from "@/lib/use-today";
import { isReturning } from "./dashboard";

/** These begin with their own way in: a second "Bắt đầu" beside it would lead a newcomer away from it. */
const OWN_WAY_IN = new Set(["/", "/bat-dau", "/kiem-tra-trinh-do"]);

const LOOK: Record<ReturnType<typeof headerDays>["look"], { icon: LucideIcon; tone: string; ink: string }> = {
  kept: { icon: Flame, tone: "bg-tangerine-soft", ink: "fill-tangerine text-tangerine-deep" },
  chain: { icon: Flame, tone: "bg-card", ink: "text-ink-soft" },
  days: { icon: CalendarCheck, tone: "bg-card", ink: "text-grape" },
};

/**
 * The header's call to action: "Bắt đầu" for a newcomer; for a learner who has started, their days, which lead back to
 * the dashboard: a flame with the days in a row, lit once today counts, or a calendar with all the days studied while
 * there is no chain.
 */
export function HeaderCta() {
  const { state, ready } = useProgress();
  const ownWayIn = OWN_WAY_IN.has(usePathname());
  const today = useToday();
  if (ready && isReturning(state)) {
    const { look, count, label, title } = headerDays(state, today);
    const { icon: Icon, tone, ink } = LOOK[look];
    return (
      <Link
        href="/"
        aria-label={label}
        title={title}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink px-3 font-display text-lg font-extrabold tabular-nums ${tone} hover:bg-sun-soft`}
      >
        <Icon className={`size-5 ${ink}`} aria-hidden />
        {count}
      </Link>
    );
  }
  return (
    <>
      {ownWayIn ? (
        // nothing to see, as high as the button: the header keeps its height from page to page
        <span aria-hidden className={`btn invisible -ml-2 min-h-11 w-0 border-x-0 px-0 text-base sm:-ml-3 ${ready ? "" : "learner:hidden"}`}>
          &nbsp;
        </span>
      ) : (
        <Link href="/" className={`btn btn-primary min-h-11 whitespace-nowrap px-3 text-base sm:px-4 ${ready ? "" : "learner:hidden"}`}>
          <span className="sm:hidden">Bắt đầu</span>
          <span className="hidden sm:inline">Bắt đầu học</span>
        </Link>
      )}
      {/* a learner's streak, before the progress is read */}
      {!ready && <span aria-hidden className="hidden min-h-11 w-16 animate-pulse rounded-full border-2 border-ink/20 bg-card learner:inline-block" />}
    </>
  );
}
