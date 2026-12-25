import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { MockScore } from "@/components/mock-score";
import { MOCK_BUTTON, MOCK_PAGE, MOCK_PASS, MOCK_SKILLS, MOCK_WORDS } from "@/content/mock-exam";
import { getCourses } from "@/lib/content";
import { flattenLessons, suggestCourseSlug } from "@/lib/course-utils";

export const metadata: Metadata = {
  title: "Thi thử A1 ở nhà | Crouse English",
  description: "Làm đề thi mẫu A1 miễn phí của telc ở nhà: tải ở đâu, làm trang nào, mỗi phần bao lâu và tự chấm điểm.",
};

const H2 = "font-display text-3xl font-extrabold";

export default async function MockExamPage() {
  const a1 = (await getCourses()).find((c) => c.slug === suggestCourseSlug("A1"));
  if (!a1) notFound();
  const titles = Object.fromEntries(flattenLessons(a1).map(({ lesson }) => [lesson.slug, lesson.title]));
  return (
    <div className="mx-auto max-w-4xl space-y-14 px-4 py-16 sm:px-6">
      <header>
        <h1 className="font-display text-5xl font-extrabold leading-tight">Thi thử A1 ở nhà</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-soft">
          telc là một tổ chức thi ngôn ngữ của Đức, cho tải miễn phí một đề mẫu A1. Đề có đủ nghe, đọc, viết và nói, nên cho bạn biết rõ hơn
          bài kiểm tra cuối khóa. Cả đề mất khoảng một tiếng rưỡi.
        </p>
      </header>

      <section aria-labelledby="get">
        <h2 id="get" className={H2}>Tải đề về</h2>
        <ol className="mt-5 list-decimal space-y-2 pl-6 text-lg">
          <li>
            Mở trang của telc, bấm nút <strong lang="en">{MOCK_BUTTON}</strong>.
          </li>
          <li>Bạn được một file ZIP khoảng 8 MB. Mở ra có đề thi (PDF) và file nghe (MP3). Làm trên máy tính là tiện nhất.</li>
          <li>Lấy giấy để ghi câu trả lời. Chưa mở trang 30 và 31: đáp án và lời file nghe in ở đó.</li>
        </ol>
        <a href={MOCK_PAGE} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">
          <ExternalLink className="size-5" aria-hidden />
          Mở trang của telc
        </a>
      </section>

      <section aria-labelledby="order">
        <h2 id="order" className={H2}>Làm theo thứ tự này</h2>
        <p className="mt-3 text-lg text-ink-soft">Số trang là số in ở góc trên của đề. Trong ứng dụng đọc PDF, cộng thêm 2.</p>
        <ol className="mt-6 space-y-4">
          {MOCK_SKILLS.map((s, i) => (
            <li key={s.id} className="clay flex gap-4 p-5 sm:p-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-sun font-display text-lg font-extrabold">{i + 1}</span>
              <div className="min-w-0">
                <h3 className="font-display text-xl font-bold">{s.name}</h3>
                <p className="font-semibold text-ink-soft">
                  <span lang="en">{s.en}</span>, {s.pages}, {s.minutes}
                </p>
                <p className="mt-1 text-lg">{s.todo}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="words">
        <h2 id="words" className={H2}>Từ trong lời dặn của đề</h2>
        <p className="mt-3 text-lg text-ink-soft">Khóa A1 chưa dạy {MOCK_WORDS.length} từ này. Xem qua trước khi làm.</p>
        <dl className="mt-5 grid gap-x-8 rounded-2xl border-[2.5px] border-ink bg-card px-5 py-3 sm:grid-cols-2">
          {MOCK_WORDS.map(([en, vi]) => (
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
          Mở đáp án ở trang 30, đếm số câu đúng rồi chọn vào đây. Từ {MOCK_PASS}/100 điểm là đạt. Mẫu đơn cũng có đáp án ở trang 30: ngày và số
          phải đúng hẳn. Email và phần nói không có đáp án sẵn: sai chính tả nhỏ vẫn tính, miễn là người đọc, người nghe hiểu. Điểm bạn chọn
          không được lưu lại.
        </p>
        <MockScore course={a1.slug} titles={titles} />
      </section>

      <p className="text-ink-soft">
        Đề thuộc bản quyền của telc gGmbH. Crouse English không liên kết với telc, và làm đề mẫu ở nhà không có chứng chỉ.
      </p>
    </div>
  );
}
