import type { Metadata } from "next";
import { VocabLevels } from "@/components/vocab-levels";
import { getCourses, outlineCourse } from "@/lib/content";

export const metadata: Metadata = {
  title: "Kho từ vựng theo cấp độ | Crouse English",
  description: "Từ vựng thêm cho từng cấp A1 đến C1, chia theo chủ đề, có phiên âm, nghĩa, ví dụ và lịch ôn lặp lại ngắt quãng.",
};

export default async function WordBanksPage() {
  const levels = (await getCourses()).flatMap((c) =>
    c.wordBank?.length ? [{ course: outlineCourse(c), words: c.wordBank.reduce((n, t) => n + t.words.length, 0), topics: c.wordBank.length }] : [],
  );
  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6 sm:pt-16">
      <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Kho từ vựng</h1>
      <p className="mt-3 max-w-2xl text-pretty text-ink-soft sm:mt-4 sm:text-lg">
        Bài học chỉ dạy vài trăm từ; để đọc và nghe thoải mái ở mỗi cấp, bạn cần nhiều hơn thế. Kho từ vựng chia theo chủ đề,
        bạn chọn chủ đề cần học và ôn mỗi ngày theo lịch lặp lại ngắt quãng.
      </p>
      <VocabLevels levels={levels} />
    </div>
  );
}
