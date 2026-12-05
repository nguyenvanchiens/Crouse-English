import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudyGuide } from "@/components/study-guide";
import { loadPlanInput } from "@/lib/plan-data";

export const metadata: Metadata = { title: "Học gì, học thế nào | Crouse English", robots: { index: false, follow: false } };

export default async function StudyGuidePage() {
  const input = await loadPlanInput();
  if (!input) notFound();
  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <StudyGuide input={input} />
    </div>
  );
}
