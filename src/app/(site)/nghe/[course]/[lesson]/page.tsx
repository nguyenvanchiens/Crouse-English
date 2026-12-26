import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RealPassagePlayer } from "@/components/listening/real-passage";
import { getCourses, getLesson } from "@/lib/content";
import { lessonScenes } from "@/lib/lesson-scenes";
import { realIndex } from "@/lib/real-index";
import { realHref } from "@/lib/real-list";
import { takenFrom } from "@/lib/scene-credit";

export async function generateStaticParams() {
  return realIndex(await getCourses()).map((e) => ({ course: e.courseSlug, lesson: e.lessonSlug }));
}

async function load(courseSlug: string, lessonSlug: string) {
  const ctx = await getLesson(courseSlug, lessonSlug);
  const hear = ctx && lessonScenes(ctx.course, ctx.lesson)?.hear;
  return hear ? { ctx, hear } : null;
}

export async function generateMetadata(props: PageProps<"/nghe/[course]/[lesson]">): Promise<Metadata> {
  const { course, lesson } = await props.params;
  const found = await load(course, lesson);
  if (!found) return {};
  const { title, context } = found.hear.scene;
  return { title: `${title} | Luyện nghe tiếng Anh ${found.ctx.course.level}`, description: `${context} Nghe người Mỹ nói thật, trả lời câu hỏi, rồi xem lời và nghĩa tiếng Việt.` };
}

export default async function RealPassagePage(props: PageProps<"/nghe/[course]/[lesson]">) {
  const { course, lesson } = await props.params;
  const found = await load(course, lesson);
  if (!found) notFound();
  const { ctx, hear } = found;
  const entries = realIndex(await getCourses());
  const next = entries[entries.findIndex((e) => e.courseSlug === ctx.course.slug && e.lessonSlug === ctx.lesson.slug) + 1];
  return (
    <div className="mx-auto max-w-3xl px-4 pb-14 pt-4 sm:px-6 sm:pt-10">
      <Link href="/nghe" className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-tangerine-deep">
        <ArrowLeft className="size-5" aria-hidden />
        Nghe người thật
      </Link>
      <article className="clay mt-2 p-4 sm:p-8">
        <h1 className="font-display text-3xl font-extrabold leading-tight">{hear.scene.title}</h1>
        <p className="mt-2 text-lg text-ink-soft">{hear.scene.context}</p>
        <RealPassagePlayer key={`${ctx.course.slug}/${ctx.lesson.slug}`} courseSlug={ctx.course.slug} lessonSlug={ctx.lesson.slug} heard={{ scene: hear.scene, about: hear.about }} questions={hear.questions} />
        <p className="mt-4 text-sm text-ink-soft">{takenFrom(hear.scene)}</p>
      </article>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {next && (
          <Link href={realHref(next)} className="btn btn-primary text-balance text-center">
            Nghe đoạn tiếp: {next.title}
          </Link>
        )}
        <Link href={`/hoc/${ctx.course.slug}/${ctx.lesson.slug}`} className="btn btn-ghost text-balance text-center">
          Học bài {ctx.course.level}: {ctx.lesson.title}
        </Link>
      </div>
    </div>
  );
}
