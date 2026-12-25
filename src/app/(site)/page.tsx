import Link from "next/link";
import { ArrowRight, BookOpenCheck, Check, Flame, Gauge, Zap } from "lucide-react";
import { CourseCard, CourseSoonRow } from "@/components/course/course-card";
import { LEVEL_TONE } from "@/components/course/goal-meta";
import type { Level } from "@/content/types";
import { getCourses, summarizeCourse } from "@/lib/content";
import { SHORT } from "@/lib/part-text";
import { reviewFiles } from "@/lib/review-source";
import { HomeGate, PitchOnly } from "@/components/learner/home-gate";
import { firstPractice, levelStarts, LevelStart } from "@/components/learner/level-start";
import { FaqItem } from "@/components/ui/faq-item";
import { Mascot } from "@/components/ui/mascot";

const PROMISES = ["Không cần tài khoản", "Chấm ngay từng câu", "Nhắc học mỗi ngày"];

const LEVELS: { code: Level; name: string; can: string }[] = [
  { code: "A1", name: "Mất gốc", can: "Chào hỏi, giới thiệu bản thân, gọi món" },
  { code: "A2", name: "Sơ cấp", can: "Hỏi đường, mua sắm, kể về một ngày của bạn" },
  { code: "B1", name: "Trung cấp", can: "Trò chuyện với người nước ngoài khi đi du lịch" },
  { code: "B2", name: "Trung cao", can: "Họp, thuyết trình, viết email công việc" },
  { code: "C1", name: "Thành thạo", can: "Tranh luận, học và làm việc hoàn toàn bằng tiếng Anh" },
];

const STEPS = [
  {
    icon: Zap,
    title: `Luyện nhanh ${SHORT}`,
    body: "Mỗi ngày một lượt ngắn như chơi game: học từ mới có phát âm, chọn nghĩa, nghe, ghép câu, đọc to. Chấm ngay từng câu, câu sai được hỏi lại ở cuối lượt.",
  },
  {
    icon: BookOpenCheck,
    title: "Học sâu khi rảnh",
    body: "Bài giảng ngữ pháp bằng tiếng Việt, hội thoại tình huống, bài đọc, luyện nói và viết. Chia thành nhiều bước ngắn, dừng giữa chừng vẫn được lưu.",
  },
  {
    icon: Flame,
    title: "Quay lại mỗi ngày",
    body: "Từ bạn hay quên được hỏi lại đúng lúc. Chuỗi ngày học, nhiệm vụ hằng ngày và lời nhắc trên lịch điện thoại giúp bạn giữ thói quen.",
  },
];

const FAQS = [
  {
    q: "Mỗi ngày nên học bao lâu?",
    a: "Bắt đầu với 5–10 phút: một lượt luyện nhanh là đủ để giữ chuỗi ngày học. Khi đã quen, thêm một bài học đầy đủ vào những ngày rảnh. Học đều mỗi ngày một chút nhớ lâu hơn học dồn cả buổi mỗi tuần.",
  },
  {
    q: "Mình mất gốc hoàn toàn thì học được không?",
    a: "Được. Cấp A1 bắt đầu từ động từ to be và những câu chào hỏi đầu tiên. Bài kiểm tra trình độ sẽ gợi ý cấp phù hợp để bắt đầu.",
  },
  {
    q: "Bài kiểm tra trình độ mất bao lâu, có mất phí không?",
    a: "Từ 5 đến 20 phút, miễn phí. Câu hỏi về từ vựng, ngữ pháp, nghe và đọc hiểu đi dần từ A1 lên C1, tối đa 40 câu; bài tự dừng khi đã chắc trình độ của bạn, nên người mới xong rất nhanh. Kết quả có ngay kèm cấp nên bắt đầu.",
  },
  {
    q: "Khóa học có mất phí không?",
    a: "Không. Cả 5 cấp từ A1 đến C1 đều miễn phí, học được toàn bộ bài và nhận chứng chỉ từng cấp.",
  },
  {
    q: "Học hết các khóa thì mình đạt được C1 không?",
    a: "Chỉ học bài thì chưa đủ. Mỗi cấp có khoảng 9–12 giờ bài học, trong khi Cambridge English ước tính cần khoảng 700–800 giờ học và luyện tập (tính từ đầu) để đạt C1. Khóa học là phần lõi: ngữ pháp, từ vựng, bài đọc và bài tập theo đúng trình tự. Hãy kết hợp kho từ vựng, lịch ôn mỗi ngày và kế hoạch tự học ngoài khóa ở trang của từng cấp (nghe, đọc tài liệu thật, luyện viết và nói có chấm điểm).",
  },
  {
    q: "Có cần tạo tài khoản không?",
    a: "Chưa cần. Tiến độ được lưu ngay trên trình duyệt bạn đang dùng, vì vậy hãy học trên cùng một máy và một trình duyệt.",
  },
];

