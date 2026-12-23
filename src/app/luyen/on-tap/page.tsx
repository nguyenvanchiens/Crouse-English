import type { Metadata } from "next";
import { PracticeSession } from "@/components/practice/practice-session";
import { getCourses, openOutlines } from "@/lib/content";
import { reviewFiles } from "@/lib/review-source";

export const metadata: Metadata = {
  title: "Ôn bài cũ 3 phút | Crouse English",
  description: "Từ sắp quên và câu từng làm sai, từ mọi bài bạn đã học.",
  robots: { index: false },
};

/** A review of everything learned: a session with no lesson of its own, built in the browser from the learner's progress. */
export default async function ReviewPage() {
  const courses = await getCourses();
  return <PracticeSession pack={null} files={reviewFiles(courses).index} courses={openOutlines(courses)} />;
}
