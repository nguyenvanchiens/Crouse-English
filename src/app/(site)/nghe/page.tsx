import type { Metadata } from "next";
import { RealList } from "@/components/listening/real-list";
import { getCourses } from "@/lib/content";
import { realIndex } from "@/lib/real-index";

export const metadata: Metadata = {
  title: "Luyện nghe tiếng Anh với người Mỹ thật, A1–C1 | Crouse English",
  description: "Hơn 100 đoạn ngắn do người Mỹ nói thật, xếp theo cấp A1 đến C1. Nghe trước, trả lời câu hỏi, rồi xem lời và nghĩa tiếng Việt. Miễn phí.",
};

export default async function ListeningPage() {
  const entries = realIndex(await getCourses());
  return (
    <div className="mx-auto max-w-4xl px-4 pb-14 pt-6 sm:px-6 sm:pt-14">
      <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Nghe người thật</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft sm:mt-3">
        {entries.length} đoạn ngắn, người Mỹ nói thật chứ không phải giọng máy. Nghe trước, trả lời vài câu, rồi lời mới hiện ra kèm nghĩa.
      </p>
      <RealList entries={entries} />
    </div>
  );
}
