"use client";

import { Check } from "lucide-react";
import { examResult, type CourseExam } from "@/lib/exams";
import { useProgress } from "@/lib/progress";

/** The learner's best score in a course's test, beside its name; nothing for a test never taken. */
export function ExamResult(exam: Pick<CourseExam, "course" | "slug">) {
  const { state, ready } = useProgress();
  const result = ready ? examResult(state, exam) : null;
  if (!result) return null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border-2 border-ink px-2.5 py-0.5 text-sm font-bold ${result.passed ? "bg-leaf-soft" : "bg-card"}`}>
      {result.passed && <Check className="size-4" strokeWidth={3} aria-hidden />}
      {result.text}
    </span>
  );
}

/** Where the level test last told the learner to begin. */
export function PlacementResult() {
  const { state, ready } = useProgress();
  if (!ready || !state.placement) return null;
  return (
    <p className="mt-2 font-semibold">
      Lần trước: nên bắt đầu từ cấp {state.placement.startLevel}.
    </p>
  );
}
