"use client";

import type { ReactNode } from "react";
import type { Course } from "@/content/types";
import { isReturning } from "@/components/learner/dashboard";
import { TodayCard } from "@/components/learner/today-card";
import { nextStep } from "@/lib/learn-path";
import { useProgress } from "@/lib/progress";
import { todayKey } from "@/lib/progress-core";

/**
 * "Bước tiếp theo": a learner who has started gets what comes first today, a review or a lesson; a newcomer gets
 * children (the way in, by level). Until the progress is read, a learner (marked before the first paint, see
 * LEARNER_FLAG) sees the card's outline instead of the newcomer's choice.
 */
export function NextStep({ courses, children }: { courses: Course[]; children: ReactNode }) {
  const { state, ready } = useProgress();
  if (!ready) {
    return (
      <>
        <div className="learner:hidden">{children}</div>
        <div aria-hidden className="clay hidden h-72 animate-pulse bg-sun-soft learner:block" />
      </>
    );
  }
  const next = isReturning(state) ? nextStep(courses, state, todayKey()) : null;
  return next ? <TodayCard courses={courses} next={next} state={state} /> : <>{children}</>;
}
