"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Check, Clock, Flame, Headphones, RotateCcw, Snowflake, Star, Target, Trophy } from "lucide-react";
import type { Course, Lesson, LessonPart } from "@/content/types";
import { PartStrip } from "@/components/learner/part-strip";
import { Mascot } from "@/components/ui/mascot";
import { wonBadges, type Badge } from "@/lib/badges";
import type { Bunch } from "@/lib/bunch";
import { bunchDone, learnWords, metLine } from "@/lib/bunch-text";
import { bonusLine, cardNote, chainText, doneSteps, hourText, inGoogle, isBehind, justPassed, ownLead, reviewTitle, weekMarks, type DayMark } from "@/lib/done-text";
import { dueMistakes, dueWords, lateOf, needsReview, waitingFor } from "@/lib/due";
import { lessonHref, lessonsOf, stepHref, studyStep, type StudyStep } from "@/lib/learn-path";
import { PART_POSE, resultPose, type Pose } from "@/lib/mascot";
import { BUNCH_HREF } from "@/lib/next-step";
import { comingText, grewLine, onlyRead, partEnd, partMarks } from "@/lib/part-text";
import type { PracticePack, SessionSummary } from "@/lib/practice";
import { progress, useProgress } from "@/lib/progress";
import { cardOf, lessonKey, studySeconds, suggestedGoal, todayKey, vocabKey, type ProgressState } from "@/lib/progress-core";
import { questsFor } from "@/lib/quests";
import type { Asking } from "@/lib/review-data";
import { answerReminder, nearestHour, remindHref, reminderAnswered } from "@/lib/reminder";
import { passLine, practiceLine, stepLink, testName, wordCount } from "@/lib/step-text";
import { addSeen, getSeen } from "@/lib/seen";
import { storyBefore, storyHref, storyLine } from "@/lib/stories";
import { tomorrowOf } from "@/lib/tomorrow";
import { dropSecondTap, TWICE_MS } from "@/lib/twice";
import type { Waiting, WordBook } from "@/lib/word-book";
import type { BunchRun } from "./practice-session";
import { QuestRow } from "./quest-row";
import { Confetti } from "./confetti";
import { GoalStep, RemindStep } from "./done-ask";
import { BadgeStep } from "./done-badges";
import { OwnWords } from "./done-own";

export interface DoneInfo {
  summary: SessionSummary;
  before: ProgressState;
  after: ProgressState;
  seconds: number;
  /** the learner's own sentences, as written in this session; none when nothing was */
  own?: string[];
}

/** A number counting up to its value (at once for reduced motion). */
function useCountUp(target: number, ms = 900): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setN(target));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setN(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return n;
}

