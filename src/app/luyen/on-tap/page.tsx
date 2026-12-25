import type { Metadata } from "next";
import { Suspense } from "react";
import { PracticeSession, Preparing } from "@/components/practice/practice-session";
import { getCourses, openOutlines } from "@/lib/content";
import { SHORT } from "@/lib/part-text";
import { reviewFiles } from "@/lib/review-source";

export const metadata: Metadata = {
  title: `Ôn bài cũ ${SHORT} | Crouse English`,
  description: "Từ sắp quên và câu từng làm sai, từ mọi bài bạn đã học.",
  robots: { index: false },
};

/** A review of everything learned: a session with no lesson of its own, built in the browser from the learner's progress. */
export default async function ReviewPage() {
  const courses = await getCourses();
  return (
    <Suspense fallback={<Preparing />}>
      <PracticeSession pack={null} files={reviewFiles(courses).index} courses={openOutlines(courses)} />
    </Suspense>
  );
}
