"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Course } from "@/content/types";
import { isReturning, TodayCard } from "@/components/learner/dashboard";
import { practiceTarget } from "@/lib/learn-path";
import { useProgress } from "@/lib/progress";
import { dueWordCount, todayKey } from "@/lib/progress-core";

/**
 * "Bước tiếp theo": a learner who has started gets today's lesson (its quick practice first) and the words due
 * for review; a newcomer gets children (the way in, by level). Until the progress is read, a learner (marked
 * before the first paint, see LEARNER_FLAG) sees the card's outline instead of the newcomer's choice.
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
  if (!isReturning(state)) return <>{children}</>;
  const target = practiceTarget(courses, state);
  const due = dueWordCount(courses, state, todayKey());
  return (
    <div className="space-y-3">
      {target && <TodayCard target={target} state={state} />}
      {due > 0 && (
        <p className="rounded-2xl border-2 border-ink bg-card px-4 py-3">
          Hôm nay có <strong>{due} từ</strong> đến lượt ôn.{" "}
          <Link href="/on-tap-tu-vung" className="font-semibold underline underline-offset-4">
            Ôn ngay (vài phút)
          </Link>
        </p>
      )}
    </div>
  );
}
