/**
 * The farm's mounts: those bought at the pet shop, the one picked to ride, and whether the farmer is on it now.
 */
import { MOUNTS, mountById } from "@/content/mounts";
import type { FarmState } from "./farm";

export interface Stable {
  /** the mounts bought */
  owned: string[];
  /** the one ridden (the last bought, or the one picked) */
  pick: string | null;
  /** the farmer is on it */
  riding: boolean;
}

export const emptyStable = (): Stable => ({ owned: [], pick: null, riding: false });

export function canBuyMount(f: FarmState, id: string, level: number): boolean {
  const m = mountById(id);
  return !!m && m.unlock <= level && !f.stable.owned.includes(id);
}

/** a mount bought: it is the one ridden, and the farmer gets on */
export function buyMount(f: FarmState, id: string, level: number): FarmState | null {
  if (!canBuyMount(f, id, level)) return null;
  return { ...f, stable: { owned: [...f.stable.owned, id], pick: id, riding: true } };
}

/** another of the mounts bought, picked to ride */
export function pickMount(f: FarmState, id: string): FarmState | null {
  if (!f.stable.owned.includes(id)) return null;
  return { ...f, stable: { ...f.stable, pick: id, riding: true } };
}

/** on or off the mount (nothing to get on without one) */
export function toggleRide(f: FarmState): FarmState {
  if (!f.stable.pick) return f;
  return { ...f, stable: { ...f.stable, riding: !f.stable.riding } };
}

/** the mount ridden now, if any */
export const ridingNow = (f: FarmState) => (f.stable.riding && f.stable.pick ? mountById(f.stable.pick) ?? null : null);

/** on a flying mount now: over the lake, the fences and the roofs */
export const flyingNow = (f: FarmState) => !!ridingNow(f)?.fly;

export function parseStable(v: unknown): Stable {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return emptyStable();
  const r = v as Record<string, unknown>;
  const owned = Array.isArray(r.owned) ? [...new Set(r.owned.filter((x): x is string => typeof x === "string" && !!mountById(x)))] : [];
  const pick = typeof r.pick === "string" && owned.includes(r.pick) ? r.pick : (owned[owned.length - 1] ?? null);
  return { owned, pick, riding: !!pick && r.riding === true };
}

/** the mounts in the shop's order, for the notebook and the shop */
export const MOUNT_IDS = MOUNTS.map((m) => m.id);
