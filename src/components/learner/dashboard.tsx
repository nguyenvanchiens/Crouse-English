"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronRight, Gamepad2, Layers, Star } from "lucide-react";
import { homePictures } from "@/content/pictures";
import type { Course } from "@/content/types";
import { QuestRow } from "@/components/practice/quest-row";
import { Reminder } from "@/components/practice/reminder";
import { bunchText, metLine } from "@/lib/bunch-text";
import { asksAnything } from "@/lib/due";
import { calledBy, learnedLine, partsNews, streakNote } from "@/lib/home-text";
import { keepFiles } from "@/lib/keep-files";
import { REVIEW_HREF } from "@/lib/learn-path";
import { BUNCH_HREF, nextStep, topicsHref, type NextStep } from "@/lib/next-step";
import { SHORT } from "@/lib/part-text";
import { progress } from "@/lib/progress";
import { balance } from "@/lib/points";
import { studySeconds, todayKey, type ProgressState } from "@/lib/progress-core";
import { questsFor } from "@/lib/quests";
import { warmReview } from "@/lib/review-data";
import type { ReviewIndex } from "@/lib/review-source";
import { addSeen, getSeen } from "@/lib/seen";
import { reviewText } from "@/lib/step-text";
import { useToday } from "@/lib/use-today";
import { LearnPathView } from "./learn-path-view";
import { FreezeOffer, HomeOffer } from "./offers";
import { BadgeShelf, DailyGoal, WeekChart } from "./progress-widgets";
import { RoadCard } from "./road-card";
import { RoadLine } from "./road-line";
import { Sentences } from "./sentences";
import { TodayCard } from "./today-card";

/** Whether the learner has done anything yet: a returning learner gets the dashboard instead of the pitch. */
export const isReturning = (s: ProgressState) =>
  Object.keys(s.lessons).length > 0 ||
  Object.keys(s.practiced).length > 0 ||
  s.enrolled.length > 0 ||
  Object.keys(s.study).length > 0 ||
  s.placement !== null ||
  s.points.earned > 0;

/**
 * Tells the day's card how much stands between the learner's name and the card (--above): its picture gives way to that,
 * so that its button stays on the first screen of a phone.
 */
function useAbove() {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const page = el?.closest("section");
    if (!el || !page) return;
    const watch = new ResizeObserver(() => page.style.setProperty("--above", `${el.offsetHeight}px`));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return ref;
}

/** The top of the page: who it greets, with their points where the site's header has no room for them, what their days of study come to, what still saves the chain, and on a phone how far they are on the way to C1. */
function Greeting({ courses, state, today }: { courses: Course[]; state: ProgressState; today: string }) {
  const { kept, text } = streakNote(state, today);
  const points = balance(state.points);
  const title = useRef<HTMLHeadingElement>(null);
  const above = useAbove();
  return (
    <div className="short:sm:grid short:sm:grid-cols-[minmax(0,1fr)_auto] short:sm:gap-x-6">
      <div className="flex min-h-11 items-center justify-between gap-3">
        {/* the hand waves where there is room for it: it wraps out of sight of the one line */}
        <h1 id="dash-title" ref={title} tabIndex={-1} className="focus-quiet flex h-[1.5em] min-w-0 flex-wrap items-center gap-x-2 overflow-hidden font-display text-[1.375rem] font-extrabold leading-[1.5] min-[22rem]:text-2xl sm:text-4xl short:text-2xl">
          <span className="max-w-full truncate">Chào {calledBy(state.learnerName)}!</span>
          <span aria-hidden>👋</span>
        </h1>
        {points > 0 && (
          <Link href="/doi-qua" className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border-2 border-ink bg-card px-3 font-display text-lg font-extrabold tabular-nums hover:bg-sun-soft sm:hidden">
            <Star className="size-5 fill-sun text-ink" aria-hidden />
            {points.toLocaleString("vi-VN")}
            <span className="sr-only"> điểm học, mở trang đổi quà</span>
          </Link>
        )}
      </div>
      <div ref={above} className="short:sm:contents">
        <p role="status" className="flex items-start gap-1.5 text-[0.9375rem] font-medium text-ink-soft sm:text-base short:sm:col-start-1">
          {kept && <Check className="mt-1 size-4 shrink-0 text-leaf" strokeWidth={3.5} aria-hidden />}
          <Sentences text={text} />
        </p>
        {/* beside the greeting on a phone held sideways, where a line more would push the day's button off the screen */}
        <FreezeOffer state={state} today={today} onBought={() => title.current?.focus({ preventScroll: true })} className="short:sm:col-start-2 short:sm:row-span-2 short:sm:row-start-1 short:sm:max-w-96 short:sm:self-center" />
        <RoadLine courses={courses} state={state} />
      </div>
    </div>
  );
}

/** What has been learned so far, close under the day's card, and the way to all of it; nothing before the first word. */
function Learned({ courses, state }: { courses: Course[]; state: ProgressState }) {
  const line = learnedLine(courses, state);
  if (line === null) return null;
  return (
    <Link href="/cua-toi" className="-mt-3 mb-3 flex min-h-11 w-fit items-center gap-1 px-1 text-[0.9375rem] font-bold tabular-nums hover:underline hover:underline-offset-4 sm:text-base">
      <span className="sr-only">Bạn đã học: </span>
      {line}
      <ChevronRight className="size-5 shrink-0" aria-hidden />
    </Link>
  );
}

