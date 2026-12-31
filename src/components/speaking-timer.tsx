"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

/** "2 phút"; "30 giây" for half of one */
const lasts = (minutes: number): string => (minutes < 1 ? `${60 * minutes} giây` : `${minutes} phút`);

/** Two clocks, as in IELTS Speaking Part 2: a minute to get ready, two to talk, unless other minutes are given. */
export function SpeakingTimer({ ready = 1, talk = 2 }: { ready?: number; talk?: number }) {
  const [until, setUntil] = useState<{ what: "ready" | "talk"; at: number } | null>(null);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!until) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((until.at - Date.now()) / 1000)));
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [until]);
  const start = (what: "ready" | "talk", seconds: number) => {
    setLeft(seconds);
    setUntil({ what, at: Date.now() + seconds * 1000 });
  };
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-ghost" onClick={() => start("ready", 60 * ready)}><Timer className="size-5" aria-hidden />Chuẩn bị {lasts(ready)}</button>
        <button type="button" className="btn btn-primary" onClick={() => start("talk", 60 * talk)}><Timer className="size-5" aria-hidden />Nói {lasts(talk)}</button>
      </div>
      {until && (
        <p className="mt-3 font-display text-2xl font-extrabold tabular-nums">
          {left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : until.what === "ready" ? "Hết giờ chuẩn bị, bắt đầu nói." : `Hết ${lasts(talk)}.`}
        </p>
      )}
    </div>
  );
}
