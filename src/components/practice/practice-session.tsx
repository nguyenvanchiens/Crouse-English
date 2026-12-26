"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { Bell, BellOff, CheckCircle2, Flame, Keyboard, X, XCircle } from "lucide-react";
import type { Course, LessonPart } from "@/content/types";
import { play, setMuted, useSoundOn } from "@/lib/farm-sfx";
import {
  clipsIn,
  drawingsIn,
  grade,
  heardWhole,
  isRetry,
  isScored,
  itemVoice,
  notHeard,
  questionId,
  readsInstead,
  retriesOf,
  sessionXp,
  silent,
  summarize,
  withAgain,
  type Answer,
  type Graded,
  type Item,
  type ItemKind,
  type Outcome,
  type PracticePack,
} from "@/lib/practice";
import type { Bunch } from "@/lib/bunch";
import { currentLevel, lessonsOf, REVIEW_HREF, studyStep } from "@/lib/learn-path";
import { endedWith, HEARD_AGAIN, piecesToHear } from "@/lib/listen-again";
import { getOwn, isWritten, nameIn, nothingToTell, ownIn, setOwn, type OwnText } from "@/lib/own-text";
import { partsOf, partToOpen } from "@/lib/parts";
import { BUNCH_HREF } from "@/lib/next-step";
import { buildBunch } from "@/lib/practice-bunch";
import { buildReview, buildSession, sessionsBefore } from "@/lib/practice-build";
import { buildPart } from "@/lib/practice-parts";
import { progress, useProgress } from "@/lib/progress";
import { lessonKey, todayKey, vocabKey, type ProgressState } from "@/lib/progress-core";
import { sessionData, warmReview, type SessionData } from "@/lib/review-data";
import type { ReviewIndex } from "@/lib/review-source";
import { overPiece } from "@/lib/scene-credit";
import { addSeen, getSeen } from "@/lib/seen";
import { BUNCH_SESSION, clearSession, loadSession, saveSession, sessionKey, type BunchPick } from "@/lib/session-store";
import { loadClip, speak, stopSound } from "@/lib/sound";
import { setDefaultAccent, useSpeechSupport } from "@/lib/speech";
import { TWICE_MS } from "@/lib/twice";
import { useStudyTimer } from "@/lib/use-study-timer";
import { hasVietnameseMarks } from "@/lib/vietnamese-keys";
import { TipProvider } from "./exercise-title";
import { FootButtons, FootProvider } from "./foot";
import { forgetSound, sayItem } from "./item-sound";
import type { Desk } from "./item-ui";
import { NothingToReview } from "./nothing-to-review";
import { ItemView, TipCard } from "./practice-items";
import { SessionDone, type DoneInfo } from "./session-done";
import { useKeyboardRoom } from "./use-keyboard-room";

const seenKey = (pack: PracticePack) => `practice:${pack.course}/${pack.lesson}`;
/** The words a lesson teaches, by their cards; a chapter review has none of its own. */
const ownWordKeys = (pack: PracticePack) => (pack.review ? [] : pack.words.map((w) => vocabKey(pack.course, w.w)));
const hearing = (item: Item) => silent(item) !== item;
/** Screens with buttons of their own (see foot.tsx); a conversation's question until it is checked. */
const OWN_FOOT: ReadonlySet<ItemKind> = new Set(["scene", "lines", "text", "ask", "frame", "compose", "compare", "tell"]);
/** The line over a question; over a conversation it sits on the edge of the stage, where it takes less room from the answers, but off the heads in the drawing. */
const lineOver = (item: Item) => {
  if (item.kind === "scene") return `relative z-10 max-w-xl px-3 lg:max-w-none short:min-[32rem]:max-w-none ${item.read ? "-mb-3" : "-mb-1"}`;
  const tiles = item.kind === "build" || (item.kind === "exercise" && item.exercise.kind === "reorder");
  return `mb-3 max-w-xl [@media(max-height:44rem)]:mb-1 ${tiles ? "short:min-[32rem]:max-w-none" : ""}`;
};
/** Around a question; `fills`: one that shares out the room between the two bars itself, and scrolls only when that is not enough. */
const roomOf = (fills: boolean) => (fills ? "flex h-full flex-col pt-2 sm:pt-6 short:pt-1.5" : "pb-8 pt-4 sm:pt-10 [@media(max-height:44rem)]:pb-4 [@media(max-height:44rem)]:pt-1");
/** A shadow over the bar at the bottom while something lies under it. What covers it comes up with the end of the question, a little before the empty room there. */
const MORE_BELOW =
  "[background:linear-gradient(to_top,var(--color-sky)_60%,transparent)_bottom/100%_4.5rem_no-repeat_local,linear-gradient(to_top,color-mix(in_srgb,var(--color-ink)_25%,transparent),transparent)_bottom/100%_0.75rem_no-repeat_scroll]";

