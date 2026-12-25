"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Scene } from "@/lib/practice";
import { scenePlayer, type ScenePlayer, type SceneSound } from "@/lib/scene-player";
import { useSpeechSupport } from "@/lib/speech";

export type SceneControl = SceneSound & Pick<ScenePlayer, "play" | "resume" | "stop" | "setSlow" | "retry">;

/**
 * The sound of a scene, for as long as a screen shows it. `onHeard`: a line was heard to its end. `begin`: it starts
 * with the screen, when it is here already (the tap that opened the screen lets it).
 */
export function useScenePlayer(scene: Scene, onHeard?: (line: number) => void, begin = false): SceneControl {
  const { tts } = useSpeechSupport();
  const tell = useRef(onHeard);
  useEffect(() => {
    tell.current = onHeard;
  });
  const [player] = useState(() => scenePlayer(scene, { voice: tts }));
  const sound = useSyncExternalStore(player.subscribe, player.get, player.get);
  const [atOnce] = useState(begin);
  useEffect(() => {
    player.open((line) => tell.current?.(line));
    if (atOnce && canHear(player.get())) player.play();
    return player.close;
  }, [player, atOnce]);
  const { play, resume, stop, setSlow, retry } = player;
  return { ...sound, play, resume, stop, setSlow, retry };
}

/** Whether its sound can be started now. */
export const canHear = ({ source }: SceneSound): boolean => source === "file" || source === "device";
/** Whether it is still on its way. */
export const onItsWay = ({ source }: SceneSound): boolean => source === "loading" || source === "slow";
