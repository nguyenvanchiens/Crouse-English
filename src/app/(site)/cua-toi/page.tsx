import type { Metadata } from "next";
import { MyCourses } from "@/components/my-courses";
import { getCourseSummaries } from "@/lib/content";

export const metadata: Metadata = {
  title: "Khóa học của tôi | Crouse English",
  description: "Các khóa bạn đang học, bài học tiếp theo và chứng chỉ đã nhận.",
  robots: { index: false },
};

export default async function MyCoursesPage() {
  const courses = await getCourseSummaries();
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Khóa học của tôi</h1>
      <MyCourses courses={courses} />
    </div>
  );
}
