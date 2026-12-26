"use client";

import type { ReactNode } from "react";
import type { Course } from "@/content/types";
import { useProgress } from "@/lib/progress";
import type { ReviewIndex } from "@/lib/review-source";
import { Dashboard, isReturning } from "./dashboard";

/** The dashboard's outline, shown to a learner (marked before the first paint) while their progress is read. */
function DashboardSkeleton() {
  return (
    <div aria-hidden className="mx-auto hidden max-w-6xl px-4 pb-16 pt-6 learner:block sm:px-6 lg:pt-10">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <div className="h-10 w-56 animate-pulse rounded-2xl bg-sky-deep" />
          <div className="h-14 animate-pulse rounded-2xl bg-card" />
          <div className="clay h-72 animate-pulse bg-sun-soft" />
          <div className="clay h-64 animate-pulse bg-card lg:hidden" />
        </div>
        <div className="hidden space-y-6 lg:block">
          <div className="h-11 w-40 animate-pulse rounded-full bg-card" />
          <div className="clay h-64 animate-pulse bg-card" />
        </div>
      </div>
    </div>
  );
}

/**
 * The top of the home page: the pitch (children, rendered on the server for search engines and first visits),
 * or, for a learner who has started, their dashboard. Progress lives in the browser, so the switch happens
 * once it is read; until then a learner sees the dashboard's outline, not the pitch (see LEARNER_FLAG).
 */
export function HomeGate({ courses, files, children }: { courses: Course[]; files: ReviewIndex; children: ReactNode }) {
  const { state, ready } = useProgress();
  if (ready && isReturning(state)) return <Dashboard courses={courses} files={files} state={state} />;
  // one <div> before and after the progress is read: the pitch a phone was sent stays, instead of being built again
  return (
    <>
      <div className={ready ? undefined : "learner:hidden"}>{children}</div>
      {ready ? null : <DashboardSkeleton />}
    </>
  );
}

/** The rest of the pitch (levels, courses, questions): a learner who has started has their dashboard instead. */
export function PitchOnly({ children }: { children: ReactNode }) {
  const { state, ready } = useProgress();
  if (ready && isReturning(state)) return null;
  return <div className={ready ? undefined : "learner:hidden"}>{children}</div>;
}
