import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlanMap, type StageGoal } from "@/components/plan-map";
import { PLAN_COURSES } from "@/content/my-plan";
import { getCourse } from "@/lib/content";
import { BASE_COURSE, IPA_COURSE, loadPlanInput } from "@/lib/plan-data";

export const metadata: Metadata = { title: "Bản đồ lộ trình tới C1 | Crouse English", robots: { index: false, follow: false } };

export default async function PlanMapPage() {
  const input = await loadPlanInput();
  if (!input) notFound();
  // what each course says the learner can do after it, keyed by course slug
  const courses = await Promise.all([BASE_COURSE, IPA_COURSE, ...PLAN_COURSES].map((s) => getCourse(s)));
  const goals: Record<string, StageGoal> = {};
  for (const c of courses) if (c) goals[c.slug] = { summary: c.summary, outcomes: c.outcomes };
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-16">
      <PlanMap input={input} goals={goals} />
    </div>
  );
}
