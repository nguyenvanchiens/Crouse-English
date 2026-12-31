"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clipReady, loadClip, playClip, setClipRate, stopSound } from "@/lib/sound";
import type { StoryPageData } from "@/lib/story-page";

const SLOW = 0.8;

/** The paragraph being read at `t`. */
const paraAt = (at: readonly number[], t: number): number => Math.max(0, at.findLastIndex((from) => t >= from - 0.05));

/**
 * The recording of a story: loaded once its page is open, played from any paragraph, slower when asked. `start`: the
 * paragraph it was left at. `onPara`: another paragraph has begun.
 */
export function useStorySound({ src, bytes, at, seconds }: StoryPageData["sound"], start: number, onPara: (para: number) => void) {
  const [source, setSource] = useState<"loading" | "ready" | "none">("loading");
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [second, setSecond] = useState(() => Math.floor(at[start] ?? 0));
  const [para, setPara] = useState(start);
  const now = useRef(at[start] ?? 0);
  /** asked for before it was here */
  const waiting = useRef<number | null>(null);
  const rate = useRef(1);
  const tell = useRef(onPara);
  useEffect(() => {
    tell.current = onPara;
  });

  const place = useCallback(
    (t: number) => {
      now.current = t;
      setSecond(Math.floor(t));
      const p = paraAt(at, t);
      setPara((was) => {
        if (was !== p) queueMicrotask(() => tell.current(p));
        return p;
      });
    },
    [at],
  );
  const play = useCallback(
    (from: number) => {
      const url = clipReady(src);
      if (!url) {
        waiting.current = from;
        return;
      }
      waiting.current = null;
      place(from);
      setPlaying(true);
      playClip(url, {
        from,
        rate: rate.current,
        onTime: place,
        onEnd: () => {
          setPlaying(false);
          place(0);
        },
        onStop: (t) => {
          setPlaying(false);
          place(t);
        },
      });
    },
    [src, place],
  );
  const load = useCallback(() => {
    void loadClip({ src, bytes }).then((url) => {
      setSource(url ? "ready" : "none");
      if (url && waiting.current !== null) play(waiting.current);
    });
  }, [src, bytes, play]);
  useEffect(() => {
    load();
    return stopSound;
  }, [load]);

  return {
    source,
    playing,
    slow,
    second,
    seconds,
    para,
    /** from where it is, or from a paragraph */
    play: (p?: number) => play(p === undefined ? now.current : at[p]),
    stop: stopSound,
    turnSlow: () => {
      rate.current = slow ? 1 : SLOW;
      setSlow(!slow);
      setClipRate(rate.current);
    },
    retry: () => {
      setSource("loading");
      load();
    },
  };
}
export type StorySound = ReturnType<typeof useStorySound>;
