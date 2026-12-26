import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { FaqItem } from "@/components/ui/faq-item";
import { Mascot } from "@/components/ui/mascot";
import { CourseTitle } from "@/components/course/course-title";
import { EnrollPanel } from "@/components/course/enroll-panel";
import { GOAL_META, LEVEL_LABEL } from "@/components/course/goal-meta";
import { LessonPartsNote } from "@/components/course/lesson-parts-note";
import { Syllabus } from "@/components/course/syllabus";
import { MockExam } from "@/components/lesson/level-gaps";
import { COURSE_LINES } from "@/content/course-lines";
import { getCourse, getCourses, outlineCourse } from "@/lib/content";
import { GUIDED_HOURS, contentHours, flattenLessons, formatHours } from "@/lib/course-utils";
import { AI_TALK, askToTalk } from "@/lib/ask-ai";
import { LEVEL_HOURS } from "@/lib/pitch";
import { AskAi } from "@/components/ask-ai";
import { levelPose } from "@/lib/mascot";
import { partsOf } from "@/lib/part-marks";
import { realIndex } from "@/lib/real-index";
import type { StudyResource } from "@/content/types";
import Link from "next/link";

const RESOURCE_KIND: Record<StudyResource["kind"], string> = { listening: "Nghe", reading: "Đọc", speaking: "Nói", writing: "Viết", vocab: "Từ vựng" };

