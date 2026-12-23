"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Flame, Lightbulb, Volume2, VolumeX, X, XCircle } from "lucide-react";
import type { Course } from "@/content/types";
import { play, setMuted, useSoundOn } from "@/lib/farm-sfx";
import { grade, isRetry, isScored, itemAudio, itemVoice, questionId, retriesOf, sessionXp, silent, summarize, type Answer, type Graded, type Item, type Outcome, type PracticePack } from "@/lib/practice";
import { REVIEW_HREF } from "@/lib/learn-path";
import { buildReview, buildSession, sessionsBefore } from "@/lib/practice-build";
import { progress, useProgress } from "@/lib/progress";
import { todayKey, vocabKey, type ProgressState } from "@/lib/progress-core";
import { sessionData, warmReview, type SessionData } from "@/lib/review-data";
import type { ReviewIndex } from "@/lib/review-source";
import { addSeen, getSeen } from "@/lib/seen";
import { setDefaultAccent, speak, stopSpeaking, useSpeechSupport } from "@/lib/speech";
import { useStudyTimer } from "@/lib/use-study-timer";
import { NothingToReview } from "./nothing-to-review";
import { ItemView, TipCard } from "./practice-items";
import { SessionDone, type DoneInfo } from "./session-done";

const seenKey = (pack: PracticePack) => `practice:${pack.course}/${pack.lesson}`;
/** The words a lesson teaches, by their cards; a chapter review has none of its own. */
const ownWordKeys = (pack: PracticePack) => (pack.review ? [] : pack.words.map((w) => vocabKey(pack.course, w.w)));
const hearing = (item: Item) => silent(item) !== item;

/** Over a question that comes back: from this session, from another lesson, or a word learned before. */
function labelOf(item: Item, inLesson: boolean): { text: string; tone: string } | null {
  if (isRetry(item)) return { text: "Làm lại câu sai", tone: "border-tangerine-deep bg-tangerine-soft" };
  if (item.kind === "exercise" && item.from !== undefined) return { text: `Thử lại câu hôm trước · ${item.from}`, tone: "border-grape bg-grape-soft" };
  // in a review every word is one learned before
  if (inLesson && "old" in item && item.old) return { text: "Từ đã học", tone: "border-ink/25 bg-card" };
  return null;
}

const PRAISE = ["Chính xác!", "Tuyệt vời!", "Giỏi lắm!", "Chuẩn rồi!", "Quá đỉnh!"];

export interface PracticeProps {
  /** the lesson practised; null for a review of everything learned */
  pack: PracticePack | null;
  /** where the words and exercises of the other courses are (see lib/review-data) */
  files: ReviewIndex;
  /** the open courses' outlines, to say what comes next */
  courses: Course[];
}

/**
 * A quick practice, of one lesson or of everything learned, the whole screen: progress along the top, the question,
 * and the button under the thumb that checks and then moves on; the answer rises from the bottom, green or orange,
 * with its meaning and why. A wrong answer comes back once at the end. Built in the browser (it reads the learner's
 * words and what was met before); the server sends the lesson's pack, and old words are fetched when some are due.
 */
export function PracticeSession(props: PracticeProps) {
  const { state, ready } = useProgress();
  const [run, setRun] = useState(0);
  useEffect(() => () => setDefaultAccent("US"), []);
  if (!ready) return <Preparing />;
  return <SessionLoader key={run} {...props} state={state} onAgain={() => setRun((r) => r + 1)} />;
}

function Preparing() {
  return (
    <div className="flex h-dvh flex-col bg-sky" aria-busy="true">
      <div className="mx-auto flex w-full max-w-4xl items-center gap-4 px-4 pt-4 sm:px-6">
        <span className="size-11 rounded-full bg-card" />
        <span className="h-4 flex-1 rounded-full bg-card" />
      </div>
      {/* read aloud at once, seen only when it takes a while */}
      <p className="practice-late m-auto pb-24 font-display text-xl font-bold text-ink-soft">Đang chuẩn bị bài luyện…</p>
    </div>
  );
}

type RunProps = PracticeProps & { onAgain: () => void };

