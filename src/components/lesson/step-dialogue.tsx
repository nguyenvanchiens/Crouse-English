"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, Play, Square } from "lucide-react";
import type { Hear } from "@/components/exercises/listen-choose";
import { SceneLines } from "@/components/listening/scene-lines";
import { SceneStage, SlowButton } from "@/components/listening/scene-stage";
import type { DialogueStep, Exercise } from "@/content/types";
import type { ExerciseProgress } from "@/lib/lesson-draft";
import { hush } from "@/lib/lesson-sound";
import { heardWhole } from "@/lib/practice";
import { stretchOf } from "@/lib/scene";
import { speak } from "@/lib/sound";
import type { Accent } from "@/lib/speech";
import { sceneOf } from "@/lib/voice-scene";
import { DialogueRoles } from "./dialogue-roles";
import { StepExercise, type ExerciseResult } from "./step-exercise";
import { useVoiceScene } from "./use-voice-scene";

/** A part of the card under another one. */
const UNDER = "mt-8 border-t-2 border-ink/15 pt-6";

/**
 * The conversation of a lesson, read by the device: heard first, with no word of it in the page, not for a screen reader
 * either; then asked about, read and played. Its lines come once it was heard to its end or its questions are answered,
 * or when asked for. Where nothing can read it aloud they are there at once, before the questions.
 */
export function StepDialogue({
  step,
  accent,
  known,
  shown,
  onShown,
  saved,
  onProgress,
  onComplete,
}: {
  step: DialogueStep;
  /** the English its course teaches */
  accent: Accent;
  /** done before: its lines are there from the start */
  known: boolean;
  /** its lines have come */
  shown: boolean;
  onShown: () => void;
  /** progress through its questions */
  saved?: ExerciseProgress;
  onProgress?: (p: ExerciseProgress) => void;
  onComplete: (r: ExerciseResult) => void;
}) {
  const [scene] = useState(() => sceneOf(step));
  const heard = useRef(new Set<number>());
  const player = useVoiceScene(scene, accent, (line) => {
    heard.current.add(line);
    if (!shown && heardWhole(scene, heard.current)) onShown();
  });
  const { cut } = player;
  const silent = player.source === "none";
  // a voice that fails on the way: the text takes over
  useEffect(() => {
    if (cut && !shown) onShown();
  }, [cut, shown, onShown]);

  const seen = known || shown || silent;
  const [atFirst] = useState(seen);
  const [showVi, setShowVi] = useState(false);
  const [follow, setFollow] = useState(false);
  const list = useRef<HTMLHeadingElement>(null);
  const asked = useRef(false);
  // the button that brought the lines is gone: the keyboard goes on at their start
  useEffect(() => {
    if (shown && asked.current) list.current?.focus();
  }, [shown]);

  /** A question about one line has it said again; the others are about the whole, which is played above them. */
  const replay = (item: Exercise): Hear => {
    if (silent || item.kind !== "listen-choose") return null;
    const at = stretchOf(scene.lines.map((l) => l.en), item.audioText);
    return (slow) => {
      setFollow(false);
      player.setSlow(slow);
      if (at) return player.play(at.from, at.to + 1);
      hush();
      speak(item.audioText, slow ? { rate: 0.5 } : {});
    };
  };

  const questions = (
    <section key="questions" className={silent ? UNDER : "mt-6"}>
      <h3 className="font-display text-xl font-bold">{silent ? "Bạn có hiểu hội thoại không?" : "Bạn nghe được gì?"}</h3>
      <div className="mt-3">
        <StepExercise
          items={step.questions ?? []}
          saved={saved}
          onProgress={onProgress}
          onComplete={(r) => {
            onShown();
            onComplete(r);
          }}
          hear={replay}
          flat
        />
      </div>
    </section>
  );

  const lines = (
    <section key="lines" className={silent ? "mt-6" : UNDER}>
      <h3 ref={list} tabIndex={-1} className="scroll-mt-24 font-display text-xl font-bold">Lời thoại</h3>
      <p role="status" className="sr-only">{seen && !atFirst ? "Đã hiện lời thoại" : ""}</p>
      {seen ? (
        <>
          <p className="mt-1 text-ink-soft">{silent ? "Chạm vào một câu để xem nghĩa." : "Chạm vào một câu để nghe riêng câu đó và xem nghĩa."}</p>
          <div className="mb-3 mt-3 flex flex-wrap gap-2.5">
            {!silent && (
              <button
                type="button"
                className="btn btn-ghost min-h-11 px-4 text-base"
                onClick={() => {
                  if (player.playing) return player.stop();
                  setFollow(true);
                  player.play();
                }}
              >
                {player.playing ? <Square className="size-4 fill-ink" aria-hidden /> : <Play className="size-4 fill-ink" aria-hidden />}
                {player.playing ? "Dừng" : "Nghe, nhìn lời"}
              </button>
            )}
            <button type="button" className="btn btn-ghost min-h-11 px-4 text-base" onClick={() => setShowVi((v) => !v)}>
              {showVi ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
              {showVi ? "Ẩn tiếng Việt" : "Hiện tiếng Việt"}
            </button>
          </div>
          {/* the line being said is kept clear of the lesson's header and of its bar, which is higher on a phone */}
          <div className="[&_[data-line]]:scroll-mt-24 max-sm:[&_[data-line]]:scroll-mb-44">
            <SceneLines scene={scene} player={player} showVi={showVi} follow={follow} />
          </div>
        </>
      ) : (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-ink-soft">Hiện ra khi bạn đã nghe hết, hoặc đã trả lời các câu hỏi.</p>
          <button
            type="button"
            className="btn btn-ghost min-h-11 px-4 text-base"
            onClick={() => {
              asked.current = true;
              onShown();
            }}
          >
            <Eye className="size-5" aria-hidden />
            Hiện lời thoại
          </button>
        </div>
      )}
    </section>
  );

  let note = seen ? "Nghe lại bao nhiêu lần cũng được." : "Nghe trước, chưa cần nhìn chữ. Nghe hết một lần là lời hiện ra.";
  if (cut) note = "Máy chưa đọc được thành tiếng. Bạn đọc lời thoại bên dưới nhé.";

  return (
    <article className="clay p-4 sm:p-8">
      {/* small on a phone: the play button is on the first screen */}
      <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{step.title}</h2>
      <p className="mt-1.5 leading-snug text-ink-soft sm:mt-2 sm:text-lg sm:leading-normal">{step.context}</p>
      {silent ? (
        <p className="mt-4 rounded-2xl bg-sky px-4 py-3">
          Trình duyệt này chưa đọc to được tiếng Anh. Bạn đọc lời thoại rồi trả lời các câu hỏi nhé. Muốn nghe, thử mở bài này bằng Chrome hoặc Safari.
        </p>
      ) : (
        <>
          <div className="mt-4" onClickCapture={() => setFollow(false)}>
            <SceneStage scene={scene} player={player} />
          </div>
          <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
            <p className="text-ink-soft">{note}</p>
            <SlowButton player={player} />
          </div>
        </>
      )}
      {silent ? [lines, questions] : [questions, lines]}
      <section className={UNDER}>
        <h3 className="font-display text-xl font-bold">Đóng vai</h3>
        {seen ? (
          <DialogueRoles scene={scene} roles={step.roles} accent={accent} showVi={showVi} />
        ) : (
          <p className="mt-2 text-ink-soft">Mở ra khi lời thoại đã hiện: bạn nói một vai, máy nói vai kia.</p>
        )}
      </section>
    </article>
  );
}
