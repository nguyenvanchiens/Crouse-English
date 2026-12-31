import type { Metadata } from "next";
import Link from "next/link";
import { ShelfList } from "@/components/shelf-list";
import { EXAM_SETS } from "@/content/exam-sets/shelf";

export const metadata: Metadata = {
  title: "Luyện các dạng bài thi tiếng Anh A2–C1 | Crouse English",
  description: `${EXAM_SETS.length} bộ luyện theo dạng bài của đề thi A2, B1, B2, C1: đặt câu vào bài, ghép người nói, viết lại câu, so sánh hai tranh, thảo luận. Có cách làm bằng tiếng Việt, chấm ngay. Miễn phí.`,
};

export default function ExamSetsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-14 pt-6 sm:px-6 sm:pt-14">
      <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Luyện dạng bài thi</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft sm:mt-3">
        {EXAM_SETS.length} bộ, mỗi bộ một dạng bài hay gặp trong đề thi mà bài học chưa có. Xem cách làm trước, rồi làm thử và chấm ngay. Muốn thi thử cả đề thì qua trang{" "}
        <Link href="/thi" className="font-semibold text-ink underline underline-offset-4">Thi và kiểm tra</Link>.
      </p>
      <ShelfList of="sets" />
    </div>
  );
}
