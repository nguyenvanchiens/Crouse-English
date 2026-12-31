"use client";

import { useCallback, useEffect, useState } from "react";
import type { LinesSound } from "@/lib/exam-set-page";
import { clipReady, loadClip, playClip, speak, stopSound } from "@/lib/sound";
import { canSpeak } from "@/lib/speech";

/** The lines of a recording played one stretch at a time; while it is not here, or cannot be had, the device says them. */
export function useLines({ src, bytes, at, seconds }: LinesSound, said: readonly string[]) {
  const [playing, setPlaying] = useState<number | null>(null);
  useEffect(() => {
    void loadClip({ src, bytes });
    return stopSound;
  }, [src, bytes]);
  /** lines `from` to `to`, both of them; the same button stops it */
  const play = useCallback(
    (from: number, to = from) => {
      if (playing === from) {
        stopSound();
        return setPlaying(null);
      }
      const over = () => setPlaying((p) => (p === from ? null : p));
      const url = clipReady(src);
      if (url) playClip(url, { from: at[from], to: to + 1 < at.length ? at[to + 1] - 0.05 : seconds, onEnd: over, onStop: over });
      else {
        void loadClip({ src, bytes });
        // neither the recording nor a voice of the device: the next tap finds the recording
        if (!canSpeak()) return;
        speak(said.slice(from, to + 1).join(" "), { onEnd: over });
      }
      setPlaying(from);
    },
    [playing, src, bytes, at, seconds, said],
  );
  return { playing, play };
}
export type Lines = ReturnType<typeof useLines>;
