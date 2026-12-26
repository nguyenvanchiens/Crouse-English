import type { Metadata } from "next";
import Link from "next/link";
import { OutLinks, Section, TryParts } from "@/components/exam-parts";
import { FaqItem } from "@/components/ui/faq-item";
import { TOEIC_LEVELS, TOEIC_PARTS, TOEIC_SAID } from "@/content/tries/toeic";

export const metadata: Metadata = {
  title: "TOEIC: đề thi có gì, làm thử từng phần miễn phí | Crouse English",
  description: "Bảy phần của đề TOEIC Listening và Reading, làm thử 15 câu có giải thích tiếng Việt, bảng điểm TOEIC theo cấp A1–C1, và nên học từ đâu.",
};

const LINK = "font-semibold underline underline-offset-4";
const FAQS = [
  { q: "Cần học tới cấp nào để được 550 điểm?", a: "Theo bảng của ETS, khoảng 550 điểm trở lên là B1. Học vững hết khóa B1 rồi luyện dạng đề vài tuần là vừa. Đây là ước lượng, không phải lời hứa về điểm." },
  { q: "Chưa biết gì thì học TOEIC luôn được không?", a: "Không nên. Đề chỉ có một mức, phần lớn câu cần vốn từ A2–B1. Học A1 và A2 trước thì sau đó luyện đề nhanh hơn nhiều." },
  { q: "Điểm TOEIC dùng được bao lâu?", a: "ETS báo điểm trong 2 năm kể từ ngày thi." },
  { q: "Lệ phí và lịch thi thế nào?", a: "Xem ở trang của IIG Việt Nam, nơi tổ chức thi TOEIC. Lệ phí có thể đổi nên chúng tôi không ghi lại ở đây." },
];

export default function ToeicPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-14 px-4 py-8 sm:px-6 sm:py-16">
      <header>
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Thi TOEIC</h1>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-ink-soft">
          Đề Listening và Reading có 200 câu trắc nghiệm trong 2 giờ: nghe 100 câu khoảng 45 phút, đọc 100 câu trong 75 phút. Điểm từ 10 tới 990, không có đỗ hay trượt, và chọn sai không bị trừ điểm.
        </p>
      </header>

      <Section id="try" title="Làm thử bảy phần">
        <p className="mt-3 max-w-2xl text-lg text-ink-soft">Mỗi phần vài câu, chấm ngay và có giải thích. Câu hỏi do chúng tôi tự soạn theo dạng đề; giọng đọc là giọng máy. Trong đề thật, mỗi đoạn chỉ được nghe một lần.</p>
        <TryParts parts={TOEIC_PARTS} said={TOEIC_SAID} />
      </Section>

      <Section id="score" title="Điểm TOEIC và cấp độ">
        <p className="mt-3 max-w-2xl text-lg text-ink-soft">Điểm tối thiểu của mỗi cấp, theo ETS. Cột tổng là hai điểm cộng lại.</p>
        <div className="mt-5 overflow-hidden rounded-2xl border-[2.5px] border-ink bg-card">
          <table className="w-full text-left text-lg tabular-nums">
            <thead className="bg-sun-soft">
              <tr>{["Cấp", "Nghe", "Đọc", "Tổng"].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-bold sm:px-5">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-ink/15">
              {TOEIC_LEVELS.map((l) => (
                <tr key={l.level}>
                  <th scope="row" className="px-3 sm:px-5"><Link href={`/khoa-hoc/tieng-anh-${l.level.toLowerCase()}`} className={`inline-flex min-h-11 items-center ${LINK}`}>{l.level}</Link></th>
                  <td className="px-3 sm:px-5">{l.listening}</td>
                  <td className="px-3 sm:px-5">{l.reading}</td>
                  <td className="px-3 font-bold sm:px-5">{l.listening + l.reading}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="plan" title="Nên học thế nào?">
        <ol className="mt-4 max-w-2xl list-decimal space-y-3 pl-6 text-lg">
          <li>Làm <Link href="/kiem-tra-trinh-do" className={LINK}>bài kiểm tra trình độ</Link> để biết mình ở cấp nào.</li>
          <li>Học <Link href="/khoa-hoc" className={LINK}>khóa của cấp đó</Link> tới cấp ứng với điểm bạn cần. Vốn từ và ngữ pháp là phần lớn của điểm TOEIC.</li>
          <li>Bốn tuần cuối, mỗi tuần làm một đề đầy đủ, đúng giờ. Câu nào sai thì ghi lại vì sao: không biết từ, nghe không kịp, hay mắc bẫy.</li>
          <li>Ngày thi, đừng bỏ trống câu nào: chọn sai không bị trừ điểm.</li>
        </ol>
      </Section>

      <Section id="official" title="Đề mẫu chính thức, miễn phí">
        <OutLinks links={[
          { href: "https://www.ets.org/content/dam/ets-org/pdfs/toeic/toeic-listening-reading-sample-test.pdf", name: "Đề mẫu của ETS (PDF)", how: "Đơn vị ra đề TOEIC. Có đủ các dạng câu của cả bảy phần." },
          { href: "https://iigvietnam.com/bai-thi-toeic/", name: "IIG Việt Nam", how: "Nơi tổ chức thi TOEIC ở Việt Nam: lịch thi, lệ phí, cách đăng ký." },
        ]} />
      </Section>

      <Section id="faq" title="Câu hỏi thường gặp">
        <div className="mt-6 space-y-3">{FAQS.map((f) => <FaqItem key={f.q} {...f} />)}</div>
      </Section>
      <p className="text-ink-soft">TOEIC là nhãn hiệu của ETS. Crouse English không liên kết với ETS hay IIG, và không cấp chứng chỉ TOEIC.</p>
    </div>
  );
}
