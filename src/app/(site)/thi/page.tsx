import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ExamLinks } from "@/components/course/exam-links";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import { ExamResult, PlacementResult } from "@/components/exam-result";
import { MockExam } from "@/components/lesson/level-gaps";
import { EXAM_SETS } from "@/content/exam-sets/shelf";
import { FINAL_PASS } from "@/content/review";
import { getCourses } from "@/lib/content";
import { courseExams } from "@/lib/exams";
import { SETS_HREF } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Thi và kiểm tra tiếng Anh miễn phí | Crouse English",
  description: "Kiểm tra trình độ, bài kiểm tra cuối khóa từ A1 đến C1, ôn tập từng chương và đề thi thử của mỗi cấp. Miễn phí, làm lại bao nhiêu lần cũng được.",
};

export default async function ExamsPage() {
  const courses = await getCourses();
  return (
    <div className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6 sm:pt-14">
      <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Thi và kiểm tra</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft sm:mt-3">Làm lúc nào cũng được, kể cả khi chưa học hết khóa.</p>

      <section aria-labelledby="placement" className="clay mt-6 flex flex-col gap-4 bg-sun p-5 sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-7">
        <div className="min-w-0">
          <h2 id="placement" className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">Chưa biết mình ở cấp nào?</h2>
          <p className="mt-2 max-w-xl font-medium">Câu hỏi đi dần từ A1 lên C1, tự dừng khi đã chắc trình độ của bạn. Mất <span className="whitespace-nowrap">5–20 phút</span>.</p>
          <PlacementResult />
        </div>
        <Link href="/kiem-tra-trinh-do" className="btn btn-primary shrink-0 text-lg">Kiểm tra trình độ</Link>
      </section>

      <section aria-labelledby="finals" className="mt-10 sm:mt-14">
        <h2 id="finals" className="font-display text-3xl font-extrabold leading-tight">Kiểm tra cuối khóa</h2>
        <p className="mt-2 max-w-2xl text-lg text-ink-soft">Đạt từ {FINAL_PASS}% là qua cấp đó. Chưa đạt thì ôn lại từng chương rồi làm đề khác.</p>
        <ul className="mt-5 grid gap-4 sm:gap-5 md:grid-cols-2">
          {courseExams(courses).map((e) => {
            const course = courses.find((c) => c.slug === e.course)!;
            return (
              <li key={e.course} className={`clay ${e.level ? LEVEL_TONE[e.level].soft : ""}`}>
                <Link href={e.href} className="group flex items-center gap-3 rounded-t-[1.3rem] p-4 sm:p-5">
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-display text-3xl font-extrabold leading-none underline-offset-4 group-hover:underline">
                        <span className="sr-only">Kiểm tra cuối khóa </span>
                        {e.name}
                      </span>
                      <ExamResult course={e.course} slug={e.slug} />
                    </span>
                    <span className="mt-1.5 block text-balance text-ink-soft">{e.size}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-0.5 font-display text-lg font-bold">
                    Làm bài
                    <ChevronRight className="size-5 transition-transform group-hover:translate-x-1" strokeWidth={2.6} aria-hidden />
                  </span>
                </Link>
                <div className="flex flex-col gap-3 border-t-2 border-ink/10 px-4 py-3 sm:px-5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <p id={`${e.course}-reviews`} className="font-semibold">Ôn chương</p>
                    <ul aria-labelledby={`${e.course}-reviews`} className="flex gap-2">
                      {e.reviews.map((r) => (
                        <li key={r.href}>
                          <Link
                            href={r.href}
                            title={r.title}
                            aria-label={`Ôn tập chương ${r.number} ${e.name}: ${r.title}`}
                            className="grid size-11 place-items-center rounded-full border-2 border-ink bg-card font-display text-lg font-extrabold hover:bg-sun"
                          >
                            {r.number}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <MockExam course={course} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="tasks" className="clay mt-10 flex flex-col gap-4 p-5 sm:mt-14 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-7">
        <div className="min-w-0">
          <h2 id="tasks" className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">Luyện từng dạng bài thi</h2>
          <p className="mt-2 max-w-xl">Đặt câu vào bài, ghép người nói, viết lại câu, so sánh hai tranh, thảo luận rồi chốt: {EXAM_SETS.length} bộ từ A2 đến C1, có chỉ cách làm.</p>
        </div>
        <Link href={SETS_HREF} className="btn btn-ghost shrink-0 text-lg">Chọn dạng bài</Link>
      </section>

      <section aria-labelledby="exams" className="mt-10 sm:mt-14">
        <h2 id="exams" className="font-display text-3xl font-extrabold leading-tight">Sắp thi TOEIC, IELTS?</h2>
        <p className="mt-2 max-w-2xl text-lg text-ink-soft">Xem đề có gì, làm thử từng phần và biết nên học từ đâu.</p>
        <ExamLinks exams />
      </section>
    </div>
  );
}
