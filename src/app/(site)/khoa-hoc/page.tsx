import type { Metadata } from "next";
import Link from "next/link";
import { CourseCard, CourseSoonRow } from "@/components/course/course-card";
import { getCourseSummaries } from "@/lib/content";

export const metadata: Metadata = {
  title: "Khóa học tiếng Anh miễn phí từ A1 đến C1 | Crouse English",
  description: "6 khóa tiếng Anh miễn phí, giảng bằng tiếng Việt: phát âm với bảng IPA và lộ trình A1, A2, B1, B2, C1. Bài tập chấm ngay, có bài kiểm tra cuối khóa và chứng chỉ hoàn thành.",
};

export default async function CoursesPage() {
  const courses = await getCourseSummaries();
  const soon = courses.filter((c) => c.status === "soon");
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-16">
      <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Khóa học tiếng Anh</h1>
      <p className="mt-3 max-w-2xl text-pretty text-lg text-ink-soft sm:mt-4">
        Đi lần lượt từ A1 đến C1, hoặc vào thẳng cấp của bạn. Chưa biết mình ở đâu? Làm{" "}
        <Link href="/kiem-tra-trinh-do" className="font-semibold text-ink underline underline-offset-4">bài kiểm tra trình độ</Link>, <span className="whitespace-nowrap">5–20 phút</span>.
      </p>
      <div className="mt-7 grid gap-6 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
        {courses.filter((c) => c.status === "open").map((c) => (
          <CourseCard key={c.slug} course={c} />
        ))}
      </div>
      {soon.length > 0 && (
        <section aria-labelledby="soon" className="mt-14 sm:mt-16">
          <h2 id="soon" className="font-display text-2xl font-extrabold">Đang soạn</h2>
          <p className="mt-2 max-w-2xl text-pretty text-ink-soft">Những khóa này chưa có bài học. Trong lúc chờ, lộ trình A1–C1 ở trên đã dạy đủ nghe, nói, đọc, viết.</p>
          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            {soon.map((c) => (
              <CourseSoonRow key={c.slug} course={c} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