/** Fetches what the session brings back from other lessons, for the progress as it is when it starts. */
function SessionLoader({ state, ...props }: RunProps & { state: ProgressState }) {
  const { pack, files } = props;
  const [initial] = useState(state);
  const [data, setData] = useState<SessionData | null>(null);
  useEffect(() => {
    let live = true;
    void sessionData(files, initial, todayKey(), pack ?? undefined).then((d) => {
      if (live) setData(d);
    });
    return () => {
      live = false;
    };
  }, [files, initial, pack]);
  return data ? <SessionRun {...props} data={data} initial={initial} /> : <Preparing />;
}

function SessionRun({ pack, files, courses, data, initial, onAgain }: RunProps & { data: SessionData; initial: ProgressState }) {
  useStudyTimer();
  const router = useRouter();
  const { state } = useProgress();
  const { tts, stt } = useSpeechSupport();
  const soundOn = useSoundOn();
  const [plan] = useState(() => {
    const old = { srs: initial.srs, today: todayKey(), tts, rng: Math.random, book: data.book, mistakes: data.mistakes, missing: data.missing, ...data.waiting(initial) };
    return pack ? buildSession(pack, { ...old, stt, seen: getSeen(seenKey(pack)), sessions: sessionsBefore(initial, pack.course, pack.lesson) }) : buildReview(old);
  });
  const [queue, setQueue] = useState<Item[]>(plan);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [graded, setGraded] = useState<Graded | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [resolved, setResolved] = useState(0);
  const [combo, setCombo] = useState(0);
  const [praise, setPraise] = useState(PRAISE[0]);
  const [done, setDone] = useState<DoneInfo | null>(null);
  const startedAt = useRef(0);
  const sayTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const itemRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLElement>(null);
  const quitRef = useRef<HTMLDialogElement>(null);
  const tipRef = useRef<HTMLDialogElement>(null);
  const tipCloseRef = useRef<HTMLButtonElement>(null);
  const item = queue[index];
  const british = pack?.british ?? false;

  useEffect(() => {
    if (!plan[0]) return;
    startedAt.current = Date.now();
    // the first question's sound (a phone may wait for a tap: the speaker button is there)
    const audio = itemAudio(plan[0]);
    if (audio && tts) speak(audio, { accent: itemVoice(plan[0], british) });
    return () => {
      clearTimeout(sayTimer.current);
      stopSpeaking();
    };
  }, [plan, tts, british]);
  // the speaker buttons on the question read it in its own voice
  useEffect(() => {
    if (item) setDefaultAccent(itemVoice(item, british));
  }, [item, british]);

  // a new question: from its top, focus on it for screen readers; checked: focus on the way on
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    itemRef.current?.focus({ preventScroll: true });
  }, [index]);
  useEffect(() => {
    if (graded) primaryRef.current?.focus({ preventScroll: true });
  }, [graded]);

  // Enter checks, then moves on (a focused button or box handles its own Enter)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat || e.isComposing) return;
      const t = e.target;
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLButtonElement || t instanceof HTMLAnchorElement || t instanceof HTMLSelectElement) return;
      if (quitRef.current?.open || tipRef.current?.open) return;
      e.preventDefault();
      primaryRef.current?.click();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (done) return <SessionDone pack={pack} courses={courses} book={data.book} waiting={data.waiting(done.after)} missing={data.missing} info={done} onAgain={onAgain} />;
  if (!item) return <NothingToReview missing={data.missing} courses={courses} state={state} onRetry={onAgain} />;

  const pending = new Set(queue.slice(graded ? index + 1 : index).map(questionId));
  const percent = Math.round((100 * resolved) / Math.max(1, resolved + pending.size));
  const answered = outcomes.length > 0 || index > 0;

  function finish(final: Outcome[]) {
    const summary = summarize(final);
    const before = state;
    const after = progress.finishSession({
      course: pack?.course ?? null,
      lesson: pack?.lesson ?? null,
      accuracy: summary.accuracy,
      correct: final.filter((o) => o.ok).length,
      bestCombo: summary.bestCombo,
      words: summary.words,
      // a mistake that can no longer be asked counts as right: after its last date it is gone from the list
      exercises: [...summary.exercises, ...data.gone.map((key) => ({ key, ok: true }))],
      lessonWords: pack ? ownWordKeys(pack) : [],
      xp: sessionXp(summary),
    });
    if (pack) addSeen(seenKey(pack), summary.exerciseIds);
    // tomorrow opens at once, without a network too: what is asked for through the service worker it keeps (see public/sw.js)
    void warmReview(files, after, todayKey()).then((needed) => {
      if (navigator.serviceWorker?.controller) for (const url of ["/", REVIEW_HREF, ...needed]) void fetch(url).catch(() => undefined);
    });
    play("level");
    setDone({ summary, before, after, seconds: Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)) });
  }

  /** On to the next question of `q`, reading it aloud from this tap when it is heard. */
  function advance(q: Item[], final: Outcome[]) {
    clearTimeout(sayTimer.current);
    const n = index + 1;
    if (n >= q.length) return finish(final);
    setIndex(n);
    setAnswer(null);
    setGraded(null);
    const audio = itemAudio(q[n]);
    if (audio && tts) speak(audio, { accent: itemVoice(q[n], british) });
    else stopSpeaking();
  }

  function check(a: Answer | null = answer) {
    if (!a || graded || !item) return;
    const g = grade(item, a);
    // pairs are matched to the end either way: a happy finish, counted right only without a mistake
    const happy = g.ok || item.kind === "pairs";
    setGraded(g);
    setOutcomes((o) => [...o, { item, ok: g.ok, retry: isRetry(item), missed: a.kind === "pairs" ? a.missed : undefined }]);
    const again = g.ok || isRetry(item) ? [] : retriesOf(item, a, Math.random);
    if (again.length > 0) setQueue((q) => [...q, ...again]);
    // a board played to its end is behind the learner, whatever it brings back
    if (again.length === 0 || item.kind === "pairs") setResolved((r) => r + 1);
    setCombo((c) => (g.ok ? c + 1 : 0));
    setPraise(PRAISE[Math.floor(Math.random() * PRAISE.length)]);
    play(happy ? "right" : "wrong");
    if (!happy) navigator.vibrate?.(70);
    if (g.say && tts) {
      const say = g.say;
      sayTimer.current = setTimeout(() => speak(say, { accent: itemVoice(item, british) }), happy ? 450 : 250);
    }
  }

  function onAnswer(a: Answer | null) {
    setAnswer(a);
    // pairs and speech are played out on the screen: they check themselves
    if (a && (a.kind === "pairs" || a.kind === "speech")) check(a);
  }

  function onPrimary() {
    if (!item) return;
    if (!isScored(item)) {
      setResolved((r) => r + 1);
      return advance(queue, outcomes);
    }
    if (graded) return advance(queue, outcomes);
    check();
  }

  /** The grammar point over the question; Enter goes back to it (the dialog would focus its first button, the example). */
  function openTip() {
    tipRef.current?.showModal();
    tipCloseRef.current?.focus({ preventScroll: true });
  }

  /**
   * Can't listen or speak right now: from here on words are seen instead of heard; what is nothing without its sound,
   * or a sentence to say, is put aside uncounted.
   */
  function setAside() {
    if (!item) return;
    const quiet = (x: Item) => (hearing(item) ? silent(x) : x.kind === "speak" ? null : x);
    const later = queue.slice(index + 1).flatMap((x) => quiet(x) ?? []);
    const seen = quiet(item);
    if (seen) {
      stopSpeaking();
      setQueue([...queue.slice(0, index), seen, ...later]);
      setAnswer(null);
      itemRef.current?.focus({ preventScroll: true });
      return;
    }
    const q = [...queue.slice(0, index + 1), ...later];
    setQueue(q);
    setResolved((r) => r + 1);
    advance(q, outcomes);
  }

  /** Don't know: the answer is shown, counted wrong, and the question comes back. */
  function giveUp() {
    if (!item) return;
    const empty: Answer =
      item.kind === "spell" || (item.kind === "exercise" && (item.exercise.kind === "fill-blank" || item.exercise.kind === "correct"))
        ? { kind: "text", value: "" }
        : item.kind === "build" || (item.kind === "exercise" && item.exercise.kind === "reorder")
          ? { kind: "tiles", words: [] }
          : { kind: "choice", index: -1 };
    check(empty);
  }

  const happy = graded !== null && (graded.ok || item.kind === "pairs");
  const sheet = graded === null ? "border-ink/15 bg-card" : happy ? "border-leaf bg-leaf-soft" : "border-tangerine-deep bg-tangerine-soft";
  const card = !isScored(item);
  const primaryLabel = card || graded ? "Tiếp tục" : "Kiểm tra";
  const primaryOff = !card && graded === null && (answer === null || item.kind === "pairs" || item.kind === "speak");
  const word = "word" in item ? item.word : null;
  const label = labelOf(item, pack !== null);
  // the lesson's grammar point helps with its own exercises, not with one from another lesson
  const tip = pack?.tip && item.kind === "exercise" && item.from === undefined ? pack.tip : null;

  return (
    <div className="flex h-dvh flex-col bg-sky">
      <header className="mx-auto flex w-full max-w-4xl shrink-0 items-center gap-3 px-4 pb-2 pt-3 sm:gap-4 sm:px-6 sm:pt-5 short:pb-1 short:pt-1.5">
        <button
          type="button"
          onClick={() => (answered ? quitRef.current?.showModal() : router.push("/"))}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-card hover:text-ink"
          aria-label="Thoát bài luyện"
        >
          <X className="size-7" strokeWidth={2.5} aria-hidden />
        </button>
        <div
          role="progressbar"
          aria-label="Tiến độ bài luyện"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="relative h-4 flex-1 overflow-hidden rounded-full border-2 border-ink bg-card"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-500 ease-out ${combo >= 3 ? "practice-glow bg-[linear-gradient(90deg,var(--color-sun),var(--color-tangerine))]" : "bg-leaf"}`}
            style={{ width: `${Math.max(percent, 3)}%` }}
          />
          <div aria-hidden className="absolute inset-x-2 top-[3px] h-[3px] rounded-full bg-white/45" />
        </div>
        <span className="flex w-12 shrink-0 items-center justify-end">
          {combo >= 2 && (
            <span key={combo} className="practice-pop flex items-center gap-0.5 font-display text-lg font-extrabold text-tangerine-deep" title={`${combo} câu đúng liên tiếp`}>
              <Flame className="size-5 fill-tangerine" aria-hidden />
              {combo}
              <span className="sr-only"> câu đúng liên tiếp</span>
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => setMuted(soundOn)}
          aria-pressed={!soundOn}
          aria-label={soundOn ? "Tắt tiếng hiệu ứng" : "Bật tiếng hiệu ứng"}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-card hover:text-ink"
        >
          {soundOn ? <Volume2 className="size-6" aria-hidden /> : <VolumeX className="size-6" aria-hidden />}
        </button>
      </header>

      <main ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        <div ref={itemRef} tabIndex={-1} key={item.id} aria-label={`Câu ${index + 1}`} className="practice-in focus-quiet mx-auto w-full max-w-4xl px-4 pb-8 pt-4 sm:px-6 sm:pt-10 short:pb-4 short:pt-2">
          {(label || tip) && (
            <div className="mx-auto mb-3 flex w-full max-w-xl items-center justify-between gap-3 short:mb-1">
              {label ? <p className={`inline-flex rounded-full border-2 px-3 py-0.5 text-sm font-bold ${label.tone}`}>{label.text}</p> : <span />}
              {tip && (
                <button type="button" onClick={openTip} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-ink bg-leaf-soft px-4 font-semibold hover:bg-sun-soft short:min-h-9">
                  <Lightbulb className="size-5" aria-hidden />
                  Xem mẹo
                </button>
              )}
            </div>
          )}
          <ItemView item={item} answer={answer} graded={graded} onAnswer={onAnswer} onEnter={() => primaryRef.current?.click()} tts={tts} />
        </div>
      </main>

      <footer className={`shrink-0 border-t-2 transition-colors duration-200 ${sheet}`}>
        <div className="mx-auto flex max-h-[45dvh] w-full max-w-4xl flex-col gap-3 overflow-y-auto px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-6 short:max-h-[50dvh] short:flex-row short:items-center short:gap-4 short:pb-2 short:pt-2">
          <div role="status" aria-live="polite" className="min-w-0 sm:flex-1 short:flex-1">
            {graded && (
              <div className="practice-sheet flex items-start gap-3">
                {happy ? <CheckCircle2 className="size-9 shrink-0 fill-card text-leaf short:size-7" aria-hidden /> : <XCircle className="size-9 shrink-0 fill-card text-tangerine-deep short:size-7" aria-hidden />}
                <div className="min-w-0">
                  <p className={`font-display text-2xl font-extrabold leading-tight short:text-lg ${happy ? "text-leaf" : "text-tangerine-deep"}`}>
                    {item.kind === "pairs" ? (graded.ok ? "Ghép đúng hết!" : "Ghép xong rồi!") : graded.ok ? praise : item.kind === "speak" ? "Chưa rõ lắm" : "Đáp án đúng:"}
                  </p>
                  {/* a word: the word, its sound and meaning say it all; anything else: the right answer */}
                  {word ? (
                    <p className={graded.ok ? "text-ink-soft" : "font-display text-xl leading-snug short:text-base"}>
                      <span lang="en" className="font-bold text-ink">{word.w}</span> <span className="font-sans text-base text-ink-soft">{word.ipa}</span>{" "}
                      <span className={graded.ok ? "" : "font-bold"}>· {word.vi}</span>
                    </p>
                  ) : (
                    !graded.ok &&
                    graded.answer && (
                      <p lang="en" className="font-display text-xl font-bold leading-snug short:text-base">
                        {graded.answer}
                      </p>
                    )
                  )}
                  {graded.missed && graded.missed.length > 0 && (
                    <p>
                      Lát nữa hỏi lại:{" "}
                      {graded.missed.map((w, i) => (
                        <span key={w.w}>
                          {i > 0 && ", "}
                          <strong lang="en">{w.w}</strong> <span className="text-ink-soft">({w.vi})</span>
                        </span>
                      ))}
                    </p>
                  )}
                  {!word && graded.meaning && <p className="text-ink-soft">{graded.meaning}</p>}
                  {!graded.ok && graded.explain && <p className="mt-1 text-sm leading-relaxed short:hidden">{graded.explain}</p>}
                </div>
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {graded === null && !card && item.kind !== "pairs" && (
              <button type="button" onClick={item.kind === "speak" || hearing(item) ? setAside : giveUp} className="btn btn-ghost min-h-14 shrink-0 px-4 text-base short:min-h-11">
                {item.kind === "speak" ? "Không nói được lúc này" : hearing(item) ? "Không nghe được" : "Bỏ qua"}
              </button>
            )}
            <button
              ref={primaryRef}
              type="button"
              onClick={onPrimary}
              disabled={primaryOff}
              className={`btn min-h-14 flex-1 text-lg sm:min-w-48 sm:flex-none short:min-h-11 ${
                graded && !happy ? "bg-tangerine-deep text-card hover:bg-tangerine-deep" : graded ? "bg-leaf text-card hover:bg-leaf" : "btn-primary"
              }`}
            >
              {primaryLabel}
            </button>
          </div>
        </div>
      </footer>

      {pack?.tip && (
        <dialog
          ref={tipRef}
          aria-label="Mẹo của bài"
          className="m-auto w-[min(34rem,calc(100vw-2rem))] overflow-hidden rounded-[1.5rem] border-[2.5px] border-ink bg-card p-0 text-ink shadow-[0_6px_0_0_var(--color-ink)] backdrop:bg-ink/50"
        >
          {/* the points scroll; the way back stays in sight under them */}
          <div className="flex max-h-[85dvh] flex-col">
            <div className="min-h-0 overflow-y-auto px-5 pb-4 pt-5 sm:px-6">
              <TipCard tip={pack.tip} all />
            </div>
            <div className="shrink-0 border-t-2 border-ink/15 px-5 pb-4 pt-3 sm:px-6">
              <button ref={tipCloseRef} type="button" onClick={() => tipRef.current?.close()} className="btn btn-primary w-full">
                Quay lại câu hỏi
              </button>
            </div>
          </div>
        </dialog>
      )}

      <dialog
        ref={quitRef}
        aria-labelledby="quit-title"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-[1.5rem] border-[2.5px] border-ink bg-card p-6 text-ink shadow-[0_6px_0_0_var(--color-ink)] backdrop:bg-ink/50"
      >
        <h2 id="quit-title" className="font-display text-2xl font-extrabold">Dừng giữa chừng à?</h2>
        <p className="mt-2">Lượt này chưa xong nên chưa được tính vào chuỗi ngày học. Chỉ còn ít câu thôi!</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
          <button type="button" autoFocus onClick={() => quitRef.current?.close()} className="btn btn-primary flex-1">
            Học tiếp
          </button>
          <Link href="/" className="btn btn-ghost flex-1">
            Thoát
          </Link>
        </div>
      </dialog>
    </div>
  );
}
