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