function Stat({ label, tone, icon, children }: { label: string; tone: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className="practice-pop overflow-hidden rounded-2xl border-[2.5px] border-ink bg-card shadow-[0_4px_0_0_var(--color-ink)]">
      <dt className={`whitespace-nowrap py-1 text-center text-sm font-bold ${tone}`}>{label}</dt>
      <dd className="flex items-center justify-center gap-1 py-2.5 font-display text-xl font-extrabold tabular-nums min-[400px]:gap-1.5 min-[400px]:text-2xl short:py-1.5 short:text-xl">
        {icon}
        {children}
      </dd>
    </div>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** What a screen says first: in one line on the narrowest phone too. */
const HEADLINE = "font-display text-3xl font-extrabold leading-tight min-[360px]:text-4xl short:text-3xl";
/** The same when it counts words. */
const COUNTING = "font-display text-[1.75rem] font-extrabold leading-tight min-[360px]:text-3xl min-[400px]:text-4xl short:text-3xl";
/** The quiet ways on: two of them side by side on the narrowest phone too. */
const LINK = "min-h-11 py-2.5 text-[0.9375rem] font-semibold underline underline-offset-4 min-[360px]:text-base";
const MAIN = "btn btn-primary min-h-14 w-full text-lg sm:w-auto sm:min-w-56 short:min-h-12 short:w-auto";

/** The calf before the sun: a height, and the size of the disc. */
function Calf({ pose, height, sun, children }: { pose: Pose; height: string; sun: string; children?: ReactNode }) {
  return (
    <div className="practice-pop relative mx-auto w-fit">
      <span aria-hidden className={`absolute inset-x-1/2 bottom-0 -translate-x-1/2 rounded-full border-[3px] border-ink bg-sun shadow-[0_6px_0_0_var(--color-ink)] ${sun}`} />
      <Mascot pose={pose} className={`relative ${height}`} />
      {children}
    </div>
  );
}

/** What was practised, and what it is made of. */
interface DoneProps {
  /** the lesson; null after a review, and after new words */
  pack: PracticePack | null;
  /** the new words it was about */
  bunch?: BunchRun;
  /** the same in its course's outline */
  of: { course: Course; lesson: Lesson } | null;
  /** which of its parts it was */
  part: LessonPart | null;
  info: DoneInfo;
  book: WordBook;
  /** words still never asked */
  waiting: Waiting;
  /** the new words still to come */
  ahead: (ask: Asking) => Bunch | null;
  /** some old words did not load */
  missing: boolean;
  /** the next step, reviews aside */
  study: StudyStep | null;
}

/** Where the lesson stands after the session: what it still needs, or that it is now behind the learner. */
function LessonLine({ pack, info }: { pack: PracticePack; info: DoneInfo }) {
  const key = lessonKey(pack.course, pack.lesson);
  if (justPassed(info.before, info.after, pack)) return <p className="mx-auto mt-3 w-fit rounded-full border-2 border-ink bg-leaf px-4 py-1 font-display text-lg font-extrabold">Đã qua bài này!</p>;
  if (isBehind(info.after, pack)) return null;
  const keys = pack.review ? [] : pack.words.map((w) => vocabKey(pack.course, w.w));
  // a word met in another course under its own card counts, as it does for passing the lesson
  const met = keys.filter((k) => cardOf(info.after.srs, k) !== undefined).length;
  return <p className="mt-2 text-balance font-semibold">{practiceLine(info.after.practiced[key], met, keys.length)}</p>;
}

/** After a part of a lesson: its place among the five, and what it added to, over the course. */
function PartLines({ of: { course, lesson }, part, info, onAgain }: { of: { course: Course; lesson: Lesson }; part: LessonPart; info: DoneInfo; onAgain: () => void }) {
  const grew = grewLine(info.after, course, lesson, part);
  return (
    <>
      <PartStrip marks={partMarks(info.after, course, lesson, null)} lit={part} className="mt-4 short:mt-3" />
      {grew && <p className="mt-2.5 font-semibold">{grew}</p>}
      {onlyRead(info.after, course, lesson, part) && (
        <div className="mt-2.5">
          <p>Bạn chưa nghe hết đoạn này. Khi có tai nghe, nghe lại trọn đoạn nhé.</p>
          <button type="button" onClick={onAgain} className={`inline-flex items-center gap-2 ${LINK}`}>
            <Headphones className="size-5" aria-hidden />
            Nghe lại phần này
          </button>
        </div>
      )}
    </>
  );
}

/** How many words of the level the learner has met now. */
function BunchLine({ from, after }: BunchRun & { after: ProgressState }) {
  const more = from.words.filter((x) => x.course === from.course.slug && cardOf(after.srs, x.key) !== undefined).length;
  return <p className="mt-2 text-balance font-semibold">{metLine({ ...from, met: from.met + more })}.</p>;
}

/** Words listed on the result screen, at most: a review asks more than fit. */
const WORDS_SHOWN = 15;

function ResultStep({ pack, bunch, of, part, info, book, won, onAgain, children }: DoneProps & { won: Badge[]; onAgain: () => void; children: ReactNode }) {
  const gained = Math.max(0, info.after.points.earned - info.before.points.earned);
  const points = useCountUp(gained);
  const accuracy = useCountUp(info.summary.accuracy);
  const perfect = info.summary.scored > 0 && info.summary.firstTry === info.summary.scored;
  // the forgotten ones first
  const words = info.summary.words.map((w) => ({ ...w, word: book.get(w.key)?.w })).sort((a, b) => Number(a.ok) - Number(b.ok));
  const wrong = info.summary.exercises.filter((x) => !x.ok).length;
  const reviewed = !pack || pack.review;
  const done =
    of && part
      ? partEnd(info.before, info.after, of.course, of.lesson, part, perfect)
      : bunch
        ? { title: bunchDone(bunch.pick.fresh.length, bunch.pick.known.length, perfect), under: bunch.from.topic.title }
        : { title: reviewTitle(reviewed ? info.summary.words : [], perfect), under: pack?.title ?? "Ôn bài cũ" };
  const pose = resultPose(info.summary);
  const bonus = bonusLine(info.before, info.after);
  return (
    <div className="mx-auto w-full max-w-md text-center">
      <Confetti />
      <Calf pose={part && pose !== "fist" ? PART_POSE[part] : pose} height="h-40 pb-3 short:h-24 short:pb-2" sun="size-32 short:size-16">
        {perfect && (
          <span aria-hidden className="absolute -right-4 bottom-0 grid size-12 place-items-center rounded-full border-[2.5px] border-ink bg-card short:size-9">
            <Trophy className="size-6 fill-sun short:size-5" />
          </span>
        )}
      </Calf>
      <h1 className={`mt-5 short:mt-3 ${reviewed && !perfect ? COUNTING : HEADLINE}`}>{done.title}</h1>
      <p className="mt-1 text-balance text-lg leading-snug text-ink-soft">{done.under}</p>
      {pack && info.own && info.own.length > 0 && <OwnWords lead={ownLead(part, info.after.parts[lessonKey(pack.course, pack.lesson)] ?? [])} sentences={info.own} />}
      {bunch && <BunchLine {...bunch} after={info.after} />}
      {of && part && <PartLines of={of} part={part} info={info} onAgain={onAgain} />}
      {pack && !of?.lesson.parts && <LessonLine pack={pack} info={info} />}
      {won.length > 0 && (
        <p className="mt-2.5">
          Huy hiệu mới: <strong className="font-bold">{won.map((b) => b.name).join(", ")}</strong>
        </p>
      )}
      <dl className={`mt-6 grid ${info.summary.scored > 0 ? "grid-cols-3" : "grid-cols-2"} gap-2 min-[360px]:gap-3 short:mt-4`}>
        <Stat label="Điểm" tone="bg-sun" icon={<Star className="size-4 shrink-0 fill-sun text-ink min-[360px]:size-5" aria-hidden />}>+{points}</Stat>
        {/* where nothing was asked there is no score: what was said and written is not graded */}
        {info.summary.scored > 0 && (
          <Stat label="Chính xác" tone="bg-leaf-soft" icon={<Target className="size-4 shrink-0 text-leaf min-[360px]:size-5" aria-hidden />}>{accuracy}%</Stat>
        )}
        <Stat label="Thời gian" tone="bg-sky-deep" icon={<Clock className="size-4 shrink-0 text-grape min-[360px]:size-5" aria-hidden />}>{clock(info.seconds)}</Stat>
      </dl>
      {bonus && <p className="mt-3 text-balance font-semibold">{bonus}</p>}
      {words.length > 0 && (
        <div className="mt-6 short:mt-4">
          <p className="text-sm font-semibold text-ink-soft">{!reviewed || bunch ? "Từ vừa luyện" : perfect ? `Nhớ ${words.length}/${words.length} từ` : "Từ vừa ôn"}</p>
          <ul className="mt-2 flex flex-wrap justify-center gap-2">
            {words.slice(0, WORDS_SHOWN).map((w) => (
              <li key={w.key} lang="en" className={`flex items-center gap-1 rounded-full border-2 px-3 py-1 font-semibold ${w.ok ? "border-leaf bg-leaf-soft" : "border-tangerine-deep bg-tangerine-soft"}`}>
                {w.ok ? <Check className="size-4 text-leaf" strokeWidth={3} aria-label="nhớ" /> : <RotateCcw className="size-4 text-tangerine-deep" aria-label="ôn lại" />}
                {w.word}
              </li>
            ))}
            {words.length > WORDS_SHOWN && <li className="px-1 py-1 font-semibold text-ink-soft">và {words.length - WORDS_SHOWN} từ nữa</li>}
          </ul>
          {words.some((w) => !w.ok) && <p className="mt-2 text-sm text-ink-soft">Từ có dấu ↺ sẽ được hỏi lại vào ngày mai.</p>}
        </div>
      )}
      {wrong > 0 && <p className="mt-2 text-sm text-ink-soft">{wrong} câu làm sai sẽ được hỏi lại trong vài ngày tới.</p>}
      {children}
    </div>
  );
}

const WEEKDAY = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

/** What waits tomorrow, by name: a reason to come back that is about the lesson and its words, not only the number of days. */
function TomorrowCard({ pack, info, book, waiting, missing, study, ahead }: DoneProps) {
  const next = tomorrowOf({ state: info.after, book, study, pack, today: todayKey(), waiting, missing, ahead: (reviewFirst, waits) => study && ahead({ state: info.after, study, reviewFirst, waiting: waits }) });
  if (!next) return null;
  const list = (words: string[]) => (
    <strong lang="en" className="font-bold">{words.join(", ")}</strong>
  );
  const review = next.kind === "review";
  const on = next.next && comingText(next.next, review);
  // a title may end in a mark of its own: no full stop after it
  const lesson = on && (
    <p className="mt-1">
      {on.lead}: <strong className="font-bold">{on.title}</strong>
    </p>
  );
  return (
    <div className="mt-6 flex items-center gap-3 rounded-2xl border-[2.5px] border-ink bg-card p-4 text-left short:mt-3 short:p-3">
      <Mascot pose={!review && next.next?.part ? PART_POSE[next.next.part] : "book"} className="h-24 shrink-0 short:h-16" />
      <div className="min-w-0">
        <p className="font-display text-lg font-extrabold leading-tight">Mai có gì?</p>
        {next.kind === "test" && study?.kind === "test" && (
          <p className="mt-1">
            {testName(study.course)}. {passLine(study.course, study.opens)}.
          </p>
        )}
        {next.story && <p className="mt-1">{next.story}</p>}
        {next.kind === "lesson" && lesson}
        {next.again.length > 0 && (
          <p className="mt-1">
            Xem bạn còn nhớ {list(next.again)} không{review && next.more > 0 ? `, cùng ${wordCount(next.more)} khác` : ""}.
          </p>
        )}
        {next.mistakes > 0 && <p className="mt-1">Làm lại {next.mistakes} câu bạn từng làm sai.</p>}
        {next.fresh.length > 0 ? (
          <p className="mt-1">
            Học thêm từ mới: {list(next.fresh)}
            {next.added > 0 && ` và ${next.added} từ nữa`}.
          </p>
        ) : (
          next.added > 0 && <p className="mt-1">Học {next.added} từ mới.</p>
        )}
        {next.bunch ? (
          <p className="mt-1">
            {review ? "Rồi học" : "Học"} {next.bunch.count} từ mới: {list(next.bunch.words)}
            {next.bunch.count > next.bunch.words.length && "…"}
          </p>
        ) : (
          review && lesson
        )}
      </div>
    </div>
  );
}

/** How each of the last seven days is drawn, and read out. */
const DAY: Record<DayMark, { look: string; says: string }> = {
  studied: { look: "border-ink bg-tangerine", says: "đã học" },
  saved: { look: "border-ink bg-sky-deep", says: "thẻ đóng băng giữ chuỗi" },
  none: { look: "border-ink/20 bg-card", says: "chưa học" },
};

/** The days in a row, or, to who does not come every day, how many there have been; and the last seven of them. */
function StreakStep({ info, children }: { info: DoneInfo; children: ReactNode }) {
  const today = todayKey();
  const { chain, title, line } = chainText(info.after, today);
  const shown = useCountUp(chain ?? 0, 700);
  const note = cardNote(info.after, today);
  return (
    <div className="mx-auto w-full max-w-md text-center">
      {chain === null ? (
        <Calf pose="wave" height="h-36 pb-2.5 short:h-24 short:pb-2 sm:h-44" sun="size-28 short:size-16 sm:size-36" />
      ) : (
        <div className="flame-rise relative mx-auto size-36 short:size-28 sm:size-44">
          <Flame className="flame-flicker size-full fill-tangerine text-tangerine-deep drop-shadow-[0_6px_0_var(--color-ink)]" strokeWidth={1.5} aria-hidden />
          <span className="absolute inset-x-0 bottom-5 font-display text-5xl font-extrabold text-card [text-shadow:0_3px_0_var(--color-ink)] short:bottom-4 short:text-4xl sm:bottom-7 sm:text-6xl">{shown}</span>
        </div>
      )}
      <h1 className={`${chain === null ? "mt-4" : "mt-2"} ${HEADLINE}`}>{title}</h1>
      <p className="mt-1.5 text-balance text-lg leading-snug">{line}</p>
      <ol className="mx-auto mt-6 grid max-w-sm grid-cols-7 gap-2 short:mt-4" aria-label="Bảy ngày gần đây">
        {weekMarks(info.after, today).map(({ day, mark }) => {
          const [y, m, d] = day.split("-").map(Number);
          return (
            <li key={day} className="flex flex-col items-center gap-1">
              <span className="text-xs font-bold text-ink-soft">{WEEKDAY[new Date(y, m - 1, d).getDay()]}</span>
              <span
                role="img"
                aria-label={DAY[mark].says}
                className={`grid size-9 place-items-center rounded-full border-2 ${DAY[mark].look} ${day === today ? "practice-pop [animation-delay:500ms]" : ""}`}
              >
                {mark === "studied" && <Check className="size-5 text-card" strokeWidth={3.5} aria-hidden />}
                {mark === "saved" && <Snowflake className="size-5" aria-hidden />}
              </span>
            </li>
          );
        })}
      </ol>
      {note && (
        <div className="mt-4 flex items-center gap-3 rounded-2xl border-2 border-ink bg-sky-deep px-4 py-2.5 text-left short:mt-3">
          <Snowflake className="size-6 shrink-0" aria-hidden />
          <div className="min-w-0">
            <p className="text-balance font-semibold leading-snug">{note.text}</p>
            {note.offer && (
              <Link href="/doi-qua#shop-freeze" className="-mb-2.5 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
                Đổi thẻ
              </Link>
            )}
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

function QuestStep({ info, children }: { info: DoneInfo; children: ReactNode }) {
  const today = todayKey();
  // the live state: the goal may have just been picked
  const { state } = useProgress();
  const after = questsFor(today, state.daily, studySeconds(state, today) / 60, state.dailyGoal);
  const before = questsFor(today, info.before.daily, studySeconds(info.before, today) / 60, info.before.dailyGoal);
  const allDone = after.every((q) => q.progress >= q.target);
  return (
    <div className="mx-auto w-full max-w-md text-center">
      <h1 className={HEADLINE}>Nhiệm vụ hôm nay</h1>
      <p className="mt-1.5 text-balance leading-snug text-ink-soft sm:text-lg">{allDone ? "Xong hết rồi! Mai có nhiệm vụ mới." : "Mỗi nhiệm vụ xong được thưởng điểm."}</p>
      <ul className="mt-6 space-y-3 short:mt-4 short:space-y-2">
        {after.map((q) => (
          <QuestRow key={q.id} q={q} from={before.find((b) => b.id === q.id)?.progress} />
        ))}
      </ul>
      {children}
    </div>
  );
}

/**
 * The ways on from a lesson's session: home, which shows what comes first; and straight on to the lesson's next part,
 * or, when it has none, the session once more and what follows the lesson. When such a lesson was just passed (`talk`),
 * its conversation takes the place of the session once more: no short session has it.
 */
function AfterLesson({ pack, part, study, talk, onAgain }: { pack: PracticePack; part: LessonPart | null; study: StudyStep | null; talk: boolean; onAgain: () => void }) {
  const here = study?.kind === "lesson" && study.course.slug === pack.course && study.lesson.slug === pack.lesson ? study : null;
  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:justify-start short:justify-start">
        {here?.part && here.part !== part ? (
          <Link href={stepHref(here)} className={LINK}>
            {stepLink(here, pack)}
          </Link>
        ) : (
          <>
            {talk ? (
              <Link href={`${lessonHref(pack.course, pack.lesson)}?buoc=hoi-thoai`} className={LINK}>
                Nghe hội thoại của bài này
              </Link>
            ) : (
              <button type="button" onClick={onAgain} className={LINK}>
                Luyện thêm một lượt
              </button>
            )}
            {study && study.kind !== "done" && !here ? (
              <Link href={stepHref(study)} className={LINK}>
                {stepLink(study, pack)}
              </Link>
            ) : (
              !pack.review && (
                <Link href={lessonHref(pack.course, pack.lesson)} className={LINK}>
                  Học bài đầy đủ
                </Link>
              )
            )}
          </>
        )}
      </div>
      <Link href="/" className={MAIN}>
        Về trang học
      </Link>
    </>
  );
}

/** What follows a review or new words: the day's story if one is due, else the step on the path; null when none is left. */
function onFrom(study: StudyStep | null, state: ProgressState, left: number): { href: string; says: string } | null {
  const story = study && storyBefore(study, state, todayKey(), left);
  if (story) return { href: storyHref(story.slug), says: storyLine(story) };
  return study && study.kind !== "done" ? { href: stepHref(study), says: stepLink(study, null) } : null;
}

/** What is still to be asked once a session is over: the words due, those of full lessons never asked, how many in all and how many of them late, as needsReview counts them. */
function leftOver({ info, book, waiting }: DoneProps): { words: number; left: number; late: number } {
  const today = todayKey();
  const due = dueWords(info.after.srs, today, (k) => book.get(k) !== undefined);
  const words = due.length;
  const taught = waiting.taught.length;
  return { words: words + taught, left: waitingFor({ words, mistakes: dueMistakes(info.after.mistakes, today).length, taught, added: waiting.added.length }), late: lateOf(info.after, due, taught, today) };
}

/**
 * The ways on from a review: the lesson it was put before, or a second review while many words are left (see
 * needsReview). When some of them did not load only home can tell, which counts them without their files.
 */
function AfterReview({ onAgain, ...done }: DoneProps & { onAgain: () => void }) {
  const { info, missing, study, ahead } = done;
  const { words, left, late } = leftOver(done);
  const another = !missing && needsReview(left, info.after.reviews.run, late);
  const coming = !missing && study ? ahead({ state: info.after, study, reviewFirst: false, waiting: 0 }) : null;
  const on = coming?.now ? { href: BUNCH_HREF, says: learnWords(coming) } : missing ? null : onFrom(study, info.after, left);
  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:justify-start short:justify-start">
        {(another || on) && (
          <Link href="/" className={LINK}>
            Về trang học
          </Link>
        )}
        {another && on ? (
          <Link href={on.href} className={LINK}>
            {on.says}
          </Link>
        ) : (
          (left > 0 || !on) && (
            <button type="button" onClick={onAgain} className={LINK}>
              Ôn thêm một lượt
            </button>
          )
        )}
      </div>
      {another ? (
        <div className="flex flex-col gap-2 text-center sm:flex-row sm:items-center sm:gap-4 short:flex-row short:items-center short:gap-4">
          <p className="font-semibold short:text-sm">Còn {wordCount(words)} đang chờ ôn</p>
          <button type="button" onClick={onAgain} className={MAIN}>
            Ôn thêm một lượt
          </button>
        </div>
      ) : on ? (
        <Link href={on.href} className={MAIN}>
          {on.says}
        </Link>
      ) : (
        <Link href="/" className={MAIN}>
          Về trang học
        </Link>
      )}
    </>
  );
}

/** The ways on from new words: the lesson they were put before, or, with every level passed, more of them. */
function AfterBunch({ onAgain, ...done }: DoneProps & { onAgain: () => void }) {
  const { info, study, ahead } = done;
  const more = study && ahead({ state: info.after, study, reviewFirst: false, waiting: 0 });
  const on = onFrom(study, info.after, leftOver(done).left);
  const again = more && (
    <button type="button" onClick={onAgain} className={on ? LINK : MAIN}>
      {learnWords(more).replace("Học", "Học thêm")}
    </button>
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:justify-start short:justify-start">
        {(on || more) && (
          <Link href="/" className={LINK}>
            Về trang học
          </Link>
        )}
        {on && again}
      </div>
      {on ? (
        <Link href={on.href} className={MAIN}>
          {on.says}
        </Link>
      ) : (
        (again ?? (
          <Link href="/" className={MAIN}>
            Về trang học
          </Link>
        ))
      )}
    </>
  );
}

/** Under which name lib/seen keeps the badges told of. */
const BADGES = "badges";
/**
 * After a session, one screen at a time (see doneSteps). Each has its button in the same place as the session's, under
 * the thumb, and the last one the ways out. What waits tomorrow is told once: with the days, or else at the end.
 */
export function SessionDone({ courses, onAgain, ...shown }: Omit<DoneProps, "study" | "of"> & { courses: Course[]; onAgain: () => void }) {
  const { pack, part, info } = shown;
  const course = pack && courses.find((c) => c.slug === pack.course);
  const lesson = course && lessonsOf(course).find((l) => l.slug === pack.lesson);
  const props: DoneProps = { ...shown, of: lesson ? { course, lesson } : null, study: studyStep(courses, info.after) };
  const [now] = useState(() => new Date());
  const [won] = useState(() => wonBadges(info.before, info.after, getSeen(BADGES)));
  const [steps] = useState(() => doneSteps({ before: info.before, after: info.after, today: todayKey(now), userAgent: navigator.userAgent, answered: reminderAnswered(), badge: won.length > 0 }));
  const [at, setAt] = useState(0);
  const [hour, setHour] = useState(() => nearestHour(now));
  const [goal, setGoal] = useState(() => suggestedGoal(info.after));
  const step = steps[at];
  const headingRef = useRef<HTMLDivElement>(null);
  const cameAt = useRef(0);
  // with the screen itself: a tap could come before a later effect
  useLayoutEffect(() => {
    cameAt.current = performance.now();
  }, [at]);
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [at]);
  const showsBadges = step === (steps.includes("badges") ? "badges" : "result");
  useEffect(() => {
    if (showsBadges && won.length > 0) addSeen(BADGES, won.map((b) => b.id));
  }, [showsBadges, won]);

  const next = () => setAt(at + 1);
  /** A tap in the footer, before its button gets it. */
  const beforeTap = (e: MouseEvent) => {
    // by when it was made: a busy phone hands it on late
    if (e.timeStamp - cameAt.current < TWICE_MS) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // the next page has a button in the same place
    if ((e.target as Element).closest("a")) dropSecondTap(e.timeStamp);
    // whatever is tapped below the goal sets it: the next screen's button, or a way out
    if (step === "goal" && (e.target as Element).closest("a, button")) progress.setDailyGoal(goal);
  };

  const told = steps.find((s) => s === "streak") ?? steps.find((s) => s === "quests") ?? "result";
  const tomorrow = step === told && <TomorrowCard {...props} />;
  const talk = pack !== null && !pack.review && !lesson?.parts && justPassed(info.before, info.after, pack);
  const google = inGoogle(navigator.userAgent, navigator.maxTouchPoints);

  return (
    <div className="learning flex h-dvh flex-col bg-sky">
      <main className="flex-1 overflow-y-auto">
        <div ref={headingRef} tabIndex={-1} key={step} className="practice-in focus-quiet px-4 pb-8 pt-10 sm:px-6 sm:pt-16 short:pt-4">
          {step === "result" && <ResultStep {...props} won={showsBadges ? won : []} onAgain={onAgain}>{tomorrow}</ResultStep>}
          {step === "streak" && <StreakStep info={info}>{tomorrow}</StreakStep>}
          {step === "badges" && <BadgeStep won={won} state={info.after} />}
          {step === "remind" && <RemindStep now={now} value={hour} onChange={setHour} />}
          {step === "goal" && <GoalStep value={goal} onChange={setGoal} />}
          {step === "quests" && <QuestStep info={info}>{tomorrow}</QuestStep>}
        </div>
      </main>
      <footer className="shrink-0 border-t-2 border-ink/15 bg-card pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 short:pb-2 short:pt-2">
        <div onClickCapture={beforeTap} className="mx-auto flex w-full max-w-4xl flex-col-reverse gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 short:flex-row short:items-center short:justify-between">
          {at === steps.length - 1 ? (
            props.bunch ? (
              <AfterBunch {...props} onAgain={onAgain} />
            ) : pack ? (
              <AfterLesson pack={pack} part={part} study={props.study} talk={talk} onAgain={onAgain} />
            ) : (
              <AfterReview {...props} onAgain={onAgain} />
            )
          ) : step === "remind" ? (
            <>
              <button type="button" onClick={next} className={LINK}>
                Để sau
              </button>
              <a
                href={remindHref(hour, { android: google, origin: window.location.origin, now })}
                {...(google && { target: "_blank", rel: "noopener noreferrer" })}
                onClick={() => {
                  answerReminder();
                  // the link's own work comes first: this screen, and the link with it, is gone after
                  setTimeout(next);
                }}
                className={MAIN}
              >
                Nhắc tôi lúc {hourText(hour)}
              </a>
            </>
          ) : (
            <button type="button" onClick={next} className={`${MAIN} sm:ml-auto short:ml-auto`}>
              {step === "goal" ? "Đặt mục tiêu" : "Tiếp tục"}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
