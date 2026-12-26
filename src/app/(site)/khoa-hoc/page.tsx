import type { Metadata } from "next";
import Link from "next/link";
import { CourseCard } from "@/components/course/course-card";
import { ExamLinks } from "@/components/course/exam-links";
import { getCourseSummaries } from "@/lib/content";

export const metadata: Metadata = {
  title: "Khóa học tiếng Anh miễn phí từ A1 đến C1 | Crouse English",
  description: "6 khóa tiếng Anh miễn phí, giảng bằng tiếng Việt: phát âm với bảng IPA và lộ trình A1, A2, B1, B2, C1. Bài tập chấm ngay, có bài kiểm tra cuối khóa và chứng chỉ hoàn thành.",
};

export default async function CoursesPage() {
  const courses = await getCourseSummaries();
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
      <section aria-labelledby="exams" className="mt-14 sm:mt-16">
        <h2 id="exams" className="text-balance font-display text-2xl font-extrabold">Bạn học để thi, hay tìm cho con?</h2>
        <ExamLinks />
      </section>
    </div>
  );
}
