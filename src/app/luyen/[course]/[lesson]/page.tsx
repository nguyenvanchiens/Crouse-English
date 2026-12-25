import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PracticeSession, Preparing } from "@/components/practice/practice-session";
import { flattenLessons } from "@/lib/course-utils";
import { getCourse, getCourses, openOutlines } from "@/lib/content";
import { buildPack, hasPractice, practiceParams } from "@/lib/practice-pack";
import { reviewFiles } from "@/lib/review-source";

export async function generateStaticParams() {
  return practiceParams(await getCourses());
}

export async function generateMetadata(props: PageProps<"/luyen/[course]/[lesson]">): Promise<Metadata> {
  const { course, lesson } = await props.params;
  const c = await getCourse(course);
  const l = c && flattenLessons(c).find((x) => x.lesson.slug === lesson)?.lesson;
  // a practice screen repeats its lesson's content: the lesson page is the one to find
  return c && l && hasPractice(c, l) ? { title: `Luyện nhanh: ${l.title} | ${c.title}`, robots: { index: false } } : {};
}

export default async function PracticePage(props: PageProps<"/luyen/[course]/[lesson]">) {
  const { course, lesson } = await props.params;
  const courses = await getCourses();
  const c = courses.find((x) => x.slug === course);
  const pack = c ? buildPack(c, lesson, courses) : null;
  if (!pack) notFound();
  // which part of the lesson is in the address, read in the browser
  return (
    <Suspense fallback={<Preparing />}>
      <PracticeSession pack={pack} files={reviewFiles(courses).index} courses={openOutlines(courses)} />
    </Suspense>
  );
}
