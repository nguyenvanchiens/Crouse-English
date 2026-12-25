"use client";

import { useEffect } from "react";
import { useScenePlayer, type SceneControl } from "@/components/listening/use-scene-player";
import { inTurn, joinPage } from "@/lib/lesson-sound";
import type { Scene } from "@/lib/practice";

/** The sound of a scene on a page that has several: it stops the others when it starts, and is stopped by them. */
export function usePageScene(scene: Scene, onHeard?: (line: number) => void): SceneControl {
  const player = useScenePlayer(scene, onHeard);
  const { stop } = player;
  useEffect(() => joinPage(stop), [stop]);
  return inTurn(player);
}