/** Every session of a lesson learned part by part, mixed: asked for by name, when all its parts are done. */
export const MIXED = "tron";
/**
 * Which short session of a lesson this is: the one asked for (`?phan=`), else the first not done yet. Null: a lesson
 * without parts, or one whose parts are all done, practised as a whole.
 */
function partOf(pack: PracticePack | null, courses: Course[], state: ProgressState, asked: string | null): LessonPart | null {
  if (!pack?.parts || asked === MIXED) return null;
  const named = partsOf({ parts: pack.parts.names }).find((p) => p === asked);
  if (named) return named;
  const course = courses.find((c) => c.slug === pack.course);
  const lesson = course && lessonsOf(course).find((l) => l.slug === pack.lesson);
  return course && lesson ? partToOpen(state, course, lesson) : null;
}

/** Over a question that comes back: from this session, from another lesson, or a word learned before. */
function labelOf(item: Item, inLesson: boolean): { text: string; tone: string } | null {
  if (isRetry(item)) return { text: item.kind === "scene" ? "Nghe lại, lần này có chữ" : "Làm lại câu sai", tone: "border-tangerine-deep bg-tangerine-soft" };
  if (item.kind === "scene" && item.lesson !== undefined) return { text: overPiece(item.scene, item.lesson), tone: "border-grape bg-grape-soft" };
  if (item.kind === "exercise" && item.from !== undefined) return { text: `Thử lại câu hôm trước · ${item.from}`, tone: "border-grape bg-grape-soft" };
  // in a review every word is one learned before
  if (inLesson && "old" in item && item.old) return { text: "Từ đã học", tone: "border-ink/25 bg-card" };
  return null;
}

/** How long a word about the bell stays. */
const NOTE_MS = 3000;

const PRAISE = ["Chính xác!", "Tuyệt vời!", "Giỏi lắm!", "Chuẩn rồi!", "Quá đỉnh!"];

/** Every recording of a lesson's short sessions: its conversation, its real people, and what is said one by one. */
const recordingsOf = (pack: PracticePack | null) => {
  const { talk, hear } = pack?.parts ?? {};
  return [talk?.scene.sound, hear?.scene.sound, hear?.message.sound].flatMap((s) => (s ? [{ src: s.src, bytes: s.bytes }] : []));
};

export interface PracticeProps {
  /** the lesson practised; null for a review of everything learned */
  pack: PracticePack | null;
  /** where the words and exercises of the other courses are (see lib/review-data) */
  files: ReviewIndex;
  /** the open courses' outlines, to say what comes next */
  courses: Course[];
}

/**
 * A quick practice, of one lesson, of one of its parts, or of everything learned, the whole screen: progress along the
 * top, the question, and the button under the thumb that checks and then moves on; the answer rises from the bottom,
 * green or orange, with its meaning and why. A wrong answer comes back once at the end. Built in the browser (it reads
 * the learner's words and what was met before); the server sends the lesson's pack, and old words are fetched when
 * some are due. Left in the middle, it is there again until the end of the day.
 */
export function PracticeSession(props: PracticeProps) {
  const { state, ready } = useProgress();
  const inAddress = useSearchParams().get("phan");
  // "Luyện thêm một lượt" starts the same session again, whatever the lesson would open on now
  const [again, setAgain] = useState<{ of: string | null; part: string | null; n: number } | null>(null);
  useEffect(() => () => setDefaultAccent("US"), []);
  if (!ready) return <Preparing />;
  const run = again?.of === inAddress ? again : null;
  return (
    <SessionLoader
      key={`${inAddress}/${run?.n ?? 0}`}
      {...props}
      state={state}
      asked={run ? run.part : inAddress}
      onAgain={(part) => setAgain({ of: inAddress, part: part ?? (props.pack?.parts ? MIXED : null), n: (run?.n ?? 0) + 1 })}
    />
  );
}

