import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { MockScore } from "@/components/mock-score";
import { EXAM_SETS } from "@/content/exam-sets/shelf";
import { MOCK_EXAMS } from "@/content/mock-exams";
import { MOCK_BUTTON } from "@/content/mock-exams/types";
import type { Level } from "@/content/types";
import { getCourses } from "@/lib/content";
import { flattenLessons, suggestCourseSlug } from "@/lib/course-utils";
import { byYourself, passText, points } from "@/lib/mock-exam";
import { SETS_HREF } from "@/lib/stories";

export const mockMetadata = (level: Level): Metadata => ({
  title: `Thi thử ${level} ở nhà | Crouse English`,
  description: `Làm đề thi mẫu ${level} miễn phí của telc ở nhà: tải ở đâu, làm trang nào, mỗi phần bao lâu và tự chấm điểm.`,
});

const H2 = "font-display text-3xl font-extrabold";

/** What to do, a line for each part, question or page of the booklet it names. */
const linesOf = (todo: string): string[] => todo.split(/(?<=[.:] )(?=(?:Part|Câu|Trang) \d)/).map((s) => s.trim());

/** How to sit telc's free mock exam of a level at home, and what the marks say. */
export async function MockExamPage({ level }: { level: Level }) {
  const course = (await getCourses()).find((c) => c.slug === suggestCourseSlug(level));
  const exam = MOCK_EXAMS[level];
  if (!course) notFound();
  const titles = Object.fromEntries(flattenLessons(course).map(({ lesson }) => [lesson.slug, lesson.title]));
  return (
    <div className="mx-auto max-w-4xl space-y-14 px-4 py-10 sm:px-6 sm:py-16">
      <header>
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Thi thử {level} ở nhà</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-soft">
          telc là một tổ chức thi ngôn ngữ của Đức, cho tải miễn phí một đề mẫu {level}. Đề có đủ nghe, đọc, viết và nói, nên cho bạn biết rõ
          hơn bài kiểm tra cuối khóa. Cả đề mất {exam.lasts}.
        </p>
        {EXAM_SETS.some((s) => s.level === level) && (
          <p className="mt-3 max-w-2xl text-lg">
            Chưa quen dạng bài nào thì{" "}
            <Link href={SETS_HREF} className="font-semibold underline underline-offset-4">luyện từng dạng bài thi</Link> trước, có chỉ cách làm.
          </p>
        )}
      </header>

      <section aria-labelledby="get">
        <h2 id="get" className={H2}>Tải đề về</h2>
        <ol className="mt-5 list-decimal space-y-2 pl-6 text-lg">
          <li>
            Mở trang của telc, bấm nút <strong lang="en">{MOCK_BUTTON}</strong>.
          </li>
          <li>Bạn được một file ZIP khoảng {exam.file.mb} MB. Mở ra có đề thi (PDF) và file nghe (MP3). Làm trên máy tính là tiện nhất.</li>
          <li>Lấy giấy để ghi câu trả lời, và không dùng từ điển. Chưa mở {exam.file.closed}.</li>
        </ol>
        <a href={exam.page} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">
          <ExternalLink className="size-5" aria-hidden />
          Mở trang của telc
        </a>
      </section>

      <section aria-labelledby="order">
        <h2 id="order" className={H2}>Làm theo thứ tự này</h2>
        <p className="mt-3 text-lg text-ink-soft">
          Số trang là số in ở góc trên của đề. Trong ứng dụng đọc PDF, cộng thêm 2. Không có thời gian làm liền cả đề thì mỗi hôm làm một phần
          cũng được, miễn là từng phần làm một mạch, đúng giờ.
        </p>
        <ol className="mt-6 space-y-4">
          {exam.skills.map((s, i) => (
            <li key={s.id} className="clay flex gap-4 p-5 sm:p-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-sun font-display text-lg font-extrabold">{i + 1}</span>
              <div className="min-w-0">
                <h3 className="font-display text-xl font-bold">{s.name}</h3>
                <p className="font-semibold text-ink-soft">
                  <span lang="en">{s.en}</span>, {s.pages}, {s.minutes}
                </p>
                <div className="mt-1 space-y-1 text-lg">
                  {linesOf(s.todo).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="words">
        <h2 id="words" className={H2}>Từ trong lời dặn của đề</h2>
        <p className="mt-3 text-lg text-ink-soft">{level === "A1" ? "Khóa A1" : `Các khóa từ A1 đến ${level}`} chưa dạy {exam.words.length} từ này. Xem qua trước khi làm.</p>
        <dl className="mt-5 grid gap-x-8 rounded-2xl border-[2.5px] border-ink bg-card px-5 py-3 sm:grid-cols-2">
          {exam.words.map(([en, vi]) => (
            <div key={en} className="flex flex-wrap items-baseline gap-x-3 py-1.5">
              <dt lang="en" className="font-display text-lg font-bold">{en}</dt>
              <dd className="text-ink-soft">{vi}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="score">
        <h2 id="score" className={H2}>Tự chấm điểm</h2>
        <p className="mt-3 text-lg text-ink-soft">
          {exam.marking} {passText(exam)} Điểm bạn chọn không được lưu lại.
        </p>
        <p className="mt-3 text-lg text-ink-soft">
          Trong đó {points(byYourself(exam))} điểm là bạn tự đánh giá, nên kết quả chỉ gần đúng: vừa đủ điểm thì nên ôn thêm rồi mới đi thi thật.
        </p>
        <MockScore exam={exam} course={course.slug} titles={titles} />
      </section>

      <p className="text-ink-soft">
        Đề thuộc bản quyền của telc gGmbH. Crouse English không liên kết với telc, và làm đề mẫu ở nhà không có chứng chỉ.
      </p>
    </div>
  );
}
