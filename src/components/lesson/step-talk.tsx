"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Eye, EyeOff, Play, Square } from "lucide-react";
import { SceneLines } from "@/components/listening/scene-lines";
import { SceneStage, SlowButton } from "@/components/listening/scene-stage";
import { canHear, onItsWay } from "@/components/listening/use-scene-player";
import { playCut } from "@/components/practice/item-sound";
import type { DialogueStep, Exercise } from "@/content/types";
import type { ExerciseProgress, TalkDraft } from "@/lib/lesson-draft";
import type { HeardScene, LessonScenes } from "@/lib/lesson-scenes";
import { hush } from "@/lib/lesson-sound";
import { heardWhole, type Said } from "@/lib/practice";
import { loadClip, speak } from "@/lib/sound";
import { useSpeechSupport } from "@/lib/speech";
import { RolePlay } from "./role-play";
import type { Hear } from "@/components/exercises/listen-choose";
import { StepExercise, type ExerciseResult } from "./step-exercise";
import { usePageScene } from "./use-page-scene";

/*
 * The conversation of a lesson learned by ear (see lib/lesson-scenes): heard first, with no word of it in the page, not
 * for a screen reader either; then asked about, seen, answered and played; and real people saying such things after it.
 */

interface Run {
  saved?: ExerciseProgress;
  onProgress?: (p: ExerciseProgress) => void;
  onComplete: (r: ExerciseResult) => void;
}

/**
 * A scene, the questions about it and its lines, which come once it was heard to its end or its questions are answered,
 * or when asked for; at once when nothing here can be heard. `known`: they were seen before. `after`: what comes under
 * them, whether they are seen or not.
 */
function ByEar({
  heard: { scene, about },
  questions,
  ask,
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
  known: boolean;
  shown: boolean;
  onShow: () => void;
  onWhole: () => void;
  after?: (seen: boolean) => ReactNode;
}) {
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
      <div className="mt-2 flex min-h-11 items-center justify-between gap-3">
        {silent && scene.sound ? (
          <button type="button" className="btn btn-ghost" onClick={player.retry}>Tải lại tiếng</button>
        ) : (
          <p className="text-ink-soft">{seen ? "Nghe lại bao nhiêu lần cũng được." : "Nghe trước, chưa cần nhìn chữ. Nghe hết một lần là lời hiện ra."}</p>
        )}
        {!silent && <SlowButton player={player} />}
      </div>

      <section className="mt-6">
        <h3 className="font-display text-xl font-bold">{ask}</h3>
        <div className="mt-3">
          <StepExercise items={questions} saved={saved} onProgress={onProgress} onComplete={onComplete} hear={replay} flat />
        </div>
      </section>

      <section className="mt-8 border-t-2 border-ink/15 pt-6">
        <h3 ref={list} tabIndex={-1} className="scroll-mt-24 font-display text-xl font-bold">Lời thoại</h3>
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

/** "Bạn đáp lại thế nào?": something said to the learner, by its recording or the device's voice. */
function Replies({ replies, saved, onProgress }: Omit<Run, "onComplete"> & { replies: Said[] }) {
  const { tts } = useSpeechSupport();
  useEffect(() => {
    for (const { sound } of replies) if (sound) void loadClip(sound);
  }, [replies]);
  const hear = ({ id }: Exercise): Hear => {
    const said = replies.find((r) => r.exercise.id === id);
    if (!said || !(said.sound || tts)) return null;
    const { sound, exercise } = said;
    return (slow) => {
      hush();
      if (sound && playCut(sound, slow)) return;
      if (tts) speak(exercise.audioText, slow ? { rate: 0.5 } : {});
      else if (sound) void loadClip(sound).then((url) => url && playCut(sound, slow));
    };
  };
  return <StepExercise items={replies.map((r) => r.exercise)} saved={saved} onProgress={onProgress} onComplete={hush} hear={hear} flat />;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 border-t-2 border-ink/15 pt-6">
      <h3 className="font-display text-xl font-bold">{title}</h3>
      {children}
    </section>
  );
}

/** `known`: whose lines were heard whole before, or read in the full lesson. `onMarks`: what was heard, for the lesson's marks. */
export function StepTalk({
  step,
  scenes: { talk, replies, hear },
  known,
  draft,
  onDraft,
  onMarks,
  ...run
}: Run & {
  step: DialogueStep;
  scenes: LessonScenes;
  known: { talk: boolean; hear: boolean };
  draft: TalkDraft;
  onDraft: (more: TalkDraft) => void;
  onMarks: (marks: string[]) => void;
}) {
  return (
    <div className="space-y-6">
      <article className="clay p-4 sm:p-8">
        <h2 className="font-display text-3xl font-extrabold leading-tight">{step.title}</h2>
        <p className="mt-2 text-lg text-ink-soft">{step.context}</p>
        <ByEar
          heard={talk}
          questions={step.questions ?? []}
          ask="Bạn nghe được gì?"
          known={known.talk}
          shown={draft.shown === true}
          onShow={() => onDraft({ shown: true })}
          onWhole={() => {
            onDraft({ shown: true });
            onMarks(["heard:talk"]);
          }}
          saved={run.saved}
          onProgress={run.onProgress}
          onComplete={(r) => {
            onDraft({ shown: true });
            run.onComplete(r);
          }}
          after={(seen) => (
            <>
              {replies.length > 0 && (
                <Section title="Đáp lại người khác">
                  <p className="mb-4 mt-1 text-ink-soft">Một người nói với bạn. Nghe rồi chọn câu đáp lại hợp nhất.</p>
                  <Replies replies={replies} saved={draft.replies} onProgress={(p) => onDraft({ replies: p })} />
                </Section>
              )}
              <Section title="Đóng vai">
                {seen ? <RolePlay scene={talk.scene} roles={step.roles} /> : <p className="mt-2 text-ink-soft">Mở ra khi lời thoại đã hiện: bạn nói một vai, máy nói vai kia.</p>}
              </Section>
            </>
          )}
        />
      </article>

      {hear && (
        <article className="clay p-4 sm:p-8">
          <p className="text-sm font-bold text-ink-soft">Nghe người thật</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight">{hear.scene.title}</h2>
          <p className="mt-2 text-lg text-ink-soft">{hear.scene.context}</p>
          <ByEar
            heard={hear}
            questions={hear.questions}
            ask="Họ nói gì?"
            known={known.hear}
            shown={draft.hearShown === true}
            onShow={() => onDraft({ hearShown: true })}
            onWhole={() => {
              onDraft({ hearShown: true });
              onMarks(["heard:hear"]);
            }}
            saved={draft.hear}
            onProgress={(p) => onDraft({ hear: p })}
            onComplete={() => {
              onDraft({ hearShown: true });
              onMarks(["hear"]);
            }}
          />
          <p className="mt-4 text-sm text-ink-soft">Trích từ Let’s Learn English của VOA Learning English, người Mỹ nói.</p>
        </article>
      )}
    </div>
  );
}
