import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LessonShell } from "@/components/lesson/lesson-shell";
import { aroundLesson, getAllLessonParams, getCourses, getLesson, openOutlines } from "@/lib/content";
import { lessonScenes } from "@/lib/lesson-scenes";
import { lessonMeta } from "@/lib/site-map";

export async function generateStaticParams() {
  return getAllLessonParams();
}

export async function generateMetadata(props: PageProps<"/hoc/[course]/[lesson]">): Promise<Metadata> {
  const { course, lesson } = await props.params;
  const ctx = await getLesson(course, lesson);
  return ctx ? lessonMeta(ctx.course, ctx.module, ctx.lesson) : {};
}

export default async function LessonPage(props: PageProps<"/hoc/[course]/[lesson]">) {
  const { course, lesson } = await props.params;
  const ctx = await getLesson(course, lesson);
  if (!ctx) notFound();
  return <LessonShell key={`${ctx.course.slug}/${ctx.lesson.slug}`} ctx={aroundLesson(ctx)} courses={ctx.lesson.final ? openOutlines(await getCourses()) : undefined} scenes={lessonScenes(ctx.course, ctx.lesson)} />;
}
