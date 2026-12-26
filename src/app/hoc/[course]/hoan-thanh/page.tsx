import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompletionView } from "@/components/completion-view";
import { getCourse, getCourses, summarizeCourse } from "@/lib/content";
import { headTitle } from "@/lib/site-map";

export async function generateStaticParams() {
  return (await getCourses()).filter((c) => c.status === "open").map((c) => ({ course: c.slug }));
}

/** A learner's own page: nothing on it for a stranger. */
export async function generateMetadata(props: PageProps<"/hoc/[course]/hoan-thanh">): Promise<Metadata> {
  const course = await getCourse((await props.params).course);
  return course ? { title: headTitle(`Chứng chỉ hoàn thành ${course.title}`, "Crouse English"), description: `Điều kiện nhận và chứng chỉ hoàn thành khóa ${course.title}.`, robots: { index: false } } : {};
}

export default async function CompletionPage(props: PageProps<"/hoc/[course]/hoan-thanh">) {
  const { course: slug } = await props.params;
  const course = await getCourse(slug);
  if (!course) notFound();
  return <CompletionView course={summarizeCourse(course)} />;
}
