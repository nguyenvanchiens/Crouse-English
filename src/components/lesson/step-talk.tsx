"use client";

import { useEffect, type ReactNode } from "react";
import { playCut } from "@/components/practice/item-sound";
import type { DialogueStep, Exercise } from "@/content/types";
import type { TalkDraft } from "@/lib/lesson-draft";
import type { LessonScenes } from "@/lib/lesson-scenes";
import { hush } from "@/lib/lesson-sound";
import type { Said } from "@/lib/practice";
import { takenFrom } from "@/lib/scene-credit";
import { loadClip, speak } from "@/lib/sound";
import { useSpeechSupport } from "@/lib/speech";
import type { Hear } from "@/components/exercises/listen-choose";
import { ByEar, type Run } from "./by-ear";
import { RolePlay } from "./role-play";
import { StepExercise } from "./step-exercise";

/*
 * The conversation of a lesson learned by ear (see lib/lesson-scenes): heard first, with no word of it in the page, not
 * for a screen reader either; then asked about, seen, answered and played; and real people saying such things after it.
 */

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
          <p className="mt-4 text-sm text-ink-soft">{takenFrom(hear.scene)}</p>
        </article>
      )}
    </div>
  );
}