const NEWS = "news";
/** What the lessons of a course have more of than when the learner last knew them, until they have read it. */
function News({ course, state }: { course: Course; state: ProgressState }) {
  // those of A1 got theirs first: read then, it is read
  const name = course.level === "A1" ? "lesson-parts" : `lesson-parts/${course.slug}`;
  const [read, setRead] = useState(() => getSeen(NEWS));
  const text = read.includes(name) ? null : partsNews(state, course);
  if (!text) return null;
  const close = () => {
    addSeen(NEWS, [name]);
    setRead([...read, name]);
  };
  return (
    <div className="clay-soft flex flex-wrap items-center justify-end gap-x-4 gap-y-2 p-4">
      <p className="min-w-56 flex-1">{text}</p>
      <button type="button" onClick={close} className="btn btn-ghost min-h-11 px-5 py-2 text-base">
        Đã hiểu
      </button>
    </div>
  );
}

function QuestCard({ state, today }: { state: ProgressState; today: string }) {
  const quests = questsFor(today, state.daily, studySeconds(state, today) / 60, state.dailyGoal);
  const left = quests.filter((q) => q.progress < q.target).length;
  return (
    <section aria-labelledby="quests-title" className="clay p-5 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="quests-title" className="font-display text-xl font-extrabold">Nhiệm vụ hôm nay</h2>
        <p className="text-sm font-semibold text-ink-soft">{left === 0 ? "Xong hết!" : `Còn ${left}`}</p>
      </div>
      <ul className="mt-4 space-y-3">
        {quests.map((q) => (
          <QuestRow key={q.id} q={q} />
        ))}
      </ul>
    </section>
  );
}

/** The review and a game, a tap away: the words due, unless the card above already offers them. */
function ShortTiles({ next }: { next: NextStep }) {
  const { course } = next.study;
  const due = asksAnything(next.review);
  const { bunch } = next;
  const { title, note } = reviewText(next.review);
  const tile = due
    ? { href: REVIEW_HREF, title, note: note ?? `Một lượt ${SHORT}, gồm cả từ của các bài cũ` }
    : bunch && !bunch.now
      ? { href: BUNCH_HREF, title: bunchText(bunch).title, note: metLine(bunch) }
      : { href: topicsHref(course), title: "Từ vựng theo chủ đề", note: "Hôm nay chưa có từ nào đến lượt ôn" };
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
      {!next.reviewFirst && (
        <Link href={tile.href} className="clay flex items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5">
          <Layers className="size-9 shrink-0 text-tangerine-deep" aria-hidden />
          <span>
            <span className="block font-display text-xl font-extrabold">{tile.title}</span>
            <span className="block text-ink-soft">{tile.note}</span>
          </span>
        </Link>
      )}
      <Link href={`/tro-choi/lo-trinh/${course.level.toLowerCase()}`} className="clay flex items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5">
        <Gamepad2 className="size-9 shrink-0 text-grape" aria-hidden />
        <span>
          <span className="block font-display text-xl font-extrabold">Chơi một lượt</span>
          <span className="block text-ink-soft">Khoảng 3 phút, vẫn tính vào mục tiêu</span>
        </span>
      </Link>
    </div>
  );
}

/**
 * The home page of a learner who has started, built like a learning app: the one thing to do now up front (old words
 * first when enough wait, else today's lesson), the road to C1, the day's quests and the course as a winding path, and
 * around them the goal, the review and a daily reminder. Phones get one column in that order, with the button of the one
 * thing to do on their first screen; wide screens put the path in the middle and the rest beside it.
 */
export function Dashboard({ courses, files, state }: { courses: Course[]; files: ReviewIndex; state: ProgressState }) {
  const today = useToday();
  // the old words the next session asks, fetched before it is opened
  const start = useRef(state);
  useEffect(() => void warmReview(files, start.current, todayKey()), [files]);
  // and the pictures of this screen, today's and those of the lesson after it
  useEffect(() => {
    const study = nextStep(courses, start.current, todayKey())?.study;
    if (study) keepFiles(homePictures(study.course, study.kind === "done" ? null : study.lesson.slug));
  }, [courses]);
  // a quest done but not paid (met another way than a session, a review or study time) pays when it shows
  useEffect(() => progress.payQuests(), []);
  const next = nextStep(courses, state, today);
  if (!next) return null;
  const { course } = next.study;
  const tiles = <ShortTiles next={next} />;

  return (
    <section aria-labelledby="dash-title" className="mx-auto max-w-6xl px-4 pb-16 pt-3 sm:px-6 sm:pt-6 lg:pt-8 short:pt-2">
      <Greeting courses={courses} state={state} today={today} />
      <div className="mt-3 grid items-start gap-6 sm:mt-5 short:mt-3 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-6">
          <TodayCard courses={courses} next={next} state={state} />
          <Learned courses={courses} state={state} />
          <RoadCard courses={courses} state={state} today={today} />
          <HomeOffer state={state} today={today} />
          <News course={course} state={state} />
          <div className="space-y-6 lg:hidden">
            <QuestCard state={state} today={today} />
            {tiles}
          </div>
          <LearnPathView key={course.slug} course={course} state={state} step={next.study} />
          <div className="grid gap-6 xl:grid-cols-2">
            <WeekChart state={state} today={today} />
            <BadgeShelf state={state} />
          </div>
        </div>
        <aside className="space-y-6" aria-label="Tiến độ của bạn">
          <div className="hidden space-y-6 lg:block">
            <QuestCard state={state} today={today} />
            {tiles}
          </div>
          <DailyGoal state={state} today={today} />
          <Reminder />
        </aside>
      </div>
    </section>
  );
}
