import Link from "next/link";
import { Check, Zap } from "lucide-react";
import { getCourses, summarizeCourse } from "@/lib/content";
import { suggestCourseSlug } from "@/lib/course-utils";
import { lessonsOf } from "@/lib/learn-path";
import { SHORT } from "@/lib/part-text";
import { A1_TAKES, LEVEL_HOURS, levelRows } from "@/lib/pitch";
import { reviewFiles } from "@/lib/review-source";
import { SITE_URL, siteLd } from "@/lib/site";
import { FirstLesson } from "@/components/learner/first-lesson";
import { HomeGate, PitchOnly } from "@/components/learner/home-gate";
import { LevelRoad } from "@/components/learner/level-road";
import { firstPractice, levelStarts, LevelStart } from "@/components/learner/level-start";
import { FaqItem } from "@/components/ui/faq-item";
import { Mascot } from "@/components/ui/mascot";

const PROMISES = ["Không cần tài khoản", "Chấm ngay từng câu", "Nhắc học mỗi ngày"];

/** `hours`: how many hours of lessons a level has, "11,5–13". */
const FAQS = [
  {
    q: "Mình mất gốc hoàn toàn thì học được không?",
    a: "Được, và bạn vào thẳng A1. Bài đầu tiên là chào hỏi và nói tên mình. Từ nào cũng có nghĩa tiếng Việt, phiên âm và nút nghe.",
  },
  {
    q: "Mỗi ngày nên học bao lâu?",
    a: `Một lượt ${SHORT} mỗi ngày là đủ để giữ nhịp; học đều mỗi ngày một chút nhớ lâu hơn dồn cả buổi mỗi tuần. Mỗi ngày một lượt thì ${A1_TAKES.one} xong A1, hai lượt thì ${A1_TAKES.two}, ba lượt thì ${A1_TAKES.three}.`,
  },
  {
    q: "Có mất phí hay phải tạo tài khoản không?",
    a: "Không. Cả 5 cấp từ A1 đến C1 đều miễn phí, kể cả bài kiểm tra và chứng chỉ hoàn thành. Bạn cũng không cần tài khoản: tiến độ được lưu ngay trên trình duyệt đang dùng, đổi máy thì mang theo được.",
  },
  {
    q: "Bài kiểm tra trình độ mất bao lâu?",
    a: "Người mới thường chỉ khoảng 8 câu, vài phút; lâu nhất là 40 câu, khoảng 20 phút. Bài tự dừng khi đã chắc trình độ của bạn, rồi cho biết ngay nên bắt đầu từ cấp nào.",
  },
  {
    q: "Học hết các khóa thì mình đạt được C1 không?",
    a: `Chỉ học trên trang thì chưa đủ. Học đều hết 5 cấp, bạn gặp khoảng 3.000–4.000 từ hay dùng và hiểu phần lớn chữ trong một đề C1, mất khoảng ${LEVEL_HOURS} giờ mỗi cấp. Cambridge English ước tính cần khoảng 700–800 giờ, tính từ đầu, để đạt C1. Phần còn lại là nghe, đọc nhiều, tập nói với người thật và nhờ người sửa bài viết. Trang của từng cấp chỉ rõ nên làm thêm gì.`,
  },
];

const H2 = "text-balance font-display text-4xl font-extrabold leading-tight sm:text-5xl";
const LEAD = "mt-4 max-w-2xl text-pretty text-lg text-ink-soft";