export default async function Home() {
  const courses = await getCourses();
  const summaries = courses.map(summarizeCourse);
  const pathCourses = courses.filter((c) => c.goal === "phat-am" || c.goal === "lo-trinh");
  const otherCourses = courses.filter((c) => c.goal !== "phat-am" && c.goal !== "lo-trinh");
  const tryNow = firstPractice(courses, "A1") ?? "/khoa-hoc";
  return (
    <>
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
        {/* Level path */}
        <section id="lo-trinh" className="border-y-[2.5px] border-ink bg-card py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">
              Lộ trình 5 cấp, bạn biết rõ mình đang ở đâu
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-ink-soft">
              Mỗi cấp có mục tiêu cụ thể: xong cấp này, bạn làm được gì bằng tiếng Anh.
            </p>

            <ol className="relative mt-14 grid gap-6 md:grid-cols-5 md:gap-4">
              <span
                aria-hidden
                className="absolute left-7 top-7 hidden h-[3px] w-[calc(100%-3.5rem)] bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_12px,transparent_12px_22px)] md:block"
              />
              <span
                aria-hidden
                className="absolute bottom-7 left-7 top-7 w-[3px] bg-[repeating-linear-gradient(180deg,var(--color-ink)_0_12px,transparent_12px_22px)] md:hidden"
              />
              {LEVELS.map((l) => (
                <li key={l.code} className="relative">
                  <Link
                    href={`/khoa-hoc/tieng-anh-${l.code.toLowerCase()}`}
                    className="group flex gap-4 rounded-2xl md:flex-col"
                  >
                  <span
                    className={`z-10 grid size-14 shrink-0 place-items-center rounded-full border-[2.5px] border-ink font-display text-xl font-extrabold shadow-[0_4px_0_0_var(--color-ink)] ${LEVEL_TONE[l.code].strong}`}
                  >
                    {l.code}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-bold group-hover:text-tangerine-deep">{l.name}</h3>
                    <p className="mt-1 text-ink-soft">{l.can}</p>
                  </div>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Courses */}
        <section id="khoa-hoc" className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">
            Bắt đầu đúng cấp của bạn
          </h2>
          <p className="mt-4 max-w-2xl text-lg text-ink-soft">
            Bắt đầu bằng Bước 0 để phát âm chuẩn với bảng IPA, rồi đi lần lượt từ A1 đến C1. Mỗi cấp 17 đến 22 bài, 4 bài ôn tập, kho từ vựng theo chủ đề
            và một bài kiểm tra cuối khóa với đề riêng để nhận chứng chỉ.
          </p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pathCourses.map((c) => (
              <CourseCard key={c.slug} course={c} />
            ))}
            <Link
              href="/kiem-tra-trinh-do"
              className="clay group flex flex-col justify-between bg-ink p-6 text-card transition-transform duration-200 hover:-translate-y-1"
            >
              <span className="grid size-12 place-items-center rounded-2xl border-[2.5px] border-card/80 bg-sun text-ink">
                <Gauge className="size-6" aria-hidden />
              </span>
              <span>
                <span className="mt-5 block font-display text-2xl font-extrabold leading-tight">Chưa biết bắt đầu từ đâu?</span>
                <span className="mt-2 block text-card/80">Làm bài kiểm tra 5–20 phút, hệ thống gợi ý cấp phù hợp.</span>
                <span className="mt-5 inline-flex items-center gap-1.5 font-display text-lg font-bold text-sun">
                  Làm bài kiểm tra
                  <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden />
                </span>
              </span>
            </Link>
          </div>
          {otherCourses.length > 0 && (
            <>
              <h3 className="mt-14 font-display text-xl font-extrabold">Sắp ra mắt</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {otherCourses.map((c) => (c.status === "open" ? <CourseCard key={c.slug} course={c} /> : <CourseSoonRow key={c.slug} course={c} />))}
              </div>
            </>
          )}
        </section>

        {/* How a day of learning goes */}
        <section className="bg-ink py-24 text-card">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="max-w-2xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">
              Mỗi ngày một chút, nhớ lâu hơn
            </h2>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((s, i) => {
                const Icon = s.icon;
                return (
                  <li key={s.title} className="rounded-[1.5rem] border-[2.5px] border-card/80 p-7">
                    <div className="flex items-center gap-3">
                      <span className="grid size-11 place-items-center rounded-full bg-sun font-display text-lg font-extrabold text-ink">
                        {i + 1}
                      </span>
                      <Icon className="size-6 text-sun" aria-hidden />
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-bold">{s.title}</h3>
                    <p className="mt-2 text-card/80">{s.body}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* Placement test CTA */}
        <section id="kiem-tra" className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
          <div className="clay relative overflow-hidden bg-tangerine px-6 py-14 text-center sm:px-12">
            <h2 className="mx-auto max-w-3xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">
              Chưa biết mình đang ở trình độ nào?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg">
              Làm bài kiểm tra 5–20 phút, nhận kết quả ngay kèm lộ trình học phù hợp.
              Miễn phí, không cần thẻ thanh toán.
            </p>
            <Link href="/kiem-tra-trinh-do" className="btn btn-ghost mt-8 text-lg">
              Bắt đầu bài kiểm tra
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <section id="hoi-dap" className="mx-auto max-w-3xl px-4 pb-24 sm:px-6">
          <h2 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">
            Câu hỏi thường gặp
          </h2>
          <div className="mt-10 space-y-3">
            {FAQS.map((f) => (
              <FaqItem key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </section>
        </PitchOnly>
    </>
  );
}
