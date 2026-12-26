import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TopicIcon } from "@/components/course/topic-icon";
import { WordBank } from "@/components/word-bank";
import { getCourse, getCourses } from "@/lib/content";
import { flattenLessons } from "@/lib/course-utils";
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
  const n = course.wordBank.reduce((k, t) => k + t.words.length, 0);
  // A1 teaches some of them in the short parts of its lessons
  const someTaught = flattenLessons(course).some(({ lesson }) => lesson.extras?.length);
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <p className="font-semibold text-ink-soft">
        <Link href="/tu-vung" className="-my-2 inline-flex min-h-11 items-center underline underline-offset-4 hover:text-tangerine-deep">Kho từ vựng</Link> / {course.level}
      </p>
      <h1 className="mt-2 font-display text-4xl font-extrabold leading-tight sm:text-5xl">Từ vựng {course.level}</h1>
      <p className="mt-4 max-w-2xl text-lg text-ink-soft">
        {n} từ thêm cho khóa {course.title}, chia theo {course.wordBank.length} chủ đề.{" "}
        {someTaught
          ? "Một số từ được dạy trong phần nghe và phần đọc của bài; số còn lại hãy học song song với khóa."
          : "Đây là những từ không có trong bài học; hãy học song song với khóa."}
      </p>
      <WordBank courseSlug={course.slug} topics={course.wordBank} icons={Object.fromEntries(course.wordBank.map((t) => [t.id, <TopicIcon key={t.id} id={t.id} />]))} />
    </div>
  );
}
