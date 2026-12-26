"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Check, Flame, List, PartyPopper, X, Zap } from "lucide-react";
import type { Course, Exercise, Lesson, Level, Step } from "@/content/types";
import type { LessonContext } from "@/lib/content";
import { FINAL_PER_CHAPTER } from "@/content/review";
import { cardOf, certificateStatus, displayStreak, lessonKey, todayKey, vocabKey } from "@/lib/progress-core";
import { play } from "@/lib/farm-sfx";
import { finalQuestions } from "@/lib/final-test";
import { numberOf } from "@/lib/home-text";
import { canPractice, courseStanding, lessonHref, levelOpened, practiceHref, stepAfter, stepHref } from "@/lib/learn-path";
import { clearDraft, loadDraft, saveDraft, type ExerciseProgress, type LessonDraft, type TalkDraft } from "@/lib/lesson-draft";
import { lessonOutcome } from "@/lib/lesson-outcome";
import type { LessonScenes } from "@/lib/lesson-scenes";
import { hush } from "@/lib/lesson-sound";
import { askedStep, canOpen, stepsOpen } from "@/lib/lesson-steps";
import { practisedLine, SHORT } from "@/lib/part-text";
import { certificateLine, passLine, stepText } from "@/lib/step-text";
import { Confetti } from "@/components/practice/confetti";
import { percentScore } from "@/lib/scoring";
import { addSeen, getSeen } from "@/lib/seen";
import { drawFinal, resolveDrawn, type Drawn } from "@/lib/test-draw";
import { setDefaultAccent, useSpeechSupport } from "@/lib/speech";
import { VoiceSettings } from "@/components/voice-settings";
import type { PointEntry } from "@/lib/points";
import { PointsEarned } from "@/components/points";
import { progress, useProgress } from "@/lib/progress";
import { EmptyState } from "@/components/ui/empty-state";
import { PersistNotice } from "@/components/ui/persist-notice";
import { ProgressBar } from "@/components/ui/progress-bar";
import { FinalResult } from "./final-result";
import { LessonSidebar } from "./lesson-sidebar";
import { StepBar } from "./step-bar";
import { StepExercise, type ExerciseResult } from "./step-exercise";
import { StepDialogue } from "./step-dialogue";
import { StepLecture } from "./step-lecture";
import { StepReading } from "./step-reading";
import { StepTask, type TaskProgress } from "./step-task";
import { StepSpeaking } from "./step-speaking";
import { StepTalk } from "./step-talk";
import { StepVideo } from "./step-video";
import { StepVocab } from "./step-vocab";
import { useStudyTimer } from "@/lib/use-study-timer";

const STEP_LABEL: Record<Step["type"], string> = {
  lecture: "Bài giảng",
  dialogue: "Hội thoại",
  reading: "Đọc hiểu",
  task: "Thực hành",
  video: "Video",
  vocab: "Từ vựng",
  exercise: "Bài tập",
  speaking: "Luyện nói",
};
const STEP_HINT: Record<Step["type"], string> = {
  lecture: "Đọc bài giảng rồi bấm “Tôi đã đọc xong” để tiếp tục.",
  dialogue: "Trả lời hết các câu hỏi để tiếp tục.",
  reading: "Đọc bài rồi trả lời hết các câu hỏi để tiếp tục.",
  task: "Viết bài, xem bài mẫu và tự chấm để hoàn thành.",
  video: "Xem video rồi bấm “Đã xem xong” để tiếp tục.",
  vocab: "Xem hết các từ rồi bấm “Đã học xong các từ”.",
  exercise: "Làm hết các câu để tiếp tục.",
  speaking: "Luyện hết các câu, hoặc bỏ qua, để tiếp tục.",
};
/** Of a conversation learned by ear. */
const TALK_HINT = "Nghe rồi trả lời các câu hỏi về hội thoại để tiếp tục.";

/** The final test's whole bank; each attempt shows a draw from it. */
const bankOf = (lesson: Lesson): Exercise[] => (lesson.final ? lesson.steps.flatMap((s) => (s.type === "exercise" ? s.items : [])) : []);

/** What a finished lesson or test leaves on the screen. */
interface Finished {
  score: number | null;
  /** a level test: the level its page said a pass brings, if any */
  opens: Level | null;
  points: PointEntry[];
  /** how its questions went the first time, by their ids */
  answers: Record<string, boolean>;
  /** its words still to be asked a first time */
  words: number;
  /** its exercises done wrong, and how many of them are asked again */
  wrong: number;
  again: number;
}

