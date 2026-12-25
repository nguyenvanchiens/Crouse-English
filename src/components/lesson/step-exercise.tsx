"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Volume2, XCircle } from "lucide-react";
import type { Exercise } from "@/content/types";
import { play } from "@/lib/farm-sfx";
import { savedPlace, type ExerciseProgress } from "@/lib/lesson-draft";
import { hush } from "@/lib/lesson-sound";
import { correctAnswerText, percentScore } from "@/lib/scoring";
import { turned } from "@/lib/turned";
import { CorrectSentence } from "@/components/exercises/correct-sentence";
import { FillBlank } from "@/components/exercises/fill-blank";
import { ListenChoose, type Hear } from "@/components/exercises/listen-choose";
import { MultipleChoice } from "@/components/exercises/multiple-choice";
import { Reorder } from "@/components/exercises/reorder";
import { SentenceMeaning } from "@/components/ui/sentence-meaning";

/** `drawn`: a test's question, its options turned round already when it was drawn. */
function ExerciseItem({ item: asked, drawn, locked, onAnswer, hear }: { item: Exercise; drawn: boolean; locked: boolean; onAnswer: (ok: boolean) => void; hear?: Hear }) {
  const [item] = useState(() => (drawn ? asked : turned(asked, Math.random)));
  switch (item.kind) {
    case "multiple-choice":
      // about something heard: the options are not read aloud over it
      return <MultipleChoice item={item} locked={locked} onAnswer={onAnswer} quiet={hear !== undefined} />;
    case "listen-choose":
      return <ListenChoose item={item} locked={locked} onAnswer={onAnswer} hear={hear} />;
    case "fill-blank":
      return <FillBlank item={item} locked={locked} onAnswer={onAnswer} />;
    case "reorder":
      return <Reorder item={item} locked={locked} onAnswer={onAnswer} />;
    case "correct":
      return <CorrectSentence item={item} locked={locked} onAnswer={onAnswer} />;
  }
}

export interface ExerciseResult { score: number; correct: number; total: number }

/**
 * A run of exercise items, one at a time, scored at the end. Used by the exercise step and by reading and dialogue
 * checks; and by a level test (`test`), whose result is the lesson's own screen: no score here, no second go at the
 * same questions. `hear`: for questions about something heard, how each is played again.
 */
