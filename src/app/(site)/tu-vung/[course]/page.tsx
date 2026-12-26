import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TopicIcon } from "@/components/course/topic-icon";
import { WordBank } from "@/components/word-bank";
import { getCourse, getCourses, summarizeCourse } from "@/lib/content";
import { reviewFiles } from "@/lib/review-source";
import { wordBankLine } from "@/lib/site-map";

export async function generateStaticParams() {
  return (await getCourses()).filter((c) => c.wordBank?.length).map((c) => ({ course: c.slug }));
}

export async function generateMetadata(props: PageProps<"/tu-vung/[course]">): Promise<Metadata> {
  const { course: slug } = await props.params;
  const course = await getCourse(slug);
  return course ? { title: `Từ vựng ${course.level} theo chủ đề | Crouse English`, description: wordBankLine(course) } : {};
}

export default async function CourseWordBankPage(props: PageProps<"/tu-vung/[course]">) {
  const { course: slug } = await props.params;
  const course = await getCourse(slug);
  if (!course?.wordBank?.length) notFound();
  // the topics' words are spelled for it, to count those met; nothing of the lessons
  const spelled = { ...summarizeCourse(course), modules: [], outcomes: [], audience: [] };
  const n = course.wordBank.reduce((k, t) => k + t.words.length, 0);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <p className="font-semibold text-ink-soft">
        <Link href="/tu-vung" className="-my-2 inline-flex min-h-11 items-center underline underline-offset-4 hover:text-tangerine-deep">Kho từ vựng</Link> / {course.level}
      </p>
      <h1 className="mt-2 font-display text-4xl font-extrabold leading-tight sm:text-5xl">Từ vựng {course.level}</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        {n} từ, {course.wordBank.length} chủ đề. Cứ học theo nút chính ở trang học là gặp đủ; muốn học trước thì chọn một chủ đề.
      </p>
      <WordBank course={spelled} words={reviewFiles(await getCourses()).index[course.slug].words} icons={Object.fromEntries(course.wordBank.map((t) => [t.id, <TopicIcon key={t.id} id={t.id} />]))} />
    </div>
  );
}
