import type { Metadata } from "next";
import { CarryProgress } from "@/components/carry-progress";

export const metadata: Metadata = {
  title: "Mang tiến độ sang máy khác | Crouse English",
  description: "Đưa bài đã học, từ đã học và điểm sang điện thoại mới, sang máy tính, hoặc từ Zalo và Facebook sang trình duyệt.",
};

export default function CarryPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <CarryProgress />
    </div>
  );
}
