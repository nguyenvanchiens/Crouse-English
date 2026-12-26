import type { Metadata } from "next";
import Link from "next/link";
import { OutLinks, Section } from "@/components/exam-parts";
import { FaqItem } from "@/components/ui/faq-item";

export const metadata: Metadata = {
  title: "Tiếng Anh cho trẻ em: học miễn phí ở đâu, bố mẹ giúp thế nào | Crouse English",
  description: "Những trang tiếng Anh miễn phí làm riêng cho trẻ em, cách học cùng con 15 phút mỗi ngày tại nhà, và phần nào của Crouse English hợp với trẻ.",
};

const LINK = "font-semibold underline underline-offset-4";
const FAQS = [
  { q: "Mình không giỏi tiếng Anh thì có dạy con được không?", a: "Được. British Council cũng khuyên vậy: tiếng Anh của bố mẹ không cần hoàn hảo. Cứ học cùng con và khen khi con dám nói." },
  { q: "Mỗi ngày nên học bao lâu?", a: "Ngắn mà đều tốt hơn dài mà thưa. Trẻ nhỏ thì 10–15 phút, trẻ lớn hơn có thể tới 30–40 phút." },
  { q: "Trẻ mấy tuổi thì học được khóa A1 ở đây?", a: "Khóa viết cho người lớn và học sinh đọc tiếng Việt thạo. Khoảng cuối cấp hai trở lên là tự học được; nhỏ hơn thì nên có bố mẹ ngồi cùng." },
];

export default function KidsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-14 px-4 py-8 sm:px-6 sm:py-16">
      <header>
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Tiếng Anh cho con</h1>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-ink-soft">
          Nói thật với bố mẹ: bài học trên Crouse English viết cho người lớn, không hợp với trẻ nhỏ. Dưới đây là những trang miễn phí làm riêng cho trẻ, và cách học cùng con ở nhà.
        </p>
      </header>

      <Section id="sites" title="Trang miễn phí cho trẻ">
        <OutLinks links={[
          { href: "https://learnenglishkids.britishcouncil.org/listen-watch/songs", name: "LearnEnglish Kids: bài hát", how: "British Council, cho trẻ học tiếng Anh như ngoại ngữ. Bắt đầu ở đây: có hình, có lời, hát theo được ngay." },
          { href: "https://learnenglishkids.britishcouncil.org/listen-watch/short-stories", name: "LearnEnglish Kids: truyện ngắn", how: "Truyện hoạt hình vài phút. Xem lần một không cần hiểu hết, lần hai dừng lại hỏi con thấy gì." },
          { href: "https://www.oxfordowl.co.uk/for-home/find-a-book/library-page/", name: "Oxford Owl: sách điện tử", how: "Sách tranh cho trẻ 3–11 tuổi, một số cuốn có đọc to. Cần đăng ký tài khoản miễn phí." },
          { href: "https://www.starfall.com/h/", name: "Starfall: chữ cái và âm", how: "Trò chơi ghép âm với chữ. Làm cho trẻ bản xứ nên nói hơi nhanh, bố mẹ nên ngồi cùng." },
          { href: "https://www.cambridgeenglish.org/learning-english/parents-and-children/", name: "Cambridge: góc cho bố mẹ", how: "Hoạt động theo tuổi và thông tin về các kỳ thi Starters, Movers, Flyers." },
        ]} />
      </Section>

      <Section id="home" title="15 phút cùng con">
        <ol className="mt-4 max-w-2xl list-decimal space-y-3 pl-6 text-lg">
          <li><strong>3 phút:</strong> mở lại bài hát hôm qua, hát và làm động tác theo.</li>
          <li><strong>7 phút:</strong> một truyện hoặc một trò chơi mới. Chỉ vào hình, hỏi <span lang="en">“What&apos;s this?”</span>, con trả lời một từ cũng được.</li>
          <li><strong>5 phút:</strong> dùng ngay ba từ vừa học với đồ trong nhà: <span lang="en">“Give me the red cup, please.”</span></li>
        </ol>
        <p className="mt-4 max-w-2xl text-lg">Con nói sai thì nhắc lại câu đúng một cách tự nhiên, đừng bắt sửa. Con muốn hát một bài mười lần thì cứ để con hát: trẻ học nhờ lặp lại.</p>
      </Section>

      <Section id="here" title="Phần nào ở đây hợp với con?">
        <ul className="mt-4 max-w-2xl list-disc space-y-3 pl-6 text-lg">
          <li><Link href="/tu-vung/tieng-anh-a1" className={LINK}>Từ vựng A1 theo chủ đề</Link>: gia đình, con vật, đồ ăn. Chạm vào từ để nghe, bố mẹ đố, con đáp.</li>
          <li><Link href="/tro-choi" className={LINK}>Các trò chơi từ vựng</Link>: hợp với trẻ đã đọc được chữ, chơi cùng bố mẹ.</li>
          <li><Link href="/khoa-hoc/tieng-anh-a1" className={LINK}>Khóa A1</Link> cho chính bố mẹ: học trước con một bài là đủ để cùng con nói chuyện.</li>
        </ul>
      </Section>

      <Section id="faq" title="Câu hỏi thường gặp">
        <div className="mt-6 space-y-3">{FAQS.map((f) => <FaqItem key={f.q} {...f} />)}</div>
      </Section>
    </div>
  );
}
