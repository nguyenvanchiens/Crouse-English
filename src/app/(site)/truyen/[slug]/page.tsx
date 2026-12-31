import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StoryView } from "@/components/stories/story-view";
import { storyOf } from "@/content/stories";
import { SHELF } from "@/content/stories/shelf";
import type { Story } from "@/content/stories/types";
import { sizeText, STORIES_HREF } from "@/lib/stories";
import { storyPage } from "@/lib/story-page";

export const dynamicParams = false;

export function generateStaticParams() {
  return SHELF.map(({ slug }) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/truyen/[slug]">): Promise<Metadata> {
  const { title, vi, level, lead } = storyOf((await props.params).slug);
  return { title: `${title} (${vi}) | Truyện tiếng Anh ${level}`, description: `${lead} Truyện tiếng Anh ${level} có tiếng đọc, dịch từng đoạn, chạm vào từ là thấy nghĩa.` };
}

/** Whose words and voice they are. */
function Credit({ source }: { source: Story["source"] }) {
  if (source.kind === "own") return <>Truyện do Crouse English viết, giọng đọc là giọng máy.</>;
  const link = "font-semibold underline underline-offset-4";
  return source.kind === "voa" ? (
    <>
      Lời kể và giọng đọc:{" "}
      <a href={source.url} className={link}>
        VOA Learning English
      </a>
      , đài Tiếng nói Hoa Kỳ{source.by ? `, kể lại truyện của ${source.by}` : ""}. Bản dịch và bài tập của Crouse English.
    </>
  ) : (
    <>
      Nguyên tác của {source.by}, nay thuộc về công chúng.{" "}
      <a href={source.url} className={link}>
        {source.reader ? `${source.reader} đọc cho LibriVox` : "Tình nguyện viên của LibriVox đọc"}
      </a>
      . Bản dịch và bài tập của Crouse English.
    </>
  );
}

export default async function StoryPage(props: PageProps<"/truyen/[slug]">) {
  const { slug } = await props.params;
  const story = storyOf(slug);
  const card = SHELF.find((s) => s.slug === slug)!;
  return (
    <div className="mx-auto max-w-3xl px-4 pb-14 pt-4 sm:px-6 sm:pt-10">
      <Link href={STORIES_HREF} className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-tangerine-deep">
        <ArrowLeft className="size-5" aria-hidden />
        Tất cả truyện
      </Link>
      <h1 lang="en" className="mt-1 font-display text-3xl font-extrabold leading-tight sm:text-4xl">{story.title}</h1>
      <p className="mt-1 text-lg font-semibold">
        {story.vi}
        {card.by ? `, ${card.by}` : ""}
      </p>
      <p className="text-ink-soft">
        Cấp {story.level}, {sizeText(card)}
      </p>
      <StoryView story={storyPage(story)} />
      <p className="mt-8 text-sm text-ink-soft">
        <Credit source={story.source} />
      </p>
    </div>
  );
}