export function StepExercise({
  items,
  saved: kept,
  onProgress,
  onComplete,
  flat = false,
  test = false,
  hear,
}: {
  items: Exercise[];
  saved?: ExerciseProgress;
  onProgress?: (p: ExerciseProgress) => void;
  onComplete: (r: ExerciseResult) => void;
  /** embedded in another card: no card frame of its own */
  flat?: boolean;
  test?: boolean;
  hear?: (item: Exercise) => Hear;
}) {
  const [saved] = useState(() => savedPlace(kept, items.length));
  const [i, setI] = useState(saved?.i ?? 0);
  const [result, setResult] = useState<boolean | null>(saved?.answered ?? null);
  const [correct, setCorrect] = useState(saved?.correct ?? 0);
  const [attempt, setAttempt] = useState(0);
  const [score, setScore] = useState<number | null>(saved?.score ?? null);
  const [answers, setAnswers] = useState<Record<string, boolean>>(saved?.answers ?? {});
  const nextRef = useRef<HTMLButtonElement>(null);
  const itemRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef<HTMLDivElement>(null);
  /** a page opened again keeps to its top: the focus moves only on from what was done here */
  const acted = useRef(false);
  const total = items.length;
  const item = items[i];
  const last = i === total - 1;
  const replay = hear?.(item);
  const frame = flat ? "" : "clay p-6 sm:p-8";

  // Keep keyboard focus on the next action as the checked/next buttons unmount.
  useEffect(() => {
    if (acted.current && result !== null) nextRef.current?.focus();
  }, [result]);
  useEffect(() => {
    if (acted.current && i > 0) itemRef.current?.focus();
  }, [i]);
  useEffect(() => {
    if (acted.current && score !== null) scoreRef.current?.focus();
  }, [score]);

  function onAnswer(ok: boolean) {
    acted.current = true;
    hush();
    // the same chime and buzz as the quick practice (off with the sound switch there)
    play(ok ? "right" : "wrong");
    if (!ok) navigator.vibrate?.(70);
    setResult(ok);
    if (ok) setCorrect((c) => c + 1);
    const known = { ...answers, [item.id]: answers[item.id] ?? ok };
    setAnswers(known);
    onProgress?.({ i, correct: correct + (ok ? 1 : 0), score: null, answered: ok, answers: known });
  }

  function nextItem() {
    acted.current = true;
    if (last) {
      const s = percentScore(correct, total) ?? 0;
      if (!test) {
        if (s >= 70) play("level");
        setScore(s);
        onProgress?.({ i, correct, score: s, answers });
      }
      onComplete({ score: s, correct, total });
    } else {
      setI(i + 1);
      setResult(null);
      onProgress?.({ i: i + 1, correct, score: null, answers });
    }
  }

  function retry() {
    setI(0);
    setResult(null);
    setCorrect(0);
    setScore(null);
    setAttempt((a) => a + 1);
    onProgress?.({ i: 0, correct: 0, score: null, answers });
  }

  if (score !== null) {
    return (
      <div ref={scoreRef} tabIndex={-1} className={`card-in text-center ${flat ? "py-4" : "clay p-8"}`}>
        <p className="font-display text-5xl font-extrabold">{score}%</p>
        <p className="mt-2 text-lg">Bạn làm đúng {correct}/{total} câu.</p>
        {test ? (
          // a test answered to its end before its result was recorded at once
          <button type="button" className="btn btn-primary mt-6" onClick={() => onComplete({ score, correct, total })}>Xem kết quả</button>
        ) : (
          <button type="button" className="btn btn-ghost mt-6" onClick={retry}>Làm lại</button>
        )}
      </div>
    );
  }

  return (
    <div className={frame}>
      <p className="mb-4 text-sm font-semibold text-ink-soft">Câu {i + 1}/{total}</p>
      <div ref={itemRef} tabIndex={-1} aria-label={`Câu ${i + 1}`}>
        {typeof replay === "function" && item.kind !== "listen-choose" && (
          <button type="button" onClick={() => replay(false)} className="mb-4 inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink bg-sky px-4 font-semibold hover:bg-sun-soft">
            <Volume2 className="size-5" aria-hidden />
            Nghe lại đoạn này
          </button>
        )}
        <ExerciseItem key={`${attempt}-${item.id}`} item={item} drawn={test} locked={result !== null} onAnswer={onAnswer} hear={replay} />
      </div>
      <div role="status" aria-live="polite">
        {result !== null && (
          <div className={`mt-6 rounded-2xl border-[2.5px] border-ink p-4 ${result ? "bg-leaf-soft" : "bg-tangerine/25"}`}>
            <p className="flex items-center gap-2 font-display text-xl font-bold">
              {result ? <CheckCircle2 className="size-6" aria-hidden /> : <XCircle className="size-6" aria-hidden />}
              {result ? "Chính xác!" : `Chưa đúng. Đáp án: ${correctAnswerText(item)}`}
            </p>
            {item.meaning && (
              // a tap on the sentence reads it, with nothing else playing
              <div onClickCapture={hush}>
                <SentenceMeaning en={item.meaning.en} vi={item.meaning.vi} className="mt-3" />
              </div>
            )}
            {item.explain && <p className="mt-2">{item.explain}</p>}
          </div>
        )}
      </div>
      {result !== null && (
        <button ref={nextRef} type="button" className="btn btn-primary mt-6" onClick={nextItem}>
          {last ? "Xem kết quả" : "Câu tiếp"}
        </button>
      )}
    </div>
  );
}
