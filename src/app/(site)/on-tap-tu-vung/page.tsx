import type { Metadata } from "next";
import { CustomWords } from "@/components/custom-words";
import { VocabReview } from "@/components/vocab-review";
import { getCourses, openOutlines } from "@/lib/content";
import { reviewFiles } from "@/lib/review-source";

export const metadata: Metadata = {
  title: "Ôn từ vựng mỗi ngày | Crouse English",
  description: "Ôn lại từ vựng của những bài đã học theo lịch lặp lại ngắt quãng: từ nhớ rồi thì giãn dần, từ quên thì gặp lại sớm.",
};

export default async function VocabReviewPage() {
  const courses = await getCourses();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Ôn từ vựng</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        Từ bạn đã gặp trong bài học và lượt luyện nhanh sẽ quay lại đúng lúc sắp quên. Nhớ thì lâu dần mới gặp lại: hôm sau, 3 ngày,
        1 tuần, 2 tuần, hơn 1 tháng… cho tới 1 năm. Quên thì gặp lại ngay hôm sau.
      </p>
      <VocabReview files={reviewFiles(courses).index} courses={openOutlines(courses)} />
      <CustomWords />
    </div>
  );
}
