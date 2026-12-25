import type { Metadata } from "next";
import Link from "next/link";
import { InstallButton } from "@/components/install-app";
import { CARRY_PATH } from "@/lib/in-app";

export const metadata: Metadata = {
  title: "Cài app Crouse English lên điện thoại | Crouse English",
  description: "Cài Crouse English lên màn hình chính của điện thoại Android hoặc iPhone: mở toàn màn hình như ứng dụng, miễn phí, không cần tài khoản.",
};

const FAQ = [
  {
    q: "Có mất phí hay cần tài khoản không?",
    a: "Không. App là chính trang web này được cài lên màn hình chính, miễn phí, không cần đăng nhập hay tải từ cửa hàng ứng dụng.",
  },
  {
    q: "Tiến độ học có bị mất không?",
    a: "Tiến độ lưu ngay trên máy của bạn. Trên Android, app dùng chung tiến độ với trình duyệt đã cài app. Trên iPhone, app có bộ nhớ riêng, bạn mang tiến độ từ Safari sang theo hướng dẫn ở trên. Học trong Safari mà nghỉ hơn 7 ngày thì Safari có thể xóa tiến độ, học trong app thì không. Nếu bạn xóa dữ liệu của trình duyệt, tiến độ ở đó cũng mất. Để phòng xa, mở trang “Mang tiến độ sang máy khác” và lưu một bản thành tệp.",
  },
  {
    q: "App có tự cập nhật không?",
    a: "Có. Mỗi khi có bài hay tính năng mới, mở app lúc có mạng là có bản mới; nếu chưa thấy, đóng hẳn app rồi mở lại.",
  },
  {
    q: "Không có mạng có học được không?",
    a: "Những trang đã mở khi có mạng vẫn xem lại được. Trang chưa mở bao giờ thì cần có mạng.",
  },
  {
    q: "Gỡ app thế nào?",
    a: "Nhấn giữ biểu tượng Crouse trên màn hình chính rồi chọn Gỡ (Android) hoặc Xóa ứng dụng (iPhone). Trên iPhone, xóa app là xóa luôn tiến độ học trong app.",
  },
];

export default function InstallPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Cài app lên điện thoại</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        Cài Crouse English lên màn hình chính: có biểu tượng riêng, mở toàn màn hình như ứng dụng, xem lại được trang đã mở khi không có mạng. Miễn phí, không cần
        tài khoản.
      </p>

      {/* by style alone: the page is the same file in the app and in a browser, and right in both from the start */}
      <p className="mt-6 hidden text-lg font-semibold [@media(display-mode:standalone)]:block">Bạn đang mở Crouse English bằng app rồi. Học vui nhé!</p>
      <div className="mt-5 text-lg [@media(display-mode:standalone)]:hidden">
        <InstallButton>
          <p>Làm theo các bước bên dưới cho máy của bạn.</p>
        </InstallButton>
      </div>

      <section id="android" aria-labelledby="android-title" className="mt-8">
        <h2 id="android-title" className="font-display text-2xl font-extrabold">Trên Android</h2>
        <p className="mt-3 text-lg">App dùng chung tiến độ với trình duyệt đã cài app. Bạn đang học ở trình duyệt nào thì cài từ đó.</p>
        <ol className="mt-3 list-decimal space-y-2 pl-6 text-lg">
          <li>Mở trang này bằng Chrome, hoặc trình duyệt bạn đang dùng để học.</li>
          <li>Bấm nút “Cài app” ở trên. Nếu không thấy nút, bấm menu của trình duyệt (trong Chrome là ⋮ ở góc trên bên phải).</li>
          <li>Chọn “Cài đặt ứng dụng” (hoặc “Thêm vào màn hình chính”), rồi bấm Cài đặt.</li>
          <li>Mở Crouse từ màn hình chính.</li>
        </ol>
      </section>

      <section id="iphone" aria-labelledby="iphone-title" className="mt-10">
        <h2 id="iphone-title" className="font-display text-2xl font-extrabold">Trên iPhone, iPad</h2>
        <p className="mt-3 text-lg">Trên iPhone, app có bộ nhớ riêng, tiến độ trong Safari không tự chuyển sang. Nếu bạn đã học trong Safari thì làm thêm phần bên dưới.</p>
        <ol className="mt-3 list-decimal space-y-2 pl-6 text-lg">
          <li>Mở trang này bằng Safari.</li>
          <li>Bấm nút Chia sẻ (hình vuông có mũi tên lên) ở thanh dưới. Nếu không thấy, bấm nút ba chấm rồi chọn Chia sẻ.</li>
          <li>Kéo xuống, chọn “Thêm vào Màn hình chính”.</li>
          <li>Nếu có dòng “Mở dưới dạng ứng dụng web” thì bật lên, rồi bấm Thêm.</li>
          <li>Mở Crouse từ màn hình chính.</li>
        </ol>
        <h3 className="mt-6 font-display text-xl font-extrabold">Mang tiến độ từ Safari sang app</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-6 text-lg">
          <li>
            Trong Safari, mở trang{" "}
            <Link href={CARRY_PATH} className="font-semibold underline underline-offset-4">Mang tiến độ sang máy khác</Link>, bấm “Lưu thành tệp”.
          </li>
          <li>Mở app Crouse, vào “Của tôi”, kéo xuống cuối, bấm “Mang tiến độ sang đây”.</li>
          <li>Bấm “Mở tệp”, chọn tệp có tên bắt đầu bằng “crouse” trong mục Tải về, rồi bấm “Dùng tiến độ này”.</li>
        </ol>
      </section>

      <section aria-labelledby="faq-title" className="mt-10">
        <h2 id="faq-title" className="font-display text-2xl font-extrabold">Câu hỏi thường gặp</h2>
        <div className="mt-4 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="clay px-5 py-1">
              <summary className="flex min-h-12 cursor-pointer items-center font-semibold">{f.q}</summary>
              <p className="pb-4 text-ink-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
