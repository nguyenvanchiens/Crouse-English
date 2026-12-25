import Link from "next/link";
import { Zap } from "lucide-react";
import { LessonIcon } from "@/components/ui/lesson-icon";
import { scenePicture } from "@/content/pictures";
import type { Lesson } from "@/content/types";
import { SHORT } from "@/lib/part-text";
import { partLines } from "@/lib/pitch";

/** What a lesson is made of, shown on the first one of A1: its picture, its short sessions with what is in each, and the way into the first of them. */
export function FirstLesson({ lesson, href, className = "" }: { lesson: Lesson; href: string; className?: string }) {
  const picture = scenePicture(lesson.slug);
  return (
    <article className={`clay overflow-hidden bg-sun lg:grid lg:grid-cols-[1.2fr_1fr] ${className}`}>
      {picture && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={picture}
          alt=""
          width={800}
          height={450}
          loading="lazy"
          decoding="async"
          className="aspect-video w-full border-b-[2.5px] border-ink bg-sky-deep object-cover lg:h-full lg:border-b-0 lg:border-r-[2.5px]"
        />
      )}
      <div className="p-5 sm:p-7">
        <p className="font-semibold">Bài 1</p>
        <h3 className="text-balance font-display text-2xl font-extrabold leading-tight sm:text-3xl">{lesson.title}</h3>
        <ol className="mt-4 grid gap-3">
          {partLines(lesson).map(({ part, name, text }) => (
            <li key={part} className="flex items-center gap-3">
              {/* the drawn signs of the parts stand on the sheet that all courses share */}
              <LessonIcon course="chung" lesson={part} className="size-12 shrink-0" />
              <span className="min-w-0">
                <span className="block font-display text-lg font-bold leading-tight">{name}</span>
                <span lang={part === "words" ? "en" : undefined} className="block leading-snug">{text}</span>
              </span>
            </li>
          ))}
        </ol>
        <Link href={href} className="btn btn-primary mt-6 min-h-14 w-full px-4 min-[22rem]:text-lg">
          <Zap className="size-5 fill-sun" aria-hidden />
          Học thử phần 1 · {SHORT}
        </Link>
      </div>
    </article>
  );
}
