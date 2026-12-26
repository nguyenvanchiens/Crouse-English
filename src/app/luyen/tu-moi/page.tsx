import type { Metadata } from "next";
import { Suspense } from "react";
import { BunchSession } from "@/components/practice/bunch-session";
import { Preparing } from "@/components/practice/practice-session";
import { getCourses, openOutlines } from "@/lib/content";
import { reviewFiles } from "@/lib/review-source";

export const metadata: Metadata = {
  title: "8 từ mới | Crouse English",
  description: "Học 8 từ mới mỗi lượt, theo chủ đề và theo cấp bạn đang học.",
  robots: { index: false },
};

/** New words from the word bank, eight at a time: which ones is worked out in the browser from the learner's progress. */
export default async function NewWordsPage() {
  const courses = await getCourses();
  return (
    <Suspense fallback={<Preparing />}>
      <BunchSession files={reviewFiles(courses).index} courses={openOutlines(courses)} />
    </Suspense>
  );
}
