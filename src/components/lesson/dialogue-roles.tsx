"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Volume2 } from "lucide-react";
import { canHear } from "@/components/listening/use-scene-player";
import { useMic } from "@/components/practice/use-mic";
import { hush } from "@/lib/lesson-sound";
import type { Scene } from "@/lib/practice";
import { turnFrom } from "@/lib/scene";
import { matchSpeech } from "@/lib/scoring";
import { useSpeechSupport, type Accent } from "@/lib/speech";
import { useVoiceScene } from "./use-voice-scene";

/** Where a turn stops when it is brought into sight: clear of the lesson's header and of its bar, which is higher on a phone. */
const IN_SIGHT = "scroll-mb-36 scroll-mt-24 sm:scroll-mb-24";

/**
 * A conversation played by two: the learner says one person's lines, the device the other's. `roles`: what each of the
 * two is called. `showVi`: with what the lines mean.
 */
export function DialogueRoles({ scene, roles, accent, showVi }: { scene: Scene; roles: { A: string; B: string }; accent: Accent; showVi: boolean }) {
  const { stt } = useSpeechSupport();
  const { lines } = scene;
  const player = useVoiceScene(scene, accent);
  /** the person played: the second one, or the first */
  const [asB, setAsB] = useState<boolean | null>(null);
  const [turn, setTurn] = useState(0);
  /** how well each line was said, by its number */
  const [scores, setScores] = useState<Record<number, number>>({});
  /** the line on the screen was said into the microphone: what went wrong with another one is not told here */
  const [tried, setTried] = useState(false);
  const mic = useMic((text) => setScores((s) => ({ ...s, [turn]: matchSpeech(lines[turn].en, text).percent })));

  const over = asB !== null && turn >= lines.length;
  const mine = asB !== null && !over && (lines[turn].b === true) === asB;
  const problem = mine && tried ? mic.problem : null;
  /** the other person's lines, up to the learner's next */
  const until = asB === null ? 0 : turnFrom(lines, turn, asB);
  const ready = canHear(player);

  function goTo(i: number, b: boolean) {
    setTurn(i);
    setTried(false);
    const to = turnFrom(lines, i, b);
    if (to > i && ready) player.play(i, to);
    else hush();
  }
  const start = (b: boolean) => {
    setAsB(b);
    setScores({});
    goTo(0, b);
  };

  // the other person has said it all: the learner's turn
  if (asB !== null && !mine && !over && player.ended) setTurn(until);

  // each turn swaps the buttons: the keyboard stays on the one that goes on
  const action = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (asB !== null) action.current?.focus({ preventScroll: true });
  }, [asB, turn, over]);
  // the line and its buttons are in sight, also once how well it was said stands between them
  const here = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (asB !== null) here.current?.scrollIntoView({ block: "nearest" });
  }, [asB, turn, over, scores, problem]);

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
    const said = Object.entries(scores);
    return (
      <div ref={here} role="status" className={`mt-2 ${IN_SIGHT}`}>
        <p className="font-semibold">Xong vai {asB ? roles.B : roles.A}.</p>
        {said.length > 0 && (
          <ul className="mt-2 space-y-1.5">
            {said.map(([i, percent]) => (
              <li key={i} className="flex items-baseline justify-between gap-3">
                <span lang="en">{lines[Number(i)].en}</span>
                <span className="shrink-0 text-sm font-semibold">Khớp {percent}%</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-3">
          <button ref={action} type="button" className="btn btn-ghost" onClick={() => start(!asB)}>Đổi vai</button>
          <button type="button" className="btn btn-ghost" onClick={() => start(asB)}>Đóng vai lại</button>
        </div>
      </div>
    );
  }
  const shown = mine ? [lines[turn]] : lines.slice(turn, until);
  const match = scores[turn];
  return (
    <div ref={here} className={`mt-3 ${IN_SIGHT}`}>
      <div role="status" className={`rounded-2xl border-[2.5px] border-ink px-4 py-3 ${mine ? "bg-sun-soft" : "bg-card"}`}>
        <p className="text-sm font-bold text-ink-soft">{mine ? "Đến lượt bạn" : shown[0].who}</p>
        {shown.map((l) => (
          <div key={l.en}>
            <p lang="en" className="font-display text-xl font-bold leading-snug">{l.en}</p>
            {showVi && <p className="text-ink-soft">{l.vi}</p>}
          </div>
        ))}
        {mine && match !== undefined && <p className="mt-1.5 font-semibold">{match >= 80 ? `Rất tốt! Khớp ${match}%` : `Khớp ${match}%. Nói lại, hoặc sang câu tiếp.`}</p>}
        {problem && <p className="mt-1.5 font-semibold text-tangerine-ink">{problem}</p>}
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
                setTried(true);
                mic.start();
              }}
            >
              <Mic className="size-5" aria-hidden />
              {mic.listening ? "Đang nghe…" : match === undefined ? "Nói câu của tôi" : "Nói lại"}
            </button>
            <button type="button" className="btn btn-ghost" disabled={mic.listening} onClick={() => goTo(turn + 1, asB)}>
              {match === undefined ? "Bỏ qua câu này" : "Câu tiếp"}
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
