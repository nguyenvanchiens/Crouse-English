/** the day's finds picked up in the lands beyond the farm (kept with the farm) */
export interface WildDay {
  day: string;
  /** what was picked up today, by "<land>:<spot>" */
  taken: string[];
}
export const emptyWild = (): WildDay => ({ day: "", taken: [] });
export function parseWild(v: unknown): WildDay {
  if (typeof v !== "object" || v === null) return emptyWild();
  const r = v as Record<string, unknown>;
  return { day: typeof r.day === "string" ? r.day : "", taken: Array.isArray(r.taken) ? [...new Set(r.taken.filter((x): x is string => typeof x === "string"))] : [] };
}

/** hunting in the lands: the hunter's experience, and the bosses felled on a day (each falls once a day) */
export interface HuntRecord {
  xp: number;
  day: string;
  bosses: string[];
}
export function parseHunt(v: unknown): HuntRecord {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return {
    xp: Math.max(0, Math.min(1e8, Math.floor(Number(o.xp) || 0))),
    day: typeof o.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.day) ? o.day : "",
    bosses: Array.isArray(o.bosses) ? o.bosses.filter((x): x is string => typeof x === "string").slice(0, 20) : [],
  };
}
/** the bosses already felled today */
export const bossesDown = (h: HuntRecord, day: string) => (h.day === day ? h.bosses : []);
