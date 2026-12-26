import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { REVIEW_HREF } from "@/lib/learn-path";
import { REVIEW_ACTION } from "@/lib/step-text";

export const metadata: Metadata = { title: "Không có mạng | Crouse English", robots: { index: false, follow: false } };

/**
 * Shown by the service worker when a page is opened offline and was never saved on this device. The review is always
 * kept (see public/sw.js), so that is the way on.
 */
export default function OfflinePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-1 items-center px-4 py-20 sm:px-6">
      <EmptyState
        heading="h1"
        title="Không có kết nối mạng"
        body="Trang này chưa được lưu trên máy. Đã luyện nhanh trên máy này thì vẫn ôn từ cũ được, những trang từng mở khi có mạng cũng vậy. Tiến độ học vẫn lưu trên máy và không mất."
      >
        <Link href={REVIEW_HREF} className="btn btn-primary">{REVIEW_ACTION}</Link>
        <Link href="/" className="btn btn-ghost">Về trang chủ</Link>
      </EmptyState>
    </div>
  );
}