export default async function Home() {
  const courses = await getCourses();
  const summaries = courses.map(summarizeCourse);
  const a1 = courses.find((c) => c.slug === suggestCourseSlug("A1"));
  const first = a1 && lessonsOf(a1)[0];
  const tryNow = firstPractice(courses, "A1") ?? "/khoa-hoc";
  return (
    <>
        {SITE_URL && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteLd(SITE_URL)).replace(/</g, "\\u003c") }} />}
        {/* Hero: a returning learner sees their dashboard here instead */}
        <HomeGate courses={summaries} files={reviewFiles(courses).index}>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-8 sm:px-6 lg:grid-cols-[1.08fr_1fr] lg:gap-14 lg:pb-20 lg:pt-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-card px-3.5 py-1 text-[0.9375rem] font-semibold">
              <span className="size-2.5 rounded-full bg-leaf" aria-hidden />
              Miễn phí trọn lộ trình A1–C1
            </p>
            {/* on a phone the calf waves beside the two short lines of the title; on a computer it stands on the level card */}
            <div className="relative mt-5">
              <h1 className="max-w-[19rem] text-balance font-display text-[2.5rem] font-extrabold leading-[1.05] tracking-tight sm:max-w-none sm:pr-36 sm:text-6xl lg:pr-0 lg:text-[4.25rem]">
                Mỗi ngày 5&nbsp;phút, tiếng Anh tiến bộ thật.
              </h1>
              <Mascot pose="wave" className="absolute bottom-0 right-0 h-[4.75rem] min-[380px]:h-24 sm:h-32 lg:hidden" />
            </div>
            <p className="mt-5 max-w-xl text-lg text-ink-soft">
              Học như chơi game: chọn nghĩa, ghép câu, nghe và đọc to, chấm ngay từng câu. Lộ trình từ mất gốc đến đi làm,
              giảng bằng tiếng Việt.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
              <Link href={tryNow} className="btn btn-primary min-h-14 text-lg">
                <Zap className="size-5 fill-sun" aria-hidden />
                Học thử ngay · {SHORT}
              </Link>
              <Link href="/kiem-tra-trinh-do" className="btn btn-ghost min-h-14 text-lg">
                Kiểm tra trình độ
              </Link>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem] font-semibold text-ink-soft">
              {PROMISES.map((p) => (
                <li key={p} className="flex items-center gap-1.5">
                  <Check className="size-4 shrink-0 text-leaf" strokeWidth={3} aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none lg:pt-24">
            <Mascot pose="wave" className="absolute right-8 top-0 hidden h-[6.375rem] lg:block" />
            <LevelStart options={levelStarts(courses)} />
          </div>
        </section>
        </HomeGate>

        <PitchOnly>
        {/* How a lesson goes */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-2 sm:px-6 lg:pb-24">
          <h2 className={H2}>Mỗi bài học có 5 phần ngắn</h2>
          <p className={LEAD}>Mỗi phần khoảng 5 phút. Từ nào bạn sắp quên sẽ được hỏi lại đúng lúc.</p>
          {first && <FirstLesson lesson={first} href={tryNow} className="mt-8" />}
          <p className="mt-7 max-w-2xl text-pretty text-ink-soft">
            Hôm nào rảnh hơn, bạn mở bài đầy đủ: có giảng ngữ pháp bằng tiếng Việt, thêm bài tập, luyện nói và viết. Muốn quen tai thì{" "}
            <Link href="/nghe" className="font-semibold text-ink underline underline-offset-4">nghe người Mỹ nói thật</Link>, hơn 100 đoạn ngắn từ A1 đến C1.
          </p>
        </section>

        {/* Where the levels lead */}
        <section id="lo-trinh" className="border-y-[2.5px] border-ink bg-card py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className={H2}>Học xong mỗi cấp, bạn làm được gì</h2>
            <p className={LEAD}>Vào thẳng cấp của bạn, rồi đi lần lượt từ A1 đến C1. Bước 0 dạy phát âm với bảng IPA, học thêm khi bạn muốn luyện âm.</p>
            <LevelRoad rows={levelRows(courses)} className="mt-8 lg:mt-12" />
          </div>
        </section>

        {/* Questions */}
        <section id="hoi-dap" className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
          <h2 className={H2}>Câu hỏi thường gặp</h2>
          <div className="mt-8 space-y-3">
            {FAQS.map((f) => (
              <FaqItem key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </section>
        </PitchOnly>
    </>
  );
}
