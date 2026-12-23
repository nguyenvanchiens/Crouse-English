import type { Metadata } from "next";
import { PracticeStart } from "@/components/practice/practice-start";
import { getCourses, outlineCourse } from "@/lib/content";

export const metadata: Metadata = {
  title: "Luyện nhanh 3 phút | Crouse English",
  description: "Ba phút mỗi ngày: từ mới, nghe, ghép câu và nói, theo đúng bài bạn đang học.",
  robots: { index: false },
};

/** "Luyện nhanh": straight into today's lesson's practice, worked out from the learner's progress. */
export default async function PracticeIndex() {
  const courses = (await getCourses()).map(outlineCourse);
  return <PracticeStart courses={courses} />;
}
