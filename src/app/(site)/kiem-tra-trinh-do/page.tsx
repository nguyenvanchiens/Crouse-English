import type { Metadata } from "next";
import { PlacementTest } from "@/components/placement-test";
import { getCourseSummaries, getPlacementTest } from "@/lib/content";

export const metadata: Metadata = {
  title: "Kiểm tra trình độ tiếng Anh miễn phí | Crouse English",
  description: "Câu hỏi từ A1 đến C1, 5–20 phút, tự dừng khi đã chắc trình độ. Biết ngay cấp và khóa học phù hợp.",
};

export default async function PlacementPage() {
  const [questions, courses] = await Promise.all([getPlacementTest(), getCourseSummaries()]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <PlacementTest bank={questions} courses={courses} />
    </div>
  );
}
