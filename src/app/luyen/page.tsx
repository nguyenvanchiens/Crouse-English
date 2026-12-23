import type { Metadata } from "next";
import { PracticeStart } from "@/components/practice/practice-start";
import { getCourseSummaries } from "@/lib/content";

export const metadata: Metadata = {
  title: "Luyện nhanh 3 phút | Crouse English",
  description: "Ba phút mỗi ngày: từ mới, nghe, ghép câu và nói, theo đúng bài bạn đang học.",
  robots: { index: false },
};

/**
 * "Luyện nhanh": straight into what comes first, a review or today's lesson, worked out from the learner's progress.
 * It takes the words' spelling as the home page does, so both count the same words due.
 */
export default async function PracticeIndex() {
  return <PracticeStart courses={await getCourseSummaries()} />;
}
