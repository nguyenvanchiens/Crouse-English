/**
 * What just happened on the farm, for the map to show: the game says "harvested plot 3" and the map, which
 * knows where plot 3 is, bursts it into bits and floats "+2" up from it. A tiny event bus, so the game's rules
 * stay free of drawing.
 */
import type { Target } from "./farm-world";

export type FxKind = "harvest" | "collect" | "plant" | "water" | "deliver" | "feed" | "buy" | "level" | "fish" | "miss" | "chop";

export interface FxEvent {
  kind: FxKind;
  /** where on the map it happened; none for things of the whole farm (a new level) */
  at?: Target;
  /** what floats up: "+2" next to an icon (a crop or item id, or "coin"), and a second line ("+3 XP") */
  amount?: number;
  icon?: string;
  xp?: number;
}

const listeners = new Set<(e: FxEvent) => void>();

export function emitFx(e: FxEvent) {
  listeners.forEach((l) => l(e));
}

export function onFx(listener: (e: FxEvent) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
