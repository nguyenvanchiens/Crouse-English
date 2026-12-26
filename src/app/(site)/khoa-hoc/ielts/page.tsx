import type { Metadata } from "next";
import Link from "next/link";
import { AskAi } from "@/components/ask-ai";
import { OutLinks, Section, TryParts } from "@/components/exam-parts";
import { SpeakingTimer } from "@/components/speaking-timer";
import { FaqItem } from "@/components/ui/faq-item";
import { IELTS_PARTS, IELTS_SAID, IELTS_SPEAKING, IELTS_WRITING } from "@/content/tries/ielts";

export const metadata: Metadata = {
  title: "IELTS: đề thi có gì, làm thử từng kỹ năng miễn phí | Crouse English",
  description: "Bốn phần của đề IELTS Academic, câu nghe và đọc làm thử có giải thích tiếng Việt, đề viết kèm dàn ý, thẻ nói có đồng hồ, và band điểm ứng với cấp nào.",
};

const LINK = "font-semibold underline underline-offset-4";
const FAQS = [
  { q: "Học tới cấp nào thì nên bắt đầu luyện IELTS?", a: "Từ B1 vững trở lên. Dưới mức đó, học thêm từ và ngữ pháp giúp tăng điểm nhanh hơn luyện đề." },
  { q: "Trên Crouse English có khóa IELTS riêng không?", a: "Không. Trang này giúp bạn làm quen với đề và biết nên học gì trước. Nghe, đọc, từ và ngữ pháp thì học theo các khóa từ B1 tới C1; bài viết và bài nói nên có người chấm." },
  { q: "Điểm tổng tính thế nào?", a: "Là trung bình của bốn kỹ năng, làm tròn tới nửa band gần nhất. Khoảng 23/40 câu đúng ở phần nghe hay đọc là quanh band 6, 30/40 là quanh band 7." },
  { q: "Kết quả dùng được bao lâu?", a: "Thường là 2 năm." },
];
const { task, vi, plan } = IELTS_WRITING;
const PROMPT = `Bạn là giáo viên luyện viết IELTS. Đề Task 2: ${task}

Bài của mình (dán vào đây):


Hãy nhận xét bằng tiếng Việt theo bốn tiêu chí của IELTS: trả lời đúng đề, bố cục và liên kết, từ vựng, ngữ pháp. Mỗi tiêu chí nêu một điểm tốt và một điểm cần sửa, kèm câu trong bài của mình. Rồi viết lại đoạn yếu nhất cho tốt hơn.`;

