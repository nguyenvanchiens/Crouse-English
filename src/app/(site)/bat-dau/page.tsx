import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { answersOf, LevelStart } from "@/components/learner/level-start";
import { NextStep } from "@/components/next-step";
import { FaqItem } from "@/components/ui/faq-item";
import { LessonIcon } from "@/components/ui/lesson-icon";
import { Mascot } from "@/components/ui/mascot";
import { EXAM_SETS } from "@/content/exam-sets/shelf";
import { SHELF } from "@/content/stories/shelf";
import type { LessonPart } from "@/content/types";
import { GUIDED_HOURS, contentHours, formatHours } from "@/lib/course-utils";
import { getCourseSummaries, getCourses } from "@/lib/content";
import type { Pose } from "@/lib/mascot";
import { COURSE_PARTS } from "@/lib/part-marks";
import { PART_NAMES, SHORT } from "@/lib/part-text";
import { A1_TAKES, LEVEL_HOURS } from "@/lib/pitch";
import { realIndex } from "@/lib/real-index";
import { SETS_HREF, STORIES_HREF } from "@/lib/stories";

export const metadata: Metadata = {
  title: "Cách học tiếng Anh cho người mới: bắt đầu từ đâu? | Crouse English",
  description: "Nên học gì trước, học theo thứ tự nào và mỗi ngày học bao lâu: lộ trình từng bước từ bài kiểm tra trình độ, qua A1, đến C1.",
};

const LESSON_STEPS = [
  ["Bài giảng", "Đọc hết, nghe các câu ví dụ, chú ý phần “Lỗi hay gặp” và “Ghi nhớ” ở cuối."],
  ["Từ vựng", "Bấm nghe từng từ, nhìn trọng âm (âm tiết in đậm) và đọc to theo."],
  ["Hội thoại", "Nghe cả đoạn và trả lời câu hỏi, rồi đóng vai: máy nói một vai, bạn nói vai còn lại."],
  ["Đọc hiểu", "Đọc một lượt lấy ý chính, rồi mới làm câu hỏi. Bấm nghe từng đoạn để luyện cả nghe."],
  ["Bài tập", "14 câu đủ dạng, có giải thích ngay. Câu sai thì đọc kỹ lời giải thích."],
  ["Luyện nói", "Nghe mẫu, bấm nói và xem máy nghe được gì. Rồi nói tự do và so với bài mẫu."],
  ["Thực hành", "Viết đủ số từ yêu cầu rồi mới xem bài mẫu và tự chấm. Muốn được chấm, dán bài vào Write & Improve."],
];

const A1_PARTS = COURSE_PARTS["tieng-anh-a1"];

/** A lesson of A1, part by part. */
const A_LESSON: { step: string; part: LessonPart; what: string }[] = [
  { step: "Phần 1", part: "words", what: "Nghe và đọc to từng từ, rồi dùng ngay trong câu." },
  { step: "Phần 2", part: "talk", what: "Nghe một cuộc nói chuyện, rồi chọn câu đáp lại." },
  { step: "Phần 3", part: "hear", what: "Nghe một đoạn ngắn giọng người thật, trích từ VOA." },
  { step: "Phần 4", part: "read", what: "Đọc một bài ngắn, chạm vào từ chưa nhớ để xem nghĩa." },
  { step: "Phần 5", part: "own", what: "Tự nói, tự viết vài câu về mình, rồi so với bài mẫu." },
];

const FAQS = [
  ["Có nhất thiết học theo thứ tự không?", "Nên. Mỗi bài dùng ngữ pháp và từ của các bài trước. Bạn có thể mở bài bất kỳ để xem, nhưng hãy học lần lượt theo giáo trình."],
  ["Mình đã học tiếng Anh ở trường, có phải học lại từ A1?", "Không. Làm bài kiểm tra trình độ: hệ thống gợi ý cấp để bắt đầu. Nếu cấp đó quá dễ, làm thử bài kiểm tra cuối khóa của cấp đó; đạt từ 70% trở lên thì chuyển lên cấp trên."],
  ["Học trên điện thoại được không?", "Được. Tiến độ lưu trên trình duyệt đang dùng; đổi máy thì vào “Của tôi”, chọn “Mang tiến độ sang máy khác”. Phần luyện nói cần Chrome hoặc Edge để nhận giọng nói."],
];

