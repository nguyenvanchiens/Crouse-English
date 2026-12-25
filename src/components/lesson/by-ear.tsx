"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Eye, EyeOff, Play, Square } from "lucide-react";
import type { Hear } from "@/components/exercises/listen-choose";
import { SceneLines } from "@/components/listening/scene-lines";
import { SceneStage } from "@/components/listening/scene-stage";
import { canHear, onItsWay } from "@/components/listening/use-scene-player";
import type { Exercise } from "@/content/types";
import type { ExerciseProgress } from "@/lib/lesson-draft";
import type { HeardScene } from "@/lib/lesson-scenes";
import { heardWhole } from "@/lib/practice";
import { StepExercise, type ExerciseResult } from "./step-exercise";
import { usePageScene } from "./use-page-scene";

export interface Run {
  saved?: ExerciseProgress;
  onProgress?: (p: ExerciseProgress) => void;
  onComplete: (r: ExerciseResult) => void;
}

/**
 * A scene, the questions about it and its lines, which come once it was heard to its end or its questions are answered,
 * or when asked for; at once when nothing here can be heard. `known`: they were seen before. `after`: what comes under
 * them, whether they are seen or not.
 */
export function ByEar({
  heard: { scene, about },
  questions,
  ask,
  under = "h2",
  known,
  shown,
  onShow,
  onWhole,
  after,
  saved,
  onProgress,
  onComplete,
}: Run & {
  heard: HeardScene;
  questions: Exercise[];
  ask: string;
  /** the heading it stands under: its own come next */
  under?: "h1" | "h2";
  known: boolean;
  shown: boolean;
  onShow: () => void;
  onWhole: () => void;
  after?: (seen: boolean) => ReactNode;
}) {
  const Heading = under === "h1" ? "h2" : "h3";
  const lines = useRef(new Set<number>());
  const player = usePageScene(scene, (line) => {
    if (heardWhole(scene, lines.current)) return;
    lines.current.add(line);
    if (heardWhole(scene, lines.current)) onWhole();
  });
  const ready = canHear(player);
  const silent = player.source === "none";
  const [atFirst] = useState(known || shown);
  const seen = atFirst || shown || silent;
  const [showVi, setShowVi] = useState(false);
  const [follow, setFollow] = useState(false);
  const list = useRef<HTMLHeadingElement>(null);
  const asked = useRef(false);
  // the button that brought the lines is gone: the keyboard goes on at their start
  useEffect(() => {
    if (shown && asked.current) list.current?.focus();
  }, [shown]);

  const replay = (item: Exercise): Hear => {
    const [from, to] = about[item.id] ?? [0, scene.lines.length];
    if (!ready) return onItsWay(player) ? "coming" : null;
    return (slow) => {
      setFollow(false);
      player.setSlow(slow);
      player.play(from, to);
    };
  };

  return (
    <>
      <div className="mt-4" onClickCapture={() => setFollow(false)}>
        <SceneStage scene={scene} player={player} />
      </div>
      <div className="mt-2 flex min-h-11 items-center">
        {silent && scene.sound ? (
          <button type="button" className="btn btn-ghost" onClick={player.retry}>Tải lại tiếng</button>
        ) : (
          <p className="text-ink-soft">{seen ? "Nghe lại bao nhiêu lần cũng được." : "Nghe trước, chưa cần nhìn chữ. Nghe hết một lần là lời hiện ra."}</p>
        )}
      </div>

      <section className="mt-6">
        <Heading className="font-display text-xl font-bold">{ask}</Heading>
        <div className="mt-3">
          <StepExercise items={questions} saved={saved} onProgress={onProgress} onComplete={onComplete} hear={replay} flat />
        </div>
      </section>

      <section className="mt-8 border-t-2 border-ink/15 pt-6">
        <Heading ref={list} tabIndex={-1} className="scroll-mt-24 font-display text-xl font-bold">Lời thoại</Heading>
        <p role="status" className="sr-only">{seen && !atFirst ? "Đã hiện lời thoại" : ""}</p>
        {seen ? (
          <>
            <p className="mt-1 text-ink-soft">Chạm vào một câu để nghe riêng câu đó và xem nghĩa.</p>
            <div className="mb-3 mt-3 flex flex-wrap gap-2.5">
              {ready && (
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
              <button type="button" aria-pressed={showVi} className="btn btn-ghost min-h-11 px-4 text-base" onClick={() => setShowVi((v) => !v)}>
                {showVi ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
                {showVi ? "Ẩn nghĩa" : "Hiện nghĩa"}
              </button>
            </div>
            <SceneLines scene={scene} player={player} showVi={showVi} follow={follow} />
          </>
        ) : (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-ink-soft">Hiện ra khi bạn đã nghe hết, hoặc đã trả lời các câu hỏi.</p>
            <button
              type="button"
              className="btn btn-ghost min-h-11 px-4 text-base"
              onClick={() => {
                asked.current = true;
                onShow();
              }}
            >
              <Eye className="size-5" aria-hidden />
              Hiện chữ
            </button>
          </div>
        )}
      </section>
      {after?.(seen)}
    </>
  );
}