export default function IeltsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-14 px-4 py-8 sm:px-6 sm:py-16">
      <header>
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Thi IELTS</h1>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-ink-soft">
          Đề có bốn phần, tổng cộng 2 giờ 45 phút: nghe khoảng 30 phút, đọc 60 phút, viết 60 phút, nói 11–14 phút với giám khảo. Điểm từ band 0 tới 9.
        </p>
      </header>

      <Section id="try" title="Làm thử phần nghe và đọc">
        <p className="mt-3 max-w-2xl text-lg text-ink-soft">Câu hỏi do chúng tôi tự soạn theo dạng đề; giọng đọc là giọng máy. Bài thật dài và khó hơn.</p>
        <TryParts parts={IELTS_PARTS} said={IELTS_SAID} />
      </Section>

      <Section id="writing" title="Phần viết">
        <div className="mt-3 max-w-2xl space-y-3 text-lg">
          <p>Hai bài trong 60 phút. Task 1 tả một biểu đồ hay quy trình, ít nhất 150 từ, khoảng 20 phút. Task 2 là bài luận, ít nhất 250 từ, khoảng 40 phút, và tính điểm gấp đôi. Đề Task 2 trông như thế này:</p>
          <blockquote className="rounded-2xl border-2 border-ink/15 bg-card px-4 py-3">
            <p lang="en" className="font-medium">{task}</p>
            <p className="mt-2 text-base text-ink-soft">{vi}</p>
          </blockquote>
          <p className="font-semibold">Một dàn ý đủ dùng:</p>
          <ol className="list-decimal space-y-1.5 pl-6">{plan.map((p) => <li key={p}>{p}</li>)}</ol>
          <p>Học thêm: <Link href="/hoc/tieng-anh-b2/mo-ta-so-lieu" className={LINK}>Mô tả số liệu và biểu đồ (B2)</Link>, <Link href="/hoc/tieng-anh-c1/viet-luan-va-tom-tat" className={LINK}>Viết luận và tóm tắt (C1)</Link>.</p>
        </div>
        <div className="mt-5 max-w-2xl">
          <AskAi title="Viết xong thì nhờ nhận xét" about="Chép lời nhờ này, dán vào ChatGPT hoặc Gemini cùng bài của bạn. AI chấm band không chính xác, nên chỉ hỏi chỗ cần sửa." action="Chép lời nhờ nhận xét" text={PROMPT} />
        </div>
      </Section>

      <Section id="speaking" title="Phần nói">
        <div className="mt-3 max-w-2xl space-y-3 text-lg">
          <p>Ba phần: hỏi đáp về bản thân (4–5 phút), nói theo thẻ (3–4 phút), rồi bàn sâu hơn về chủ đề đó (4–5 phút). Thử phần thẻ: một phút ghi ý, rồi nói tối đa hai phút.</p>
          <div lang="en" className="rounded-2xl border-[2.5px] border-ink bg-sun-soft px-5 py-4">
            <p className="font-display text-xl font-bold">{IELTS_SPEAKING.card}</p>
            <p className="mt-2">You should say:</p>
            <ul className="list-disc pl-6">{IELTS_SPEAKING.say.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
          <p className="text-base text-ink-soft">{IELTS_SPEAKING.vi}</p>
        </div>
        <SpeakingTimer />
        <p className="mt-3 max-w-2xl">Ghi âm bằng điện thoại rồi nghe lại: chỗ nào ngập ngừng lâu thì nghĩ sẵn một câu cho lần sau.</p>
      </Section>

      <Section id="score" title="Band điểm và cấp độ">
        <ul className="mt-4 max-w-2xl list-disc space-y-2 pl-6 text-lg">
          <li>Band 5,5–6,5 ứng với <Link href="/khoa-hoc/tieng-anh-b2" className={LINK}>B2</Link>.</li>
          <li>Band 7–8 ứng với <Link href="/khoa-hoc/tieng-anh-c1" className={LINK}>C1</Link>.</li>
          <li>Từ 8,5 trở lên là C2.</li>
          <li>Đang ở <Link href="/khoa-hoc/tieng-anh-b1" className={LINK}>B1</Link> thì học vững B1 rồi lên B2, sau đó mới luyện đề nhiều. Chưa rõ cấp của mình thì làm <Link href="/kiem-tra-trinh-do" className={LINK}>bài kiểm tra trình độ</Link>.</li>
        </ul>
      </Section>

      <Section id="official" title="Đề mẫu chính thức, miễn phí">
        <OutLinks links={[
          { href: "https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test", name: "Câu hỏi mẫu của IELTS", how: "Đủ bốn kỹ năng, bản Academic, của chính đơn vị ra đề." },
          { href: "https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail", name: "Cách chấm điểm", how: "Bốn tiêu chí của phần viết và phần nói, và cách đổi số câu đúng ra band." },
        ]} />
      </Section>

      <Section id="faq" title="Câu hỏi thường gặp">
        <div className="mt-6 space-y-3">{FAQS.map((f) => <FaqItem key={f.q} {...f} />)}</div>
      </Section>
      <p className="text-ink-soft">Crouse English không liên kết với các đơn vị tổ chức IELTS và không cấp chứng chỉ IELTS.</p>
    </div>
  );
}