export function Preparing() {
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

type RunProps = PracticeProps & { onAgain: (part: LessonPart | null) => void };

/** The new words of a session (see bunch-session.tsx): those chosen, and what they were chosen from. */
export interface BunchRun {
  pick: BunchPick;
  from: Bunch;
}

/** Fetches what the session brings back from other lessons, for the progress as it is when it starts. */
function SessionLoader({ state, asked, ...props }: RunProps & { state: ProgressState; asked: string | null }) {
  const { pack, files, courses } = props;
  const [initial] = useState(state);
  const [part] = useState(() => partOf(pack, courses, state, asked));
  const [data, setData] = useState<SessionData | null>(null);
  useEffect(() => {
    let live = true;
    void sessionData(files, initial, todayKey(), pack ?? undefined, currentLevel(courses, initial)?.slug ?? null).then((d) => {
      if (live) setData(d);
    });
    return () => {
      live = false;
    };
  }, [files, courses, initial, pack]);
  return data ? <SessionRun {...props} part={part} data={data} initial={initial} /> : <Preparing />;
}

/** The session itself; `bunch`: of new words, with no lesson (`pack` null). */
export function SessionRun({ pack, part, files, courses, data, initial, bunch, onAgain }: RunProps & { part: LessonPart | null; data: SessionData; initial: ProgressState; bunch?: BunchRun }) {
  useStudyTimer();
  const router = useRouter();
  const { state } = useProgress();
  const { tts, stt } = useSpeechSupport();
  const soundOn = useSoundOn();
  const [day] = useState(todayKey);
  const storeKey = bunch ? BUNCH_SESSION : sessionKey(pack, part);
  const [left] = useState(() => loadSession(storeKey, day));
  const [plan] = useState(() => {
    if (left) return left.queue;
    const old = { srs: initial.srs, today: day, tts, rng: Math.random, book: data.book, mistakes: data.mistakes, missing: data.missing, ...data.waiting(initial) };
    if (bunch) {
      const keyed = (keys: string[]) => keys.flatMap((key) => {
          const word = data.book.get(key);
          return word ? [{ key, word }] : [];
        });
      return buildBunch({ fresh: keyed(bunch.pick.fresh), known: keyed(bunch.pick.known) }, old);
    }
    const pieces = !pack || pack.review ? piecesToHear(initial, data.pieces, getSeen(HEARD_AGAIN)) : [];
    if (!pack) return buildReview({ ...old, pieces });
    const ctx = { ...old, pieces, stt, seen: getSeen(seenKey(pack)), sessions: sessionsBefore(initial, pack.course, pack.lesson, part) };
    return part && part !== "words" ? buildPart(pack, part, ctx) : buildSession(pack, { ...ctx, words: part === "words" });
  });
  const [queue, setQueue] = useState<Item[]>(plan);
  const [index, setIndex] = useState(left?.index ?? 0);
  const [answer, setAnswer] = useState<Answer | null>(left?.answer ?? null);
  const [graded, setGraded] = useState<Graded | null>(left?.graded ?? null);
  const [outcomes, setOutcomes] = useState<Outcome[]>(left?.outcomes ?? []);
  const [resolved, setResolved] = useState(left?.resolved ?? 0);
  const [combo, setCombo] = useState(left?.combo ?? 0);
  /** can't listen right now: what people say is read */
  const [reading, setReading] = useState(() => (left ? readsInstead(left.queue) : false));
  /** the answer was typed on a keyboard that puts Vietnamese marks on it */
  const [marksTyped, setMarksTyped] = useState(false);
  const ownKey = pack ? lessonKey(pack.course, pack.lesson) : null;
  const [own, setOwnText] = useState<OwnText>(() => (ownKey ? getOwn(ownKey) : {}));
  const marks = useRef(new Set<string>(left?.marks));
  const heard = useRef(new Set<number>(left?.heard));
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [noteSlot, setNoteSlot] = useState<HTMLElement | null>(null);
  const [praise, setPraise] = useState(PRAISE[0]);
  const [done, setDone] = useState<DoneInfo | null>(null);
  /** the bell was just switched: what it does is said for a moment */
  const [bellNote, setBellNote] = useState(false);
  const startedAt = useRef(0);
  const gradedAt = useRef(0);
  const tappedAt = useRef(-TWICE_MS);
  const sayTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const screenRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const itemRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLElement>(null);
  const quitRef = useRef<HTMLDialogElement>(null);
  const tipRef = useRef<HTMLDialogElement>(null);
  const tipCloseRef = useRef<HTMLButtonElement>(null);
  const item = queue[index];
  const british = pack?.british ?? false;
  useKeyboardRoom(screenRef);

  useEffect(() => {
    const first = plan[left?.index ?? 0];
    if (!first) return;
    startedAt.current = Date.now() - 1000 * (left?.seconds ?? 0);
    // every recording and drawing of the session is on its way while the first words are asked
    for (const clip of clipsIn(plan)) void loadClip(clip);
    for (const src of drawingsIn(plan)) new Image().src = src;
    // the first question's sound (a phone may wait for a tap: the speaker button is there)
    sayItem(first, { tts, british });
    return () => {
      clearTimeout(sayTimer.current);
      forgetSound();
      stopSound();
    };
  }, [plan, left, tts, british]);
  useEffect(() => {
    if (!bellNote) return;
    const over = setTimeout(() => setBellNote(false), NOTE_MS);
    return () => clearTimeout(over);
  }, [bellNote, soundOn]);
  // where it stands, for who has to stop here and comes back today
  useEffect(() => {
    if (done || plan.length === 0) return;
    const seconds = Math.max(0, Math.round((Date.now() - startedAt.current) / 1000));
    // kept to the end of the day it is left on, also when it was begun before midnight
    saveSession(storeKey, todayKey(), { queue, index, answer, graded, outcomes, resolved, combo, seconds, marks: [...marks.current], heard: [...heard.current], ...(bunch ? { bunch: bunch.pick } : {}) });
  }, [done, plan, storeKey, bunch, queue, index, answer, graded, outcomes, resolved, combo]);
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
    if (!graded) return;
    primaryRef.current?.focus({ preventScroll: true });
    // the answer rising from the bottom may cover the right option: it comes back into sight
    itemRef.current?.querySelector("[data-right]")?.scrollIntoView({ block: "nearest" });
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

  const foot = useMemo(() => ({ slot, noteSlot, mainRef: primaryRef }), [slot, noteSlot]);

  if (done) return <SessionDone pack={pack} part={part} courses={courses} book={data.book} waiting={data.waiting(done.after)} ahead={(ask) => data.ahead(courses, ask)} missing={data.missing} info={done} bunch={bunch} onAgain={() => onAgain(part)} />;
  if (!item) return <NothingToReview missing={data.missing} courses={courses} state={state} onRetry={() => onAgain(part)} />;

  const pending = new Set(queue.slice(graded ? index + 1 : index).map(questionId));
  const percent = Math.round((100 * resolved) / Math.max(1, resolved + pending.size));
  const answered = outcomes.length > 0 || index > 0;

  /** What the part leaves behind besides being done (see lib/part-marks). */
  function leaves(): string[] {
    const scene = part === "talk" || part === "hear" ? pack?.parts?.[part]?.scene : undefined;
    return [
      ...marks.current,
      ...(scene && heardWhole(scene, heard.current) ? [`heard:${part}`] : []),
      ...(part === "own" && pack?.parts && isWritten(pack.parts.own, own) ? ["wrote"] : []),
    ];
  }

  function finish(final: Outcome[]) {
    const summary = summarize(final);
    // as the session began: what its minutes added on the way, the daily goal above all, belongs to its end
    const before = initial;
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
      ...(part ? { part, marks: leaves() } : {}),
      ...(bunch ? { bunch: { topics: bunch.pick.topics, known: bunch.pick.known } } : {}),
      xp: sessionXp(summary),
    });
    clearSession();
    stopSound();
    const ended = endedWith(queue);
    addSeen(HEARD_AGAIN, summary.exerciseIds.filter((x) => ended.includes(x)));
    if (pack) addSeen(seenKey(pack), summary.exerciseIds.filter((x) => !ended.includes(x)));
    // tomorrow opens at once, without a network too: what is asked for through the service worker it keeps (see public/sw.js)
    const study = studyStep(courses, after);
    const coming = study && data.ahead(courses, { state: after, study, reviewFirst: false, waiting: 0 });
    void warmReview(files, after, todayKey(), currentLevel(courses, after)?.slug ?? null, data.topicFiles(coming)).then((needed) => {
      if (navigator.serviceWorker?.controller) for (const url of ["/", REVIEW_HREF, BUNCH_HREF, ...needed]) void fetch(url).catch(() => undefined);
      // and the recordings of the lesson's other parts, the next one most likely
      for (const clip of recordingsOf(pack)) void loadClip(clip);
    });
    play("level");
    const written = ownIn(queue, own);
    setDone({ summary, before, after, seconds: Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)), ...(written.length > 0 ? { own: written } : {}) });
  }

  /** On to the next question of `q`, reading it aloud from this tap when it is heard. */
  function advance(q: Item[], final: Outcome[]) {
    clearTimeout(sayTimer.current);
    let n = index + 1;
    while (n < q.length && nothingToTell(q[n], own)) n++;
    if (n >= q.length) return finish(final);
    setIndex(n);
    setAnswer(null);
    setGraded(null);
    setMarksTyped(false);
    if (!sayItem(q[n], { tts, british })) stopSound();
  }

  function check(a: Answer | null = answer) {
    if (!a || graded || !item) return;
    const g = grade(item, a);
    // the keyboard's mistake, not the learner's: said, and asked to be typed again
    if (!g.ok && a.kind === "text" && hasVietnameseMarks(a.value)) return setMarksTyped(true);
    // pairs are matched to the end either way: a happy finish, counted right only without a mistake
    const happy = g.ok || item.kind === "pairs";
    gradedAt.current = Date.now();
    setGraded(g);
    setOutcomes((o) => [...o, { item, ok: g.ok, retry: isRetry(item), missed: a.kind === "pairs" ? a.missed : undefined }]);
    const again = g.ok || isRetry(item) ? [] : retriesOf(item, a, Math.random);
    if (again.length > 0) setQueue((q) => withAgain(q, index, again));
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
    setMarksTyped(false);
    // pairs and speech are played out on the screen: they check themselves
    if (a && (a.kind === "pairs" || a.kind === "speech")) check(a);
  }

  /** A tap in the footer, a screen's own buttons too, before its button gets it. */
  function beforeTap(e: MouseEvent) {
    if (!(e.target as Element).closest("footer button")) return;
    // by when it was made: a busy phone hands it on late
    if (e.timeStamp - tappedAt.current >= TWICE_MS) tappedAt.current = e.timeStamp;
    else {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  function onPrimary() {
    if (!item) return;
    if (!isScored(item)) return next();
    if (graded) {
      // so too after an answer that a tile or a spoken sentence has checked by itself: it is read first
      if (Date.now() - gradedAt.current >= TWICE_MS) advance(queue, outcomes);
      return;
    }
    check();
  }

  /** On from a screen without a right answer. */
  function next() {
    // the name in a sentence of the learner's own is what they are called from here on, unless they have given one
    const name = item && "own" in item && state.learnerName === null ? nameIn(item.own, own) : null;
    if (name) progress.setLearnerName(name);
    setResolved((r) => r + 1);
    advance(queue, outcomes);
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
    if (hearing(item)) setReading(true);
    forgetSound();
    const quiet = (x: Item) => (hearing(item) ? silent(x) : x.kind === "speak" ? null : x);
    const later = queue.slice(index + 1).flatMap((x) => quiet(x) ?? []);
    const seen = quiet(item);
    if (seen) {
      stopSound();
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
    const asked = "exercise" in item ? item.exercise.kind : item.kind;
    const empty: Answer =
      asked === "spell" || asked === "fill-blank" || asked === "correct" ? { kind: "text", value: "" } : asked === "build" || asked === "reorder" ? { kind: "tiles", words: [] } : { kind: "choice", index: -1 };
    check(empty);
  }

  const happy = graded !== null && (graded.ok || item.kind === "pairs");
  const sheet = graded === null ? "border-ink/15 bg-card" : happy ? "border-leaf bg-leaf-soft" : "border-tangerine-deep bg-tangerine-soft";
  const card = !isScored(item);
  const primaryLabel = card || graded ? "Tiếp tục" : "Kiểm tra";
  const primaryOff = !card && graded === null && (answer === null || item.kind === "pairs" || item.kind === "speak");
  const word = "word" in item ? item.word : null;
  const unclear = graded ? notHeard(graded) : [];
  const label = labelOf(item, pack !== null || bunch !== undefined) ?? (left && index === left.index ? { text: "Tiếp từ chỗ bạn dừng", tone: "border-ink/25 bg-card" } : null);
  const ownFoot = OWN_FOOT.has(item.kind) && !graded;
  const desk: Desk = {
    next,
    check: () => check(),
    giveUp,
    readInstead: setAside,
    reading,
    heard: (line) => void heard.current.add(line),
    mark: (mark) => void marks.current.add(mark),
    own,
    write: (text) => {
      setOwnText(text);
      if (ownKey) setOwn(ownKey, text);
    },
  };
  // the lesson's grammar point helps with its own exercises, not with one from another lesson
  const tipHelps = pack?.tip && item.kind === "exercise" && item.from === undefined;

  return (
    <div ref={screenRef} onClickCapture={beforeTap} className="learning flex h-dvh flex-col bg-sky">
      <header className="mx-auto flex w-full max-w-4xl shrink-0 items-center gap-3 px-4 pb-2 pt-3 sm:gap-4 sm:px-6 sm:pt-5 [@media(max-height:44rem)]:pb-1 [@media(max-height:44rem)]:pt-1.5">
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
            <span key={combo} className="practice-pop flex items-center gap-0.5 font-display text-lg font-extrabold text-tangerine-ink" title={`${combo} câu đúng liên tiếp`}>
              <Flame className="size-5 fill-tangerine" aria-hidden />
              {combo}
              <span className="sr-only"> câu đúng liên tiếp</span>
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => {
            setMuted(soundOn);
            setBellNote(true);
          }}
          aria-pressed={!soundOn}
          aria-label={soundOn ? "Tắt chuông đúng, sai" : "Bật chuông đúng, sai"}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-card hover:text-ink"
        >
          {soundOn ? <Bell className="size-6" aria-hidden /> : <BellOff className="size-6" aria-hidden />}
        </button>
      </header>
      {/* over the question, so that nothing moves under a thumb */}
      <div role="status" className="relative z-10 mx-auto h-0 w-full max-w-4xl px-4 sm:px-6">
        {bellNote && (
          <p className="practice-sheet absolute right-4 top-1 rounded-2xl border-2 border-ink bg-card px-4 py-2 text-sm font-semibold sm:right-6">
            {soundOn ? "Đã bật chuông đúng, sai." : "Đã tắt chuông đúng, sai. Lời đọc vẫn có."}
          </p>
        )}
      </div>

      <main ref={scrollRef} className={`min-h-0 flex-1 overflow-y-auto ${MORE_BELOW}`}>
        <div ref={itemRef} tabIndex={-1} key={item.id} aria-label={`Câu ${index + 1}`} className={`practice-in focus-quiet mx-auto w-full max-w-4xl px-4 sm:px-6 ${roomOf(item.kind === "scene")}`}>
          {label && (
            <div className={`mx-auto flex w-full shrink-0 ${lineOver(item)}`}>
              <p className={`inline-flex rounded-full border-2 px-3 py-0.5 text-sm font-bold ${label.tone}`}>{label.text}</p>
            </div>
          )}
          <TipProvider value={tipHelps ? openTip : null}>
            <FootProvider value={foot}>
              <ItemView item={item} answer={answer} graded={graded} onAnswer={onAnswer} onEnter={() => primaryRef.current?.click()} tts={tts} stt={stt} british={british} desk={desk} />
            </FootProvider>
          </TipProvider>
        </div>
      </main>

      <footer className={`shrink-0 border-t-2 transition-colors duration-200 ${sheet}`}>
        <div className="mx-auto flex max-h-[48dvh] w-full max-w-4xl flex-col px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6 sm:py-6 [@media(min-height:521px)_and_(max-height:44rem)]:pb-[calc(0.75rem+env(safe-area-inset-bottom))] [@media(min-height:521px)_and_(max-height:44rem)]:pt-3 short:max-h-[50dvh] short:flex-row short:items-center short:gap-4 short:pb-2 short:pt-2">
          {/* a long explanation scrolls in its own place: the way on stays in sight; empty, it takes no room */}
          <div role="status" aria-live="polite" className="mb-3 min-h-0 min-w-0 overflow-y-auto has-[>:only-child:empty]:mb-0 sm:mb-0 sm:max-h-full sm:flex-1 short:mb-0 short:max-h-full short:flex-1">
            <div ref={setNoteSlot} className={ownFoot ? "" : "hidden"} />
            {marksTyped && !graded && (
              <p className="practice-sheet flex items-start gap-3 leading-snug">
                <Keyboard className="mt-0.5 size-6 shrink-0" aria-hidden />
                <span>
                  <strong>Bàn phím đang gõ tiếng Việt</strong> nên chữ bị thêm dấu. Chuyển sang bàn phím tiếng Anh rồi gõ lại nhé; câu này chưa tính là sai.
                </span>
              </p>
            )}
            {graded && (
              <div className="practice-sheet flex items-start gap-3">
                {happy ? <CheckCircle2 className="size-9 shrink-0 fill-card text-leaf short:size-7" aria-hidden /> : <XCircle className="size-9 shrink-0 fill-card text-tangerine-deep short:size-7" aria-hidden />}
                <div className="min-w-0">
                  <p className={`font-display text-2xl font-extrabold leading-tight short:text-lg ${happy ? "text-leaf-ink" : "text-tangerine-ink"}`}>
                    {item.kind === "pairs" ? (graded.ok ? "Ghép đúng hết!" : "Ghép xong rồi!") : graded.ok ? (unclear.length > 0 ? "Gần đủ rồi!" : praise) : item.kind === "speak" ? "Chưa rõ lắm" : "Đáp án đúng:"}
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
                  {graded.ok && unclear.length > 0 && (
                    <p>
                      Máy chưa nghe rõ: <strong lang="en">{unclear.join(", ")}</strong>
                    </p>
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
                  {/* what was said to the learner has its meaning under it, on its own card */}
                  {!word && graded.meaning && !(item.kind === "exercise" && item.of) && <p className="text-ink-soft">{graded.meaning}</p>}
                  {!graded.ok && graded.explain && <p className="mt-1 text-base leading-relaxed short:hidden">{graded.explain}</p>}
                </div>
              </div>
            )}
          </div>
          {/* a screen's own buttons come in here */}
          <div ref={setSlot} className={ownFoot ? "flex shrink-0 items-center gap-3" : "hidden"} />
          {!ownFoot && (
            <div className="flex shrink-0 items-center gap-3">
              <FootButtons
                side={
                  graded === null && !card && item.kind !== "pairs"
                    ? {
                        label: item.kind === "speak" ? "Chưa tiện nói" : hearing(item) ? "Không nghe được" : "Bỏ qua",
                        onPress: item.kind === "speak" || hearing(item) ? setAside : giveUp,
                      }
                    : null
                }
                main={{ label: primaryLabel, onPress: onPrimary, disabled: primaryOff }}
                mainRef={primaryRef}
                tone={graded && !happy ? "bg-tangerine-deep text-ink hover:bg-tangerine-deep" : graded ? "bg-leaf text-ink hover:bg-leaf" : "btn-primary"}
              />
            </div>
          )}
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
        <h2 id="quit-title" className="font-display text-2xl font-extrabold">Nghỉ một lát à?</h2>
        <p className="mt-2">
          {outcomes.length > 0 ? "Chỗ đang làm được giữ đến hết hôm nay: mở lại là học tiếp từ câu này. " : ""}
          {state.streak.lastDay === todayKey() ? "Hôm nay đã được tính vào chuỗi ngày học rồi." : "Xong cả lượt thì hôm nay mới được tính vào chuỗi ngày học."}
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
          <button type="button" autoFocus onClick={() => quitRef.current?.close()} className="btn btn-primary flex-1">
            Học tiếp
          </button>
          <Link href="/" className="btn btn-ghost flex-1">
            Để lát nữa
          </Link>
        </div>
      </dialog>
    </div>
  );
}