const H2 = "text-balance font-display text-3xl font-extrabold leading-tight";

interface Stage {
  title: string;
  time: string;
  body: string[];
  href?: string;
  link?: string;
}

/** What it is called, and how long it takes. */
function StageHead({ title, time }: Pick<Stage, "title" | "time">) {
  return (
    <div>
      <h3 className="text-balance font-display text-xl font-bold leading-tight">{title}</h3>
      <p className="mt-0.5 font-semibold text-ink-soft">{time}</p>
    </div>
  );
}

/** What to do, and the way there. */
function StageBody({ body, href, link, className }: Pick<Stage, "body" | "href" | "link"> & { className: string }) {
  return (
    <div className={`max-w-2xl space-y-2 text-pretty text-lg ${className}`}>
      {body.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {href && (
        <Link href={href} className="-my-2 inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-tangerine-ink">
          {link}
        </Link>
      )}
    </div>
  );
}

/** A day of the week with what is studied on it. */
function WeekRow({ sign, day, name, what }: { sign: ReactNode; day: string; name: string; what: string }) {
  return (
    <li className="flex items-center gap-4 py-3.5">
      <div className="grid w-12 shrink-0 place-items-center">{sign}</div>
      <div className="grid min-w-0 flex-1 grid-cols-[auto_1fr] items-baseline gap-x-2 sm:grid-cols-[5.5rem_9.5rem_1fr] sm:gap-x-4">
        <p className="font-semibold text-ink-soft">{day}</p>
        <p className="font-display text-lg font-bold leading-tight">{name}</p>
        <p className="col-span-2 mt-0.5 text-pretty leading-snug sm:col-span-1 sm:mt-0">{what}</p>
      </div>
    </li>
  );
}

export default async function StartHerePage() {
  const courses = await getCourseSummaries();
  const passages = realIndex(await getCourses()).length;
  const pronunciation = courses.find((c) => c.goal === "phat-am");
  const path = courses.filter((c) => c.goal === "lo-trinh");

  const steps: Stage[] = [
    {
      title: "Kiểm tra trình độ",
      time: "5–20 phút",
      body: ["Câu hỏi đi dần từ A1 lên C1, tự dừng khi đã chắc trình độ rồi gợi ý cấp để bắt đầu. Mất gốc hoàn toàn thì bỏ qua bước này, vào thẳng A1."],
      href: "/kiem-tra-trinh-do",
      link: "Làm bài kiểm tra",
    },
    {
      title: "Học khóa đúng cấp, lần lượt từng bài",
      time: `khoảng ${LEVEL_HOURS} giờ mỗi cấp, cả từ mới và ôn`,
      body: [
        `Mỗi bài chia thành ${A1_PARTS.length} phần ngắn, mỗi phần khoảng ${SHORT}. A1 có: ${A1_PARTS.map((p) => PART_NAMES[p]).join(", ")}. Từ A2, ${PART_NAMES.drill} thay cho ${PART_NAMES.hear}, và phần cuối là viết một tin nhắn.`,
        `Càng lên cao, bài đọc và tin nhắn càng dài: ở B2 và C1, hai phần đó mất chừng 6–7 phút. Hôm nào rảnh, bạn mở thêm bài đầy đủ, khoảng 25–40 phút.`,
      ],
      href: "/khoa-hoc",
      link: "Xem các khóa học",
    },
    {
      title: "Ôn tập cuối mỗi chương",
      time: "15 phút",
      body: ["Cuối mỗi chương (4–6 bài) có một bài ôn tập tổng hợp. Làm để biết phần nào còn yếu trước khi sang chương mới."],
    },
    {
      title: "Kiểm tra cuối khóa và nhận chứng chỉ",
      time: "25 phút",
      body: ["Đề riêng, câu hỏi mới hoàn toàn. Đạt từ 70% là lên cấp tiếp theo. Học đầy đủ mọi bài của cấp nữa thì nhận chứng chỉ."],
      href: "/thi",
      link: "Xem các bài kiểm tra",
    },
  ];

  const beside: (Stage & { pose: Pose })[] = [
    {
      pose: "listen",
      title: "Luyện nghe người thật",
      time: "vài phút mỗi đoạn",
      body: [`${passages} đoạn ngắn người Mỹ nói chuyện thật, xếp theo cấp. Nghe trước, trả lời câu hỏi, rồi xem lời và nghĩa tiếng Việt. Chọn đoạn ở cấp bạn đang học.`],
      href: "/nghe",
      link: "Mở trang luyện nghe",
    },
    {
      pose: "read",
      title: "Đọc và nghe truyện",
      time: "khoảng 7–20 phút mỗi truyện",
      body: [`${SHELF.length} truyện từ A1 đến C1. Vừa nghe vừa đọc, chạm vào từ lạ để xem nghĩa, rồi kể lại bằng lời của mình. Học được vài bài, trang chủ sẽ tự mời bạn đọc truyện đầu tiên.`],
      href: STORIES_HREF,
      link: "Chọn một truyện",
    },
    {
      pose: "write",
      title: "Luyện dạng bài thi",
      time: "từ 10 phút mỗi bộ, làm dở thì lần sau làm tiếp",
      body: [`${EXAM_SETS.length} bộ từ A2 đến C1, mỗi bộ một dạng bài hay gặp trong đề thi. Xem cách làm trước, rồi làm thử và chấm ngay. Từ A2, trang chủ tự xen các bộ này vào giữa các bài.`],
      href: SETS_HREF,
      link: "Chọn một dạng bài",
    },
    {
      pose: "cards",
      title: "Từ vựng và tự học",
      time: "10–30 phút mỗi ngày",
      body: [`Từ trong kho được xen vào giữa các bài, mỗi lượt 8 từ. Có thêm thời gian thì chọn một chủ đề để học trước, và làm theo kế hoạch tự học ở trang từng khóa. Theo Cambridge English, cần khoảng ${GUIDED_HOURS.A2[0]}–${GUIDED_HOURS.A2[1]} giờ học để đạt A2 và ${GUIDED_HOURS.C1[0]}–${GUIDED_HOURS.C1[1]} giờ để đạt C1 (tính từ đầu), nên phần tự học rất quan trọng.`],
      href: "/tu-vung",
      link: "Mở kho từ vựng",
    },
    ...(pronunciation
      ? [{
          pose: "level-ipa" as const,
          title: pronunciation.title,
          time: `khoảng ${formatHours(contentHours(pronunciation))} giờ bài học`,
          body: ["Không bắt buộc. Học đọc phiên âm, âm cuối, trọng âm; hợp nhất khi bạn đã học một thời gian mà nói người nước ngoài khó nghe."],
          href: `/khoa-hoc/${pronunciation.slug}`,
          link: "Xem khóa phát âm",
        }]
      : []),
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-12 px-4 py-10 sm:space-y-14 sm:px-6 sm:py-16">
      <header>
        <h1 className="font-display text-4xl font-extrabold leading-tight sm:text-5xl">Cách học</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-soft">
          Cách nhanh nhất: một lượt luyện 5 phút ngay bên dưới. Sau đó là thứ tự học nên theo, từ ngày đầu tiên đến khi xong C1.
        </p>
      </header>

      <NextStep courses={courses}>
        <div className="max-w-xl">
          <LevelStart answers={answersOf(courses)} />
        </div>
      </NextStep>

      <section aria-labelledby="roadmap">
        <h2 id="roadmap" className={H2}>Lộ trình từng bước</h2>
        <ol className="mt-6">
          {steps.map((s, i) => (
            <li key={s.title} className="relative flex gap-4 pb-7">
              {i < steps.length - 1 && <span aria-hidden className="absolute bottom-1 left-[1.3rem] top-12 border-l-[3px] border-dashed border-ink/50" />}
              <span className="grid size-11 shrink-0 place-items-center rounded-full border-[2.5px] border-ink bg-sun font-display text-lg font-extrabold">{i + 1}</span>
              <div className="min-w-0 flex-1 pt-1.5">
                <StageHead {...s} />
                <StageBody {...s} className="mt-2" />
              </div>
            </li>
          ))}
        </ol>
        <p className="text-ink-soft">
          Thứ tự các cấp: {path.map((c) => c.level).join(" → ")}. Mỗi cấp có trang riêng với giáo trình, kho từ vựng và kế
          hoạch tự học.
        </p>
      </section>

      <section aria-labelledby="week">
        <h2 id="week" className={H2}>Một tuần học A1 trông thế nào?</h2>
        <p className="mt-3 text-lg text-ink-soft">
          Mỗi ngày ba lượt, khoảng 15 phút, thì chừng một tuần xong một bài. Một bài có năm phần; giữa các phần, trang chủ tự xen lượt từ mới và lượt ôn. Bạn không phải nhớ lịch, chỉ cần bấm nút chính.
        </p>
        <ul className="clay-soft mt-6 divide-y divide-ink/15 bg-card px-4 sm:px-6">
          {A_LESSON.map(({ step, part, what }) => (
            <WeekRow key={step} sign={<LessonIcon course="chung" lesson={part} className="size-12" />} day={step} name={PART_NAMES[part]} what={what} />
          ))}
          <WeekRow sign={<Mascot pose="cards" className="h-12" />} day="Xen giữa" name="8 từ mới" what="Từ hay gặp ngoài bài học. Từ nào biết rồi thì chạm để đổi từ khác." />
          <WeekRow sign={<Mascot pose="fist" className="h-12" />} day="Xen giữa" name="Ôn từ cũ" what="Hỏi lại những từ sắp quên, khi đã có đủ cho một lượt." />
          <WeekRow
            sign={<Mascot pose="book" className="h-12" />}
            day="Cuối tuần"
            name="Bài đầy đủ"
            what="Rảnh thì mở bài đầy đủ, khoảng 25 phút: giảng ngữ pháp, thêm bài tập. Hoặc vào Luyện nghe, nghe vài đoạn người Mỹ nói thật."
          />
        </ul>
        <div className="mt-5 space-y-2 text-pretty text-lg">
          <p>Ngày ba lượt thì {A1_TAKES.three} là xong A1; hai lượt thì {A1_TAKES.two}; một lượt thì {A1_TAKES.one}.</p>
          <p>Hôm nào bận, một lượt {SHORT} là đủ để giữ chuỗi ngày học.</p>
          <p>Từ A2 đến C1 học y như vậy, chỉ khác là phần 3 luyện câu. Mỗi cấp mất khoảng năm tháng nếu học ngày ba lượt, bảy đến tám tháng nếu hai lượt, và hơn một năm nếu chỉ một lượt, vì khi đó phần lớn là ôn từ cũ.</p>
        </div>
      </section>

      <section aria-labelledby="lesson-steps">
        <h2 id="lesson-steps" className={H2}>Học bài đầy đủ như thế nào</h2>
        <p className="mt-3 text-lg text-ink-soft">
          Bài đầy đủ có {LESSON_STEPS.length} bước, nên làm lần lượt. Tiến độ trong bài được lưu lại, nên bạn có thể dừng giữa chừng và học tiếp sau.
        </p>
        <ol className="clay-soft mt-6 grid gap-x-10 gap-y-5 bg-card p-5 sm:grid-cols-2 sm:p-7">
          {LESSON_STEPS.map(([title, body], i) => (
            <li key={title}>
              <p className="font-display text-lg font-bold">{i + 1}. {title}</p>
              <p className="mt-1">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="beside">
        <h2 id="beside" className={H2}>Có thêm thời&nbsp;gian thì học gì?</h2>
        <ul className="mt-6 space-y-4">
          {beside.map(({ pose, ...s }) => (
            <li key={s.title} className="clay grid grid-cols-[auto_1fr] items-center gap-x-4 p-5 sm:p-6">
              <div className="grid w-20 place-items-center">
                <Mascot pose={pose} className="h-20" />
              </div>
              <StageHead {...s} />
              <StageBody {...s} className="col-span-2 mt-3 sm:col-span-1 sm:col-start-2" />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="start-faq">
        <h2 id="start-faq" className={H2}>Câu hỏi của người mới</h2>
        <div className="mt-6 space-y-3">
          {FAQS.map(([q, a]) => (
            <FaqItem key={q} q={q} a={a} />
          ))}
        </div>
      </section>
    </div>
  );
}
