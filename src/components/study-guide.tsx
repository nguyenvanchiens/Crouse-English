"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, CalendarDays, Lock, Plus } from "lucide-react";
import { OFFICIAL_CHECKS, READING_STEPS } from "@/content/my-plan";
import { IPA_HOW, LESSON_HOW, REVIEW_HOW, SELF_STUDY_WEEK, VOCAB_HOW, WEEKDAY_VI } from "@/content/today";
import { SPRINT_END, SPRINT_HOURS, SPRINT_MINUTES, SPRINT_START, WORK_SPRINTS } from "@/content/work-sprints";
import { useAuth } from "@/lib/auth";
import { usePlan } from "@/lib/my-plan";
import { PLAN_FINAL_PASS, planStage, type PlanInput } from "@/lib/plan-stage";
import { useProgress } from "@/lib/progress";

/** Monday first, Sunday last */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** One "how to" that opens in place, styled like the FAQ rows. */
function HowItem({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="clay-soft group open:bg-card">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-[1.25rem] px-5 py-4 font-display text-lg font-bold leading-snug sm:px-6 [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun transition-transform duration-200 group-open:rotate-45">
          <Plus className="size-4" strokeWidth={3} />
        </span>
      </summary>
      <div className="px-5 pb-5 sm:px-6 sm:pb-6">{children}</div>
    </details>
  );
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="max-w-[68ch] list-decimal space-y-1.5 pl-5 marker:font-bold">
      {items.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ol>
  );
}

/** The whole plan as a method: what to learn on the way to C1, what a day and a week hold, and how to do each task. */
export function StudyGuide({ input }: { input: PlanInput }) {
  const { session, ready } = useAuth();
  const { state, ready: progressReady } = useProgress();
  const data = usePlan();

  if (!ready || !progressReady) return <div className="clay h-96 animate-pulse bg-card" aria-hidden />;

  if (!session) {
    return (
      <div className="clay mx-auto max-w-xl p-8 text-center">
        <Lock className="mx-auto size-10 text-ink-soft" aria-hidden />
        <h1 className="mt-4 font-display text-4xl font-extrabold">Trang riêng</h1>
        <p className="mt-3 text-lg text-ink-soft">Trang này chỉ hiện sau khi đăng nhập.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/dang-nhap" className="btn btn-primary">Đăng nhập</Link>
        </div>
      </div>
    );
  }

  const { grammar, ipa, levels } = input;
  const stage = planStage(input, state, data);
  // the base stage uses the first level's self-study week: the learner is heading into it
  const nowLevel = stage.current >= 0 ? levels[stage.current] : levels[0];
  const week = SELF_STUDY_WEEK[nowLevel.level] ?? {};

  const stages = [
    {
      key: "base",
      name: "Chặng nền: ngữ pháp A1 và phát âm",
      what: `${grammar.length} chủ điểm ngữ pháp A1 và ${ipa.length} bài phát âm IPA. Mỗi ngày một chủ điểm, những ngày đầu kèm thêm một bài phát âm; cứ 3 ngày học lại có 1 ngày ôn chủ điểm cũ.`,
      pass: "Xong hết các chủ điểm và các bài phát âm.",
      status: stage.baseDone ? "Đã qua" : "Đang học",
    },
    ...levels.map((l, i) => {
      const s = stage.statuses[i];
      const lessons = l.chapters.flatMap((c) => c.lessons).filter((x) => x.kind !== "final").length;
      return {
        key: l.slug,
        name: `${l.level}: ${l.title}`,
        what: `${lessons} bài trong ${l.chapters.length} chương${l.wordTopics ? `, ${l.wordTopics} chủ đề từ vựng` : ""}, cộng khoảng ${l.weeklyHours} giờ học mỗi tuần (cả tự học). Theo Cambridge, cấp này cần khoảng ${l.weeks[0]}–${l.weeks[1]} tuần với nhịp đó.`,
        pass: `Học xong mọi bài, bài kiểm tra cuối khóa đạt từ ${PLAN_FINAL_PASS}%, và đạt đề mẫu chính thức ${OFFICIAL_CHECKS[l.level]?.exam ?? l.level}.`,
        status: s.passed ? "Đã qua" : stage.baseDone && stage.current === i ? "Đang học" : "Sắp tới",
      };
    }),
  ];

  const day = [
    { min: "10–15 phút", title: "Ôn từ vựng đến hạn", body: "Mọi ngày, kể cả Chủ nhật. Từ được nhắc lại đúng lúc sắp quên thì nhớ lâu." },
    { min: "7 phút", title: "Ôn lại buổi học trước", body: "Những ngày có bài mới: tự nhớ điểm chính của buổi trước rồi làm kiểm tra nhanh. Dưới 70% thì học lại bài trước khi sang bài mới." },
    { min: "4 phút mỗi buổi", title: "Ôn cách quãng", body: "Gặp lại buổi học khoảng 2 ngày, 1 tuần và 3 tuần trước." },
    { min: "30–45 phút", title: "Việc chính của ngày", body: "Một bài mới, hoặc một ngày củng cố, ôn tập, luyện đề theo lịch (xem phần Một tuần học bên dưới)." },
    { min: "8 phút", title: "Tách câu khi đọc", body: "Tách 1–2 câu khó theo 4 bước. Đây là điểm yếu chính của bạn, nên ngày nào cũng có." },
    {
      min: "40–70 phút",
      title: "Tự học, hoặc một buổi Tiếng Anh cho công việc",
      body: `Nghe, đọc, viết, nói với tài liệu thật ở đúng cấp. Một số ngày, buổi tự học được thay bằng ${SPRINT_MINUTES} phút luyện tiếng Anh cho công việc.`,
    },
  ];

  const levelDays = [
    ["Bài mới", "Học một bài của khóa theo đủ các bước."],
    ["Đầu vào mới", "Đọc hoặc nghe một bài thật ở đúng cấp."],
    ["Làm lại bài", "Làm lại bài vừa học, nhất là những câu đã sai."],
    ["Viết và nói", "Dùng ngữ pháp và từ của bài để viết và nói về chính bạn."],
    ["Ôn bài cũ", "Học lại cả bài cũ sau 1 tuần và 3 tuần, bài yếu trước."],
    ["Từ vựng", "Thêm một chủ đề từ của cấp vào lịch ôn."],
  ];

  const testWeek = [
    `Học lại các bài dưới ${PLAN_FINAL_PASS}%.`,
    `Bài kiểm tra cuối khóa: lộ trình cần từ ${PLAN_FINAL_PASS}%.`,
    "Kiểm tra nhanh trình độ để chắc mình đã lên cấp.",
    "Luyện từng phần của đề thi chính thức, mỗi phần một ngày.",
    "Làm đề mẫu chính thức (B2, C1 chia hai ngày cuối tuần). Chưa đạt phần nào thì có ngày học bù đúng phần đó rồi thi lại.",
  ];

  return (
    <div className="space-y-14">
      <header>
        <h1 className="font-display text-5xl font-extrabold leading-tight">Học gì, học thế nào</h1>
        <p className="mt-4 max-w-3xl text-lg">
          Cả lộ trình trên một trang: bạn đi qua những chặng nào để tới C1, mỗi ngày và mỗi tuần làm gì, và làm từng việc ra sao. Việc cụ thể của
          từng ngày đã được xếp sẵn ở trang Hôm nay học gì; trang này giải thích vì sao lại học như vậy.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/hom-nay" className="btn btn-primary">
            Mở việc hôm nay
            <ArrowRight className="size-5" aria-hidden />
          </Link>
          <Link href="/lich-hoc" className="btn btn-ghost">
            <CalendarDays className="size-5" aria-hidden />
            Lịch từng ngày
          </Link>
        </div>
      </header>

      <section aria-labelledby="g-what">
        <h2 id="g-what" className="font-display text-3xl font-extrabold">Học gì: {stages.length} chặng tới C1</h2>
        <p className="mt-2 max-w-3xl text-ink-soft">Học lần lượt, qua chặng này mới sang chặng sau. Mỗi cấp dùng ngữ pháp và từ của các cấp trước.</p>
        <ol className="mt-6 space-y-4">
          {stages.map((s, i) => {
            const now = s.status === "Đang học";
            return (
              <li key={s.key} className={`clay flex gap-4 p-5 sm:p-6 ${now ? "border-tangerine-deep" : ""}`}>
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-full border-[2.5px] border-ink font-display text-lg font-extrabold ${s.status === "Đã qua" ? "bg-leaf-soft" : now ? "bg-sun" : "bg-card"}`}
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="font-display text-xl font-bold">{s.name}</h3>
                    <span className={`rounded-full border-2 border-ink px-2.5 py-0.5 text-sm font-semibold ${now ? "bg-sun" : s.status === "Đã qua" ? "bg-leaf-soft" : "bg-card"}`}>
                      {now ? "Bạn đang ở đây" : s.status}
                    </span>
                  </div>
                  <p className="mt-2">{s.what}</p>
                  <p className="mt-1 text-ink-soft">
                    <strong className="text-ink">Qua chặng khi:</strong> {s.pass}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="clay-soft mt-4 p-5 sm:p-6">
          <h3 className="font-display text-xl font-bold">Song song: Tiếng Anh cho công việc</h3>
          <p className="mt-2 max-w-3xl">
            {WORK_SPRINTS.length} đợt, mỗi đợt {SPRINT_HOURS} giờ luyện tập trung, đi cùng các chặng ở trên. Mỗi đợt nhắm một kỹ năng bạn cần ngay ở chỗ làm:
          </p>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2">
            {WORK_SPRINTS.map((s, i) => (
              <li key={s.id} className="rounded-xl border-2 border-ink bg-card px-4 py-3">
                <p className="font-semibold">Đợt {i + 1}: {s.title}</p>
                <p className="mt-0.5 text-sm text-ink-soft">{s.goal}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="g-day">
        <h2 id="g-day" className="font-display text-3xl font-extrabold">Một ngày học</h2>
        <p className="mt-2 max-w-3xl text-ink-soft">
          Khoảng 2 giờ, gồm phần học trên trang này và phần tự học với tài liệu thật. Làm theo thứ tự dưới đây. Ngày bận thì chỉ làm các
          việc có nhãn <strong className="text-ink">Tối thiểu</strong> ở trang Hôm nay học gì, để không đứt chuỗi.
        </p>
        <ol className="mt-6 grid gap-3">
          {day.map((d, i) => (
            <li key={d.title} className="clay flex items-baseline gap-4 p-5">
              <span className="w-6 shrink-0 font-display text-2xl font-extrabold text-tangerine-deep">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <p className="font-display text-lg font-bold">{d.title}</p>
                  <span className="text-sm font-semibold text-ink-soft">{d.min}</span>
                </div>
                <p className="mt-0.5">{d.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="g-week">
        <h2 id="g-week" className="font-display text-3xl font-extrabold">Một tuần học</h2>
        <p className="mt-2 max-w-3xl">
          Thứ Hai đến thứ Bảy học theo lịch, Chủ nhật ôn cả tuần và ghi giờ học. Trong một cấp, giữa hai bài mới là các ngày củng cố, xoay vòng như sau:
        </p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {levelDays.map(([t, b]) => (
            <li key={t} className="rounded-2xl border-[2.5px] border-ink bg-card p-4">
              <p className="font-display text-lg font-bold">{t}</p>
              <p className="mt-0.5">{b}</p>
            </li>
          ))}
        </ul>

        <h3 className="mt-10 font-display text-2xl font-bold">Tự học theo thứ trong tuần ({nowLevel.level})</h3>
        <p className="mt-2 max-w-3xl text-ink-soft">
          Mỗi thứ luyện một kỹ năng, cộng lại đủ số giờ cấp {nowLevel.level} cần. Lên cấp mới thì tài liệu và độ dài đổi theo.
        </p>
        <div className="mt-4 overflow-x-auto rounded-2xl border-[2.5px] border-ink bg-card" tabIndex={0} role="region" aria-label="Bảng tự học theo thứ, cuộn ngang để xem hết">
          <table className="w-full min-w-[30rem] border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-ink/20 text-sm text-ink-soft">
                <th scope="col" className="px-4 py-2 font-semibold">Thứ</th>
                <th scope="col" className="px-4 py-2 font-semibold">Tự học</th>
                <th scope="col" className="px-4 py-2 text-right font-semibold">Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {WEEK_ORDER.filter((d) => week[d]).map((d) => (
                <tr key={d} className="border-b border-ink/15 last:border-0">
                  <th scope="row" className="w-32 px-4 py-3 align-top font-display font-bold">{WEEKDAY_VI[d]}</th>
                  <td className="px-4 py-3">{week[d].title}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">{week[d].minutes} phút</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="mt-10 font-display text-2xl font-bold">Cuối mỗi cấp: tuần kiểm tra</h3>
        <ol className="mt-4 max-w-3xl list-decimal space-y-1.5 pl-5 text-lg marker:font-bold">
          {testWeek.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="g-how">
        <h2 id="g-how" className="font-display text-3xl font-extrabold">Học như thế nào: từng việc</h2>
        <p className="mt-2 max-w-3xl text-ink-soft">Mở từng mục để xem các bước. Trang Hôm nay học gì cũng ghi các bước này ngay trong từng việc.</p>
        <div className="mt-6 space-y-3">
          <HowItem title="Học một bài mới (7 bước)">
            <Steps items={LESSON_HOW} />
          </HowItem>
          <HowItem title="Ôn từ vựng">
            <Steps items={VOCAB_HOW} />
          </HowItem>
          <HowItem title="Tách một câu khó (4 bước)">
            <ol className="max-w-[68ch] list-decimal space-y-1.5 pl-5 marker:font-bold">
              {READING_STEPS.map((s) => (
                <li key={s.title}>
                  <strong>{s.title}.</strong> {s.body}
                </li>
              ))}
            </ol>
            <Link href="/lo-trinh-cua-toi#tach-cau" className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
              Xem các câu mẫu đã tách
            </Link>
          </HowItem>
          <HowItem title="Học một bài phát âm">
            <Steps items={IPA_HOW} />
          </HowItem>
          <HowItem title="Làm bài ôn tập cuối chương">
            <Steps items={REVIEW_HOW} />
          </HowItem>
          <HowItem title={`Một buổi Tiếng Anh cho công việc (${SPRINT_MINUTES} phút)`}>
            <Steps items={[SPRINT_START, "Làm các bước của buổi đó (trang Hôm nay học gì ghi sẵn), dùng tài liệu và việc thật ở chỗ làm.", SPRINT_END]} />
          </HowItem>
        </div>
      </section>

      <section aria-labelledby="g-rules">
        <h2 id="g-rules" className="font-display text-3xl font-extrabold">Ba điều giữ nhịp</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          <li className="clay p-5">
            <p className="font-display text-lg font-bold">Theo lịch, đừng tự nhảy bài</p>
            <p className="mt-1">Lịch tự tính lại từ kết quả thật mỗi ngày: học chậm thì lịch lùi, bài yếu thì được đưa quay lại.</p>
          </li>
          <li className="clay p-5">
            <p className="font-display text-lg font-bold">Đều đặn hơn học dồn</p>
            <p className="mt-1">Ngày bận chỉ làm phần Tối thiểu. Một ngày nhỏ vẫn hơn một ngày bỏ.</p>
          </li>
          <li className="clay p-5">
            <p className="font-display text-lg font-bold">Ghi lại</p>
            <p className="mt-1">
              Chép lỗi sai vào sổ lỗi, ghi giờ tự học vào{" "}
              <Link href="/lo-trinh-cua-toi#hours" className="font-semibold underline underline-offset-4">nhật ký giờ học</Link>. Chủ nhật đọc lại cả hai.
            </p>
          </li>
        </ul>
        <p className="mt-6">
          Vì sao học từ thông dụng và vài cấu trúc chính trước? Xem{" "}
          <Link href="/tong-quan#ov-pareto" className="font-semibold underline underline-offset-4">nguyên tắc 80/20 ở trang Tổng quan</Link>.
        </p>
      </section>
    </div>
  );
}
