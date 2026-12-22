/**
 * The farm's sky, from the learner's own clock: the part of the day, how dark it is, and the weather, which
 * changes every three hours and is the same for everyone at the same hour. Rain waters what is growing.
 */
import { canWater, water, type FarmState } from "./farm";

export type Phase = "morning" | "afternoon" | "evening" | "night";
export type Weather = "sunny" | "cloudy" | "rainy" | "foggy";

export function phaseAt(d: Date): Phase {
  const h = d.getHours();
  if (h >= 5 && h < 11) return "morning";
  if (h >= 11 && h < 17) return "afternoon";
  if (h >= 17 && h < 20) return "evening";
  return "night";
}

/** 0 in daylight to NIGHT at night, fading in from 17:30 to 19:30 and out from 5:00 to 6:30 */
export const NIGHT = 0.5;
export function darkness(d: Date): number {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h >= 19.5 || h < 5) return NIGHT;
  if (h >= 17.5) return ((h - 17.5) / 2) * NIGHT;
  if (h < 6.5) return (1 - (h - 5) / 1.5) * NIGHT;
  return 0;
}

const hash = (n: number) => {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** the weather for the three hours around a moment, in local time */
export function weatherAt(now: number): Weather {
  const d = new Date(now);
  const block = Math.floor((now - d.getTimezoneOffset() * 60_000) / (3 * 3_600_000));
  const n = hash(block);
  if (n < 0.55) return "sunny";
  if (n < 0.75) return "cloudy";
  if (n < 0.9) return "rainy";
  // fog belongs to the early hours; later in the day it lifts to cloud
  return phaseAt(d) === "morning" || phaseAt(d) === "night" ? "foggy" : "cloudy";
}

/** the weather's word for the sky as it looks: a sunny night is a clear one, and the festival's rain falls as snow */
export const skyWord = (w: Weather, p: Phase, snow = false): string => (w === "sunny" && p === "night" ? "clear" : w === "rainy" && snow ? "snowy" : w);

/** Rain waters every growing plot that has not been watered; the indexes it watered come back too. */
export function rainWater(f: FarmState, now: number): { farm: FarmState; watered: number[] } {
  let farm = f;
  const watered: number[] = [];
  f.plots.forEach((_, i) => {
    if (canWater(farm, i, now)) {
      farm = water(farm, i, now);
      watered.push(i);
    }
  });
  return { farm, watered };
}