export async function generateStaticParams() {
  return (await getCourses()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata(props: PageProps<"/khoa-hoc/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const course = await getCourse(slug);
  return course ? { title: `${course.title} | Crouse English`, description: course.summary, ...(course.status === "soon" ? { robots: { index: false } } : {}) } : {};
}

export default async function CoursePage(props: PageProps<"/khoa-hoc/[slug]">) {
  const { slug } = await props.params;
  const course = await getCourse(slug);
  if (!course) notFound();
  const meta = GOAL_META[course.goal];
  const pose = levelPose(course);
  const inParts = flattenLessons(course).find((x) => x.lesson.parts);
  const passages = realIndex([course]).length;
  // these two run in the browser, and need no more than the outline: with the whole course the page weighed 700 KB
  const outline = outlineCourse(course);

  return (
    <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-6 px-4 pb-14 pt-6 sm:gap-y-10 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <header>
        <p className="flex flex-wrap gap-2 text-[0.8125rem] font-semibold min-[22rem]:text-sm">
          <span className={`rounded-full border-2 border-ink px-2.5 py-1 min-[22rem]:px-3 ${meta.tone}`}>{meta.label}</span>
          <span className="rounded-full border-2 border-ink bg-card px-2.5 py-1 min-[22rem]:px-3">
            Trình độ {course.level}, {LEVEL_LABEL[course.level].toLowerCase()}
          </span>
          {course.status === "soon" && (
            <span className="rounded-full border-2 border-ink bg-sun px-2.5 py-1 min-[22rem]:px-3">Sắp ra mắt</span>
          )}
        </p>
        <div className="mt-4 flex items-center justify-between gap-3 sm:mt-5 sm:gap-6">
          <h1 className="min-w-0 text-balance font-display text-[2rem] font-extrabold leading-[1.1] sm:text-5xl">
            <CourseTitle title={course.title} />
          </h1>
          {pose && <Mascot pose={pose} className="h-24 shrink-0 sm:h-36" />}
        </div>
        <p className="mt-3 text-pretty text-ink-soft sm:hidden">{COURSE_LINES[slug]}</p>
        <p className="mt-5 hidden max-w-2xl text-lg text-ink-soft sm:block">{course.summary}</p>
      </header>

      <aside className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="lg:sticky lg:top-24">
          <EnrollPanel course={outline} />
        </div>
      </aside>

      <div className="space-y-16 max-sm:pt-4">
        <section aria-labelledby="outcomes">
          <h2 id="outcomes" className="font-display text-3xl font-extrabold">Học xong bạn làm được</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {course.outcomes.map((o) => (
              <li key={o} className="clay-soft flex items-start gap-3 px-4 py-3 font-medium">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-leaf-soft"><Check className="size-4 text-leaf" strokeWidth={3} aria-hidden /></span>
                {o}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="audience">
          <h2 id="audience" className="font-display text-3xl font-extrabold">Khóa học dành cho</h2>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-lg">
            {course.audience.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </section>

        <section aria-labelledby="syllabus">
          <h2 id="syllabus" className="font-display text-3xl font-extrabold">Giáo trình</h2>
          <div className="mt-6 space-y-4">
            {inParts && <LessonPartsNote level={course.level} parts={partsOf(inParts.lesson)} />}
            <Syllabus course={outline} />
            <MockExam course={course} />
          </div>
        </section>

        {course.wordBank?.length ? (
          <section aria-labelledby="word-bank" className="clay p-6 sm:p-8">
            <h2 id="word-bank" className="font-display text-3xl font-extrabold">Kho từ vựng {course.level}</h2>
            <p className="mt-3 text-lg">
              Ngoài từ trong bài, khóa có thêm <strong>{course.wordBank.reduce((n, t) => n + t.words.length, 0)} từ</strong> chia theo{" "}
              {course.wordBank.length} chủ đề. Chúng được xen vào giữa các bài, mỗi lượt 8 từ, nên bạn không phải tự nhớ để học.
            </p>
            <Link href={`/tu-vung/${course.slug}`} className="btn btn-primary mt-5">Mở kho từ vựng</Link>
          </section>
        ) : null}

        {course.selfStudy && (
          <section id="tu-hoc" aria-labelledby="self-study" className="scroll-mt-24">
            <h2 id="self-study" className="font-display text-3xl font-extrabold">Kế hoạch tự học ngoài khóa</h2>
            <p className="mt-3 max-w-2xl text-lg text-ink-soft">
              {course.goal === "lo-trinh" ? `Học trên trang, cả từ mới và ôn, mất khoảng ${LEVEL_HOURS} giờ.` : `Bài học của khóa khoảng ${formatHours(contentHours(course))} giờ.`} Để thật sự đạt {course.level}, Cambridge English ước tính cần
              khoảng {GUIDED_HOURS[course.level][0]}–{GUIDED_HOURS[course.level][1]} giờ học và luyện tập tính từ đầu, nên hãy dành thêm
              khoảng <strong className="text-ink">{course.selfStudy.weeklyHours} giờ mỗi tuần</strong> cho việc nghe, đọc, nói và viết thật.
            </p>
            <h3 className="mt-6 font-display text-xl font-bold">Một tuần gợi ý</h3>
            <ul className="mt-3 list-disc space-y-2 pl-6 text-lg">
              {course.selfStudy.routine.map((r) => <li key={r}>{r}</li>)}
            </ul>
            {course.goal === "lo-trinh" && (
              <div className="mt-6 max-w-2xl">
                <AskAi {...AI_TALK} text={askToTalk(course.level)} />
              </div>
            )}
            <h3 className="mt-6 font-display text-xl font-bold">Tài liệu miễn phí nên dùng</h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {passages > 0 && (
                <li className="sm:col-span-2">
                  <Link href="/nghe" className="clay-soft group flex h-full flex-col bg-sun-soft p-4 hover:bg-sun">
                    <span className="flex items-start justify-between gap-3">
                      <span className="font-display text-lg font-bold leading-snug underline-offset-4 group-hover:underline">Luyện nghe ngay trên Crouse English</span>
                      <ArrowRight className="mt-1 size-4 shrink-0" aria-hidden />
                    </span>
                    <span className="mt-1 w-fit rounded-full bg-card px-2 py-0.5 text-sm font-semibold">{RESOURCE_KIND.listening}</span>
                    <span className="mt-2">{passages} đoạn ngắn người Mỹ nói thật ở cấp {course.level}: nghe trước, trả lời câu hỏi, rồi xem lời và nghĩa tiếng Việt. Nên nghe hết ở đây rồi mới sang các trang dưới.</span>
                  </Link>
                </li>
              )}
              {course.selfStudy.resources.map((r) => (
                <li key={r.url}>
                  {/* the whole card is the link: an easy target on a phone */}
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="clay-soft group flex h-full flex-col p-4 hover:bg-sun-soft">
                    <span className="flex items-start justify-between gap-3">
                      <span className="font-display text-lg font-bold leading-snug underline-offset-4 group-hover:underline">{r.name}</span>
                      <ExternalLink className="mt-1 size-4 shrink-0 text-ink-soft" aria-hidden />
                    </span>
                    <span className="mt-1 w-fit rounded-full bg-sky px-2 py-0.5 text-sm font-semibold">{RESOURCE_KIND[r.kind]}</span>
                    <span className="mt-2 text-ink-soft">{r.how}</span>
                    <span className="sr-only"> (mở trang mới)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="faq">
          <h2 id="faq" className="font-display text-3xl font-extrabold">Câu hỏi thường gặp</h2>
          <div className="mt-6 space-y-3">
            {course.faqs.map((f) => (
              <FaqItem key={f.q} q={f.q} a={f.a} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
