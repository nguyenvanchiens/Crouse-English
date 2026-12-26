import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TopicActions } from "@/components/topic-actions";
import { WordTable } from "@/components/word-table";
import { exampleMeaning } from "@/content/meanings";
import { inOrder } from "@/content/wordbanks/order";
import { getCourse, getCourses, outlineCourse } from "@/lib/content";
import { topicHref } from "@/lib/next-step";
import { topicMeta } from "@/lib/site-map";

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getCourses()).flatMap((c) => (c.wordBank ?? []).map((t) => ({ course: c.slug, topic: t.id })));
}

/** The topic, and the ones before and after it in the order they are learned. */
async function find(params: Promise<{ course: string; topic: string }>) {
  const { course: slug, topic: id } = await params;
  const course = await getCourse(slug);
  const topics = course ? inOrder(course) : [];
  const at = topics.findIndex((t) => t.id === id);
  return course && at >= 0 ? { course, topic: topics[at], before: topics[at - 1], after: topics[at + 1] } : null;
}

export async function generateMetadata(props: PageProps<"/tu-vung/[course]/[topic]">): Promise<Metadata> {
  const found = await find(props.params);
  return found ? topicMeta(found.course, found.topic) : {};
}

/** One topic of a level's words, whole: heard, with their meaning and an example, and the way to learn them. */
export default async function TopicPage(props: PageProps<"/tu-vung/[course]/[topic]">) {
  const found = await find(props.params);
  if (!found) notFound();
  const { course, topic, before, after } = found;
  const words = topic.words.map(({ word, ipa, meaning, example }) => ({ word, ipa, meaning, example, exampleVi: exampleMeaning(example) }));
  const link = "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-tangerine-deep";
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
      <p className="font-semibold text-ink-soft">
        <Link href="/tu-vung" className={`-my-2 ${link}`}>Kho từ vựng</Link> / <Link href={`/tu-vung/${course.slug}`} className={`-my-2 ${link}`}>{course.level}</Link>
      </p>
      <h1 className="mt-2 text-balance font-display text-3xl font-extrabold leading-tight sm:text-5xl">{topic.title}</h1>
      <p className="mt-3 text-lg text-ink-soft">{topic.words.length} từ tiếng Anh {course.level}. Chạm vào từ để nghe.</p>
      <TopicActions course={outlineCourse(course)} topic={{ id: topic.id, title: topic.title, words: topic.words.map((w) => w.word) }} />
      <section aria-label="Các từ của chủ đề" className="clay-soft mt-6 px-4 py-2 sm:px-6 sm:py-4">
        <WordTable words={words} />
      </section>
      <nav aria-label="Chủ đề khác" className="mt-6 flex flex-wrap justify-between gap-x-6 gap-y-1 font-semibold">
        {before ? <Link href={topicHref(course.slug, before.id)} className={link}>Trước: {before.title}</Link> : <span />}
        {after && <Link href={topicHref(course.slug, after.id)} className={link}>Tiếp: {after.title}</Link>}
      </nav>
    </div>
  );
}
