import type { Metadata } from "next";
import { ShelfList } from "@/components/shelf-list";
import { SHELF } from "@/content/stories/shelf";

export const metadata: Metadata = {
  title: "Truyện tiếng Anh song ngữ có tiếng đọc, A1–C1 | Crouse English",
  description: `${SHELF.length} truyện tiếng Anh từ dễ đến khó, có tiếng đọc, chạm vào từ là thấy nghĩa, dịch từng đoạn, có câu hỏi và phần kể lại. Miễn phí.`,
};

export default function StoriesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-14 pt-6 sm:px-6 sm:pt-14">
      <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Đọc và nghe truyện</h1>
      <p className="mt-2 max-w-2xl text-lg text-ink-soft sm:mt-3">
        {SHELF.length} truyện từ dễ đến khó. Vừa nghe vừa đọc, chạm vào từ lạ để xem nghĩa. Mỗi truyện còn dạy thêm một điểm và cho bạn kể lại bằng lời của mình.
      </p>
      <ShelfList of="stories" />
    </div>
  );
}
