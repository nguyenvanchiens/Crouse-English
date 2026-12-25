"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Volume2 } from "lucide-react";
import { canHear } from "@/components/listening/use-scene-player";
import { useMic } from "@/components/practice/use-mic";
import { hush } from "@/lib/lesson-sound";
import type { Scene } from "@/lib/practice";
import { turnFrom } from "@/lib/scene";
import { matchSpeech } from "@/lib/scoring";
import { useSpeechSupport } from "@/lib/speech";
import { usePageScene } from "./use-page-scene";

/**
 * A conversation played by two: the learner is one of its people, its recording says the other's lines. `roles`: what
 * each of the two is called.
 */
export function RolePlay({ scene, roles }: { scene: Scene; roles: { A: string; B: string } }) {
  const { stt } = useSpeechSupport();
  const { lines } = scene;
  const player = usePageScene(scene);
  /** the person played: the second one, or the first */
  const [asB, setAsB] = useState<boolean | null>(null);
  const [turn, setTurn] = useState(0);
  const [match, setMatch] = useState<number | null>(null);
  const mic = useMic((text) => setMatch(matchSpeech(lines[turn].en, text).percent));

  const over = asB !== null && turn >= lines.length;
  const mine = asB !== null && !over && (lines[turn].b === true) === asB;
  /** the other person's lines, up to the learner's next */
  const until = asB === null ? 0 : turnFrom(lines, turn, asB);
  const ready = canHear(player);

  function goTo(i: number, b: boolean) {
    setMatch(null);
    setTurn(i);
    const to = turnFrom(lines, i, b);
    if (to > i && ready) player.play(i, to);
    else hush();
  }
  const start = (b: boolean) => {
    setAsB(b);
    goTo(0, b);
  };

  // the other person has said it all: the learner's turn
  const said = asB !== null && !mine && !over && player.ended;
  if (said) setTurn(until);

  // each turn swaps the buttons: the keyboard stays on the one that goes on
  const action = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (asB !== null) action.current?.focus({ preventScroll: true });
  }, [asB, turn, over]);

  if (!stt) return <p className="mt-2 text-ink-soft">Trình duyệt này chưa nhận được giọng nói. Hãy đọc to vai của bạn theo từng câu ở trên, dùng Chrome hoặc Edge để được chấm.</p>;
  if (asB === null) {
    return (
      <>
        <p className="mt-2 text-ink-soft">Chọn một vai. Bạn nói câu của mình, máy nói vai kia.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" className="btn btn-ghost" onClick={() => start(false)}>Tôi là {roles.A}</button>
          <button type="button" className="btn btn-ghost" onClick={() => start(true)}>Tôi là {roles.B}</button>
        </div>
      </>
    );
  }
  if (over) {
    return (
      <div role="status" className="mt-2">
        <p className="font-semibold">Xong vai {asB ? roles.B : roles.A}.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button ref={action} type="button" className="btn btn-ghost" onClick={() => start(!asB)}>Đổi vai</button>
          <button type="button" className="btn btn-ghost" onClick={() => start(asB)}>Đóng vai lại</button>
        </div>
      </div>
    );
  }
  const shown = mine ? [lines[turn]] : lines.slice(turn, until);
  return (
    <div className="mt-3">
      <div role="status" className={`rounded-2xl border-[2.5px] border-ink px-4 py-3 ${mine ? "bg-sun-soft" : "bg-card"}`}>
        <p className="text-sm font-bold text-ink-soft">{mine ? "Đến lượt bạn" : shown[0].who}</p>
        {shown.map((l) => (
          <div key={l.en}>
            <p lang="en" className="font-display text-xl font-bold leading-snug">{l.en}</p>
            <p className="text-ink-soft">{l.vi}</p>
          </div>
        ))}
        {mine && match !== null && <p className="mt-1.5 font-semibold">{match >= 80 ? `Rất tốt! Khớp ${match}%` : `Khớp ${match}%. Nói lại, hoặc sang câu tiếp.`}</p>}
        {mine && mic.problem && <p className="mt-1.5 font-semibold text-tangerine-deep">{mic.problem}</p>}
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        {mine ? (
          <>
            <button
              ref={action}
              type="button"
              className="btn btn-primary"
              onClick={() => {
                hush();
                mic.start();
              }}
            >
              <Mic className="size-5" aria-hidden />
              {mic.listening ? "Đang nghe…" : match === null ? "Nói câu của tôi" : "Nói lại"}
            </button>
            <button type="button" className="btn btn-ghost" disabled={mic.listening} onClick={() => goTo(turn + 1, asB)}>
              {match === null ? "Bỏ qua câu này" : "Câu tiếp"}
            </button>
          </>
        ) : (
          <>
            <button ref={action} type="button" className="btn btn-ghost" onClick={() => goTo(until, asB)}>Đến lượt tôi</button>
            {ready && !player.playing && (
              <button type="button" className="btn btn-ghost" onClick={() => player.play(turn, until)}>
                <Volume2 className="size-5" aria-hidden />
                Nghe lại
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
