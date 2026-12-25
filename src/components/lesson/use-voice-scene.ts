"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { SceneControl } from "@/components/listening/use-scene-player";
import { inTurn, joinPage } from "@/lib/lesson-sound";
import type { Scene } from "@/lib/practice";
import { useSpeechSupport, useVoices, type Accent } from "@/lib/speech";
import { readsEnglish, voicePlayer } from "@/lib/voice-scene";

/**
 * The sound of a conversation read by the device, for as long as a screen shows it: it stops the others of the page when
 * it starts, and is stopped by them. Its source is "none" where no voice can read English. `onHeard`: a line was heard
 * to its end.
 */
export function useVoiceScene(scene: Scene, accent: Accent, onHeard?: (line: number) => void): SceneControl {
  const { tts } = useSpeechSupport();
  const { voices } = useVoices();
  const tell = useRef(onHeard);
  useEffect(() => {
    tell.current = onHeard;
  });
  const [player] = useState(() => voicePlayer(scene.lines, accent));
  const sound = useSyncExternalStore(player.subscribe, player.get, player.get);
  useEffect(() => {
    player.open((line) => tell.current?.(line));
    const leave = joinPage(player.stop);
    return () => {
      leave();
      player.close();
    };
  }, [player]);
  const { play, resume, stop, setSlow, retry } = player;
  return inTurn({ ...sound, source: tts && readsEnglish(voices) ? sound.source : "none", play, resume, stop, setSlow, retry });
}