interface LessonProps {
  ctx: LessonContext;
  /** on a level test, the open courses' outlines, to say what a pass opens */
  courses?: Course[];
  /** of a lesson learned by ear */
  scenes?: LessonScenes;
}

/** A full lesson, a chapter's review or a level's test. The step to open may be in the address, read in the browser. */
export function LessonShell(props: LessonProps) {
  return (
    <Suspense fallback={<LessonPage {...props} asked={null} />}>
      <AskedLesson {...props} />
    </Suspense>
  );
}

function AskedLesson(props: LessonProps) {
  return <LessonPage {...props} asked={useSearchParams().get("buoc")} />;
}

function LessonPage({ ctx, courses = [], scenes, asked }: LessonProps & { asked: string | null }) {
  useStudyTimer();
  const { course, module: currentModule, lesson } = ctx;
  const { state, ready } = useProgress();
  const { tts } = useSpeechSupport();
  // A saved draft is only read on the client; the step UI renders after `ready`, so it never hydrates against it.
  const [draft] = useState(() => {
    const d = loadDraft<ExerciseProgress, TaskProgress>(course.slug, lesson.slug, lesson.steps.length);
    // a final-test draft is only usable with the questions it was answering
    return d && lesson.final && !(d.drawn && resolveDrawn(bankOf(lesson), d.drawn)) ? null : d;
  });
  // The final test is a fresh draw from the bank on every attempt (fresh items first, options shuffled).
  const bank = useMemo(() => bankOf(lesson), [lesson]);
  const chapters = course.modules.filter((m) => !m.lessons.some((l) => l.final)).length;
  const drawTest = () => drawFinal(bank, chapters, FINAL_PER_CHAPTER, getSeen(`final:${course.slug}`), Math.random);
  const [drawn, setDrawn] = useState<Drawn[] | null>(() => (lesson.final ? (draft?.drawn ?? drawTest()) : null));
  const steps: Step[] = useMemo(() => {
    const items = drawn ? resolveDrawn(bank, drawn) : null;
    return items ? [{ type: "exercise", items }] : lesson.steps;
  }, [bank, drawn, lesson.steps]);
  const open = stepsOpen(state, course, lesson);
  const askedFor = askedStep(steps, asked, open);
  /** null until the learner goes to a step themselves */
  const [goneTo, setGoneTo] = useState<number | null>(null);
  const stepIndex = goneTo ?? askedFor ?? draft?.stepIndex ?? 0;
  const [completed, setCompleted] = useState<boolean[]>(() => draft?.completed ?? lesson.steps.map(() => false));
  const [results, setResults] = useState<LessonDraft["results"]>(draft?.results ?? {});
  const [exerciseProgress, setExerciseProgress] = useState<Record<number, ExerciseProgress>>(draft?.exerciseProgress ?? {});
  const [taskProgress, setTaskProgress] = useState<Record<number, TaskProgress>>(draft?.taskProgress ?? {});
  const [talk, setTalk] = useState<TalkDraft>(draft?.talk ?? {});
  const [finished, setFinished] = useState<Finished | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuCloseRef = useRef<HTMLButtonElement>(null);
  const menuWasOpen = useRef(false);
  const finishRef = useRef<HTMLDivElement>(null);
  const stepsRef = useRef<HTMLOListElement>(null);

  // the step row scrolls sideways on a phone: keep the current step in view, and show the new step from its top
  // (also on `ready`: the row only renders then, and a lesson may open on a later step)
  const shownStep = useRef<number | null>(null);
  useEffect(() => {
    const row = stepsRef.current;
    const current = row?.querySelector<HTMLElement>("[aria-current=step]");
    if (!row || !current || shownStep.current === stepIndex) return;
    const opening = shownStep.current === null;
    shownStep.current = stepIndex;
    const left = row.scrollLeft + current.getBoundingClientRect().left - row.getBoundingClientRect().left - 16;
    row.scrollTo({ left, behavior: opening ? "instant" : "smooth" });
    // who came for one step has it before their eyes at once
    if (opening && askedFor !== null) row.scrollIntoView({ block: "start", behavior: "instant" });
    else if (!opening && row.getBoundingClientRect().top < 80) row.scrollIntoView({ block: "start" });
  }, [stepIndex, ready, askedFor]);

  // Opening a lesson of an open course puts that course in "Khóa học của tôi".
  useEffect(() => {
    if (course.status === "open" && lesson.steps.length > 0) progress.enroll(course.slug);
  }, [course.slug, course.status, lesson.steps.length]);

  // The pronunciation course teaches British (RP) sounds: play them with a British voice.
  const accent = course.goal === "phat-am" ? "GB" : "US";
  useEffect(() => {
    setDefaultAccent(accent);
    return () => setDefaultAccent("US");
  }, [accent]);

  // Move focus into the drawer on open and back to its trigger on close.
  useEffect(() => {
    if (menuOpen) menuCloseRef.current?.focus();
    else if (menuWasOpen.current) menuTriggerRef.current?.focus();
    menuWasOpen.current = menuOpen;
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // The result card replaces the step, which was usually scrolled far down: bring it into view.
  useEffect(() => {
    if (!finished) return;
    finishRef.current?.focus({ preventScroll: true });
    finishRef.current?.scrollIntoView({ block: "start" });
  }, [finished]);

  // Keep the lesson in progress across reloads; nothing is saved by only looking at the step it opens on.
  const touched = goneTo !== null || completed.some(Boolean) || Object.keys(exerciseProgress).length > 0 || Object.keys(taskProgress).length > 0 || Object.keys(talk).length > 0;
  useEffect(() => {
    if (finished || !touched) return;
    saveDraft(course.slug, lesson.slug, { stepIndex, completed, results, exerciseProgress, taskProgress, ...(drawn ? { drawn } : {}), ...(Object.keys(talk).length > 0 ? { talk } : {}) });
  }, [course.slug, lesson.slug, finished, touched, stepIndex, completed, results, exerciseProgress, taskProgress, drawn, talk]);

  const standing = courseStanding(course, state);
  const marks = state.parts[lessonKey(course.slug, lesson.slug)] ?? [];
  const wasDone = state.lessons[lessonKey(course.slug, lesson.slug)]?.done === true;
  const hintOf = (step: Step) => {
    const hint = scenes && step.type === "dialogue" ? TALK_HINT : STEP_HINT[step.type];
    // where a step can be left out, the way on is open before it is done
    return open ? hint.replace("để tiếp tục", "để xong bước này") : hint;
  };
  const practisedParts = practisedLine(state, course, lesson);
  const picture = scenes?.talk.scene.picture;
  const streak = displayStreak(state.streak, todayKey(), state.rewards.freezes);

  /** To a step. The address names none after that: opened again, the lesson goes on where it was left. */
  function goTo(k: number) {
    setGoneTo(k);
    if (asked !== null) window.history.replaceState(null, "", window.location.pathname);
  }

  function markComplete(i: number, result?: ExerciseResult) {
    setCompleted((c) => c.map((v, k) => (k === i ? true : v)));
    if (result) setResults((r) => ({ ...r, [i]: { correct: result.correct, total: result.total } }));
  }

  /** The lesson score counts every scored item: exercises, reading and dialogue questions. */
  function lessonScore(): number | null {
    const all = Object.values(results);
    return percentScore(
      all.reduce((n, r) => n + r.correct, 0),
      all.reduce((n, r) => n + r.total, 0),
    );
  }

  function finishLesson(score: number | null) {
    const before = state.points.log;
    const opens = lesson.final ? levelOpened(courses, course, state) : null;
    const answers: Record<string, boolean> = Object.assign({}, ...Object.values(exerciseProgress).map((p) => p.answers));
    const outcome = lessonOutcome(course, lesson, answers, tts);
    const nextState = progress.completeLesson(course.slug, lesson.slug, score, lesson.final ? "final" : lesson.review ? "review" : "lesson", outcome);
    clearDraft(course.slug, lesson.slug);
    // the next attempt starts with questions this one did not use
    if (drawn) addSeen(`final:${course.slug}`, drawn.map((d) => d.id));
    // entries added by this finish (older ones keep their identity in the log)
    const gained = nextState.points.log.filter((e) => !before.includes(e));
    play("level");
    const words = new Set(lesson.steps.flatMap((s) => (s.type === "vocab" ? s.words.map((w) => vocabKey(course.slug, w.word)) : [])));
    const wrong = (outcome.exercises ?? []).filter((x) => !x.ok);
    setFinished({
      score,
      opens,
      points: gained,
      answers,
      words: [...words].filter((k) => cardOf(nextState.srs, k) === undefined).length,
      wrong: wrong.length,
      again: wrong.filter((x) => x.key in nextState.mistakes).length,
    });
  }

  function restart() {
    setFinished(null);
    goTo(0);
    setCompleted(lesson.steps.map(() => false));
    if (lesson.final) setDrawn(drawTest());
    setResults({});
    setExerciseProgress({});
    setTaskProgress({});
    setTalk({});
  }

  const sidebar = (onNavigate?: () => void) => (
    <LessonSidebar course={course} currentSlug={lesson.slug} state={state} onNavigate={onNavigate} />
  );

  function renderStep(step: Step, i: number) {
    const done = () => markComplete(i);
    const quiz = {
      saved: exerciseProgress[i],
      onProgress: (p: ExerciseProgress) => setExerciseProgress((s) => ({ ...s, [i]: p })),
      onComplete: (r?: ExerciseResult) => markComplete(i, r),
    };
    switch (step.type) {
      case "dialogue":
        if (scenes) {
          return (
            <StepTalk
              step={step}
              scenes={scenes}
              known={{ talk: wasDone || marks.includes("heard:talk"), hear: marks.includes("hear") || marks.includes("heard:hear") }}
              draft={talk}
              onDraft={(more) => setTalk((t) => ({ ...t, ...more }))}
              onMarks={(now) => progress.leaveMarks(course.slug, lesson.slug, now)}
              {...quiz}
            />
          );
        }
        return (
          <StepDialogue
            step={step}
            accent={accent}
            known={wasDone || completed[i]}
            shown={talk.shown === true}
            onShown={() => setTalk((t) => ({ ...t, shown: true }))}
            {...quiz}
          />
        );
      case "reading":
        return <StepReading step={step} {...quiz} />;
      case "task":
        return (
          <StepTask
            step={step}
            done={completed[i]}
            saved={taskProgress[i]}
            onProgress={(p) => setTaskProgress((s) => ({ ...s, [i]: p }))}
            onComplete={done}
          />
        );
      case "lecture":
        // the lesson's video or link goes with its (first) lecture
        return <StepLecture step={step} media={steps.findIndex((s) => s.type === "lecture") === i ? lesson.media : undefined} done={completed[i]} onComplete={done} />;
      case "video":
        return <StepVideo step={step} done={completed[i]} onComplete={done} />;
      case "vocab":
        return <StepVocab step={step} onComplete={done} />;
      case "exercise":
        return (
          <StepExercise items={step.items} {...quiz} />
        );
      case "speaking":
        return <StepSpeaking step={step} onComplete={done} />;
    }
  }

  // an explanation is the same for everyone: it is in the page as it is sent, for a newcomer to read (and a search engine to find) before
  // the page wakes up; whoever has progress sees an outline until the step they were at is known, and questions, turned round by chance, wait too
  const sent = steps[0]?.type === "lecture";
  const outline = (only = "") => <div className={`clay h-96 animate-pulse bg-card ${only}`} aria-hidden />;

  function body() {
    if (!ready && !sent) return outline();

    if (course.status === "soon" || lesson.steps.length === 0) {
      return (
        <EmptyState title="Bài học này sắp ra mắt" body={`Khóa ${course.title} đang được hoàn thiện nội dung.`}>
          <Link href={`/khoa-hoc/${course.slug}`} className="btn btn-ghost">Về trang khóa học</Link>
        </EmptyState>
      );
    }

    if (finished && lesson.final) {
      return (
        <div ref={finishRef} tabIndex={-1} className="clay mx-auto max-w-2xl scroll-mt-28 px-5 py-10 text-center sm:px-8">
          <FinalResult course={course} courses={courses} state={state} score={finished.score ?? 0} opens={finished.opens} answers={finished.answers} points={finished.points} onRetry={restart} />
        </div>
      );
    }

    if (finished) {
      const on = stepAfter(course, lesson, state);
      const earned = certificateStatus(course, state).status === "earned";
      const missing = certificateLine(standing);
      const { words, wrong, again } = finished;
      return (
        <>
        {/* over the screen: inside the card, its transform would hold the pieces in */}
        <Confetti />
        <div ref={finishRef} tabIndex={-1} className="clay card-in mx-auto max-w-2xl scroll-mt-28 px-6 py-12 text-center">
          <PartyPopper className="mx-auto size-12 text-tangerine-deep" aria-hidden />
          <h2 className="mt-4 font-display text-4xl font-extrabold">Xong bài {lesson.title}!</h2>
          {finished.score !== null && (
            <p className="mt-3 text-lg">
              Điểm cả bài: <strong>{finished.score}%</strong>
            </p>
          )}
          {(words > 0 || wrong > 0) && (
            <p className="mx-auto mt-2 max-w-md font-medium">
              {words > 0 && `${words} từ của bài sẽ được hỏi dần trong các lượt luyện ${SHORT}.`}{" "}
              {wrong > 0 && `${again < wrong ? `${again} trong ${wrong}` : wrong} câu làm sai sẽ được hỏi lại trong vài ngày tới.`}
            </p>
          )}
          {missing && <p className="mx-auto mt-2 max-w-md font-medium">{missing}</p>}
          <p className="mt-1 text-ink-soft">Chuỗi ngày học: {displayStreak(state.streak, todayKey(), state.rewards.freezes)} ngày</p>
          <PointsEarned entries={finished.points} />
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {earned && (
              <Link href={`/hoc/${course.slug}/hoan-thanh`} className="btn btn-primary">Nhận chứng chỉ</Link>
            )}
            {on && on.kind !== "done" && (
              // the next lesson the way this one was done, in full
              <Link href={on.kind === "lesson" ? lessonHref(course.slug, on.lesson.slug) : stepHref(on)} className={`btn ${earned ? "btn-ghost" : "btn-primary"}`}>
                {on.kind === "lesson" ? `Bài tiếp theo: ${on.lesson.title}` : stepText(on).action}
              </Link>
            )}
            {canPractice(course, lesson) && (
              <Link href={practiceHref(course.slug, lesson.slug)} className="btn btn-ghost">
                <Zap className="size-5" aria-hidden />
                Luyện nhanh để nhớ lâu
              </Link>
            )}
            <button type="button" className="btn btn-ghost" onClick={restart}>Học lại bài này</button>
            <Link href="/" className="btn btn-ghost">Về trang học</Link>
          </div>
        </div>
        </>
      );
    }

    // one run of questions from start to end: no steps to choose, and its last question leads to the result
    if (lesson.final && steps[0].type === "exercise") {
      return (
        <StepExercise
          items={steps[0].items}
          test
          saved={exerciseProgress[0]}
          onProgress={(p) => setExerciseProgress({ 0: p })}
          onComplete={(r) => finishLesson(r.score)}
        />
      );
    }

    const step = steps[stepIndex];
    return (
      <>
      {!ready && outline("hidden learner:block")}
      {/* no box of its own: the bar at the bottom sticks to the screen along the whole of <main> */}
      <div className={ready ? "contents" : "contents learner:hidden"}>
        {/* one row that scrolls sideways on a phone (wrapping took three lines), the current step kept in view */}
        {/* relative: the buttons' sr-only labels are absolute and would otherwise escape the row's clipping and widen the page */}
        <ol ref={stepsRef} className="relative -mx-4 mb-6 flex scroll-mt-24 snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden" aria-label="Các bước của bài">
          {steps.map((s, k) => {
            const reachable = canOpen(completed, k, open);
            return (
              <li key={k} className="shrink-0 snap-start">
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => goTo(k)}
                  aria-current={k === stepIndex ? "step" : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border-2 px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:border-ink/25 disabled:text-ink-soft ${
                    k === stepIndex ? "border-ink bg-ink text-card" : completed[k] ? "border-ink bg-leaf-soft" : "border-ink bg-card"
                  }`}
                >
                  {completed[k] && k !== stepIndex ? (
                    <>
                      <Check className="size-4" strokeWidth={3} aria-hidden />
                      <span className="sr-only">{k + 1}.</span>
                    </>
                  ) : (
                    <span>{k + 1}.</span>
                  )}
                  {STEP_LABEL[s.type]}
                  {completed[k] && <span className="sr-only"> (xong)</span>}
                </button>
              </li>
            );
          })}
        </ol>

        <div key={stepIndex}>{renderStep(step, stepIndex)}</div>

        <StepBar
          names={steps.map((s) => STEP_LABEL[s.type])}
          completed={completed}
          at={stepIndex}
          open={open}
          wasFull={wasDone}
          hint={hintOf(step)}
          onStep={goTo}
          onFinish={() => finishLesson(lessonScore())}
        />
      </div>
      </>
    );
  }

  return (
    // a box of its own: Next scrolls a page that opens to its first element that has one
    <div className="learning flex min-w-0 flex-1 flex-col">
      <header inert={menuOpen} className="sticky top-0 z-30 border-b-[2.5px] border-ink bg-card">
        <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
          <Link href={`/khoa-hoc/${course.slug}`} className="btn btn-ghost min-h-11 px-3 text-base" aria-label="Thoát bài học">
            <X className="size-5" aria-hidden />
            <span className="hidden sm:inline">Thoát</span>
          </Link>
          <button
            ref={menuTriggerRef}
            type="button"
            className="btn btn-ghost min-h-11 px-3 text-base lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-controls="lesson-menu"
          >
            <List className="size-5" aria-hidden />
            <span className="max-[399px]:sr-only">Mục lục</span>
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display font-bold">{course.title}</p>
            <ProgressBar value={standing.percent} label={`Đã qua ${standing.covered}/${standing.total} bài`} className="mt-1 max-w-xs" />
          </div>
          <p className="flex items-center gap-1 font-display text-lg font-bold" title="Chuỗi ngày học">
            <Flame className="size-5 text-tangerine-deep" aria-hidden />
            {ready ? streak : 0}
            <span className="sr-only"> ngày học liên tiếp</span>
          </p>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Mục lục khóa học">
          <button type="button" className="absolute inset-0 bg-ink/40" aria-label="Đóng mục lục" onClick={() => setMenuOpen(false)} />
          <div id="lesson-menu" className="absolute inset-y-0 left-0 w-[min(20rem,85vw)] overflow-y-auto border-r-[2.5px] border-ink bg-card p-5">
            <button ref={menuCloseRef} type="button" className="btn btn-ghost mb-5 min-h-11 px-3 text-base" onClick={() => setMenuOpen(false)}>
              <X className="size-5" aria-hidden />
              Đóng
            </button>
            {sidebar(() => setMenuOpen(false))}
          </div>
        </div>
      )}

      <div inert={menuOpen} className="mx-auto grid w-full max-w-7xl flex-1 gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">{sidebar()}</aside>
        <main className="min-w-0">
          <PersistNotice />
          <p className="mt-2 text-sm font-semibold text-ink-soft">
            {lesson.final ? course.title : `${currentModule.title}, ${numberOf(state, course, lesson).toLowerCase()}`}
          </p>
          <h1 className="mb-4 mt-1 font-display text-4xl font-extrabold leading-tight">{lesson.title}</h1>
          {lesson.final && !finished && (
            <p className="-mt-2 mb-4 max-w-2xl text-lg text-ink-soft">
              {finalQuestions(course)} câu, khoảng {lesson.minutes} phút. {passLine(course, levelOpened(courses, course, state))}. Chưa đạt thì ôn chương còn yếu rồi làm lại với đề khác.
            </p>
          )}
          {canPractice(course, lesson) && (
            <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <Link href={practiceHref(course.slug, lesson.slug)} className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-sun-soft px-4 font-semibold transition-colors hover:bg-sun">
                <Zap className="size-4 shrink-0 fill-sun" aria-hidden />
                Bận? Luyện nhanh {SHORT}
              </Link>
              {ready && practisedParts && <p className="text-ink-soft">{practisedParts}</p>}
            </div>
          )}
          {picture && (ready || sent) && stepIndex === 0 && !finished && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture} alt="" width={800} height={450} decoding="async" className={`mb-5 h-36 w-full rounded-[1.25rem] border-[2.5px] border-ink object-cover object-[50%_30%] sm:h-56 ${ready ? "" : "learner:hidden"}`} />
          )}
          {/* a voice is tried with nothing else being said */}
          <div onClickCapture={hush}>
            <VoiceSettings compact accents={[accent]} />
          </div>
          {body()}
        </main>
      </div>
    </div>
  );
}
