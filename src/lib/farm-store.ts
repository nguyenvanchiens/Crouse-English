"use client";

import { useSyncExternalStore } from "react";
import { emptyFarm, parseFarm, type FarmState } from "./farm";

/** The farm, kept on this device next to the learner's progress (its points live in the progress store). */
const KEY = "ce:farm:v1";
const SERVER = emptyFarm();
let cache: FarmState | null = null;
const listeners = new Set<() => void>();

function read(): FarmState {
  if (cache) return cache;
  try {
    cache = parseFarm(window.localStorage.getItem(KEY));
  } catch {
    cache = emptyFarm();
  }
  return cache;
}

/** Applies a change to the farm and saves it; returns the new state. */
export function updateFarm(change: (f: FarmState) => FarmState): FarmState {
  const now = read();
  const next = change(now);
  if (next === now) return now;
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage unavailable: the farm lasts for this visit
  }
  listeners.forEach((l) => l());
  return next;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useFarm(): FarmState {
  return useSyncExternalStore(subscribe, read, () => SERVER);
}
