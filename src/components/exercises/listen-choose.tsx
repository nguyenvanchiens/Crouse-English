"use client";

import { useState } from "react";
import { Snail, Volume2 } from "lucide-react";
import type { ListenChooseExercise } from "@/content/types";
import { checkChoice } from "@/lib/scoring";
import { speak, useSpeechSupport } from "@/lib/speech";
import { OptionList } from "@/components/ui/option-list";
import { choiceStates } from "./multiple-choice";

/** Plays what a question is about, slower when asked to; "coming" while its recording is on its way, null when it cannot be heard. */
export type Hear = ((slow: boolean) => void) | "coming" | null;

export function ListenChoose({
  item,
  locked,
  onAnswer,
  hear,
}: {
  item: ListenChooseExercise;
  locked: boolean;
  onAnswer: (correct: boolean) => void;
  /** plays its recording; null when nothing can say it. Left out, the device's voice reads it */
  hear?: Hear;
}) {
  const [choice, setChoice] = useState<number | null>(null);
  const { tts } = useSpeechSupport();
  const coming = hear === "coming";
  const say = coming ? null : hear !== undefined ? hear : tts ? (slow: boolean) => speak(item.audioText, slow ? { rate: 0.5 } : {}) : null;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (choice !== null) onAnswer(checkChoice(item.answer, choice));
      }}
    >
      <h3 className="font-display text-2xl font-bold">{item.question ? "Nghe rồi trả lời câu hỏi" : "Nghe và chọn đáp án đúng"}</h3>
      {item.question && <p className="mt-3 font-display text-xl font-bold">{item.question}</p>}
      <div className="mb-5 mt-4 flex flex-wrap gap-3">
        <button type="button" className={`btn btn-primary ${hear !== undefined ? "px-4" : ""}`} onClick={() => say?.(false)} disabled={!say}>
          <Volume2 className="size-5" aria-hidden />
          Nghe
        </button>
        <button type="button" className={`btn btn-ghost ${hear !== undefined ? "px-4" : ""}`} onClick={() => say?.(true)} disabled={!say}>
          <Snail className="size-5" aria-hidden />
          Nghe chậm
        </button>
      </div>
      {/* on its way is not "cannot be heard": the words would give the answer away */}
      {((!say && !coming) || locked) && (
        <p className="mb-5 rounded-2xl bg-sky px-4 py-3">
          {say || coming ? "Câu vừa nghe: " : "Trình duyệt không đọc to được. Câu gốc: "}
          <strong>{item.audioText}</strong>
        </p>
      )}
      <OptionList
        name={item.id}
        options={item.options}
        value={choice}
        onChange={setChoice}
        disabled={locked}
        states={choiceStates(item.options, item.answer, choice, locked)}
        speakOptions={false}
      />
      {!locked && (
        <button type="submit" className="btn btn-primary mt-6" disabled={choice === null}>Kiểm tra</button>
      )}
    </form>
  );
}
