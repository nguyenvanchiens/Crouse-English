/**
 * Learning points: earned for finishing things, spent in the rewards shop (/doi-qua).
 * Every award has a key, so the same achievement never pays twice (re-doing a lesson
 * earns nothing new). Pure functions, no storage.
 */

export const POINTS = {
  /** first finish of a lesson */
  lesson: 20,
  /** first finish of a chapter review */
  review: 30,
  /** best score reaches 80% / 100% on a lesson, review or test */
  score80: 10,
  score100: 10,
  /** passing the end-of-course test (certificate) */
  finalPass: 100,
  /** the first thing you finish on a given day */
  firstOfDay: 5,
  /** each word remembered in the vocabulary review, up to a daily cap */
  vocab: 1,
  vocabDailyCap: 20,
  /** points a day from the games (/tro-choi), so play tops up study instead of replacing it */
  gameDailyCap: 40,
  /** points a day from the farm (/tro-choi/nong-trai: its orders and what is sold at its stall), for the same reason */
  farmDailyCap: 60,
  /** points a day from the coins picked up in the Monster Wood, kept apart so fighting never eats into the rest */
  woodDailyCap: 40,
  /** points a day from hunting monsters in the lands beyond the farm, its own pot as the wood's */
  huntDailyCap: 200,
  /** points a day from the office by the farm (its work messages): English practice, so its own pot */
  officeDailyCap: 100,
  /** the farm's and the wood's caps are this many times higher on a day the study goal is met: play follows study */
  studyBoost: 2,
  /** first placement test */
  placement: 10,
  /** points a day from quick-practice sessions (/luyen): each pays its XP until this cap */
  sessionDailyCap: 60,
  /** each of the day's quests, once done */
  quest: 10,
  /** streak milestones in days */
  streak: { 7: 50, 30: 200, 100: 500 } as Record<number, number>,
} as const;

export interface PointEntry { at: string; amount: number; reason: string }

export interface PointsState {
  earned: number;
  spent: number;
  /** keys of one-off awards already paid */
  awarded: string[];
  /** newest first, capped */
  log: PointEntry[];
  /** words that earned points today (for the daily cap) */
  vocabToday: { day: string; n: number };
  /** points earned from the games today (for the daily cap) */
  gameToday: { day: string; n: number };
  /** points earned from farm orders today (for the daily cap) */
  farmToday: { day: string; n: number };
  /** points from the Monster Wood today (for the daily cap) */
  woodToday: { day: string; n: number };
  /** points from hunting in the lands today (for the daily cap) */
  huntToday?: { day: string; n: number };
  /** points from the office today (for the daily cap) */
  officeToday: { day: string; n: number };
  /** points from quick-practice sessions today (for the daily cap) */
  sessionToday?: { day: string; n: number };
  /** the race track today: coins staked and coins paid back (for the day's win and loss limits) */
  raceToday: { day: string; staked: number; paid: number };
  /** the casino today: coins staked and coins paid back (for the day's win limit; there is no loss limit) */
  casinoToday: { day: string; staked: number; paid: number };
}

export interface RewardsState {
  owned: string[];
  avatar: string | null;
  title: string | null;
  frame: string | null;
  /** streak freezes held: each saves the streak once when a single day is missed */
  freezes: number;
}

export const MAX_FREEZES = 3;
const LOG_SIZE = 50;

export function emptyPoints(): PointsState {
  return { earned: 0, spent: 0, awarded: [], log: [], vocabToday: { day: "", n: 0 }, gameToday: { day: "", n: 0 }, farmToday: { day: "", n: 0 }, woodToday: { day: "", n: 0 }, officeToday: { day: "", n: 0 }, raceToday: { day: "", staked: 0, paid: 0 }, casinoToday: { day: "", staked: 0, paid: 0 } };
}

export function emptyRewards(): RewardsState {
  return { owned: [], avatar: null, title: null, frame: null, freezes: 0 };
}

export const balance = (p: PointsState) => p.earned - p.spent;

function addLog(p: PointsState, amount: number, reason: string, now: Date): PointEntry[] {
  return [{ at: now.toISOString(), amount, reason }, ...p.log].slice(0, LOG_SIZE);
}

/** Pays a one-off award unless its key was already paid. */
export function award(p: PointsState, key: string, amount: number, reason: string, now: Date): PointsState {
  if (amount <= 0 || p.awarded.includes(key)) return p;
  return { ...p, earned: p.earned + amount, awarded: [...p.awarded, key], log: addLog(p, amount, reason, now) };
}

/** A game round's XP as points, up to POINTS.gameDailyCap a day; returns the points actually paid too. */
export function awardGame(p: PointsState, xp: number, today: string, now: Date): { points: PointsState; paid: number } {
  const n = p.gameToday.day === today ? p.gameToday.n : 0;
  const paid = Math.max(0, Math.min(Math.floor(xp), POINTS.gameDailyCap - n));
  if (paid === 0) return { points: p, paid };
  const [head, ...rest] = p.log;
  const reason = "Chơi trò chơi";
  const log =
    head && head.reason === reason && head.at.slice(0, 10) === now.toISOString().slice(0, 10)
      ? [{ ...head, amount: head.amount + paid, at: now.toISOString() }, ...rest]
      : addLog(p, paid, reason, now);
  return { points: { ...p, earned: p.earned + paid, log, gameToday: { day: today, n: n + paid } }, paid };
}

/**
 * Adds a log line, or adds to the day's line with the same reason (frequent small amounts), which moves up to
 * the top: a quest paid in between does not split a day's vocabulary points in two.
 */
function mergeLog(p: PointsState, amount: number, reason: string, now: Date): PointEntry[] {
  const day = now.toISOString().slice(0, 10);
  const i = p.log.findIndex((e) => e.at.slice(0, 10) === day && e.reason === reason);
  if (i === -1) return addLog(p, amount, reason, now);
  const line = p.log[i];
  return [{ ...line, amount: line.amount + amount, at: now.toISOString() }, ...p.log.slice(0, i), ...p.log.slice(i + 1)];
}

/** Spends points on something other than the rewards shop; unchanged when the balance is too low. */
export function spend(p: PointsState, amount: number, reason: string, now: Date): PointsState {
  const n = Math.floor(amount);
  if (n <= 0 || balance(p) < n) return p;
  return { ...p, spent: p.spent + n, log: mergeLog(p, -n, reason, now) };
}

/** A farm order's pay (or a sale's) as points, up to POINTS.farmDailyCap a day; returns the points actually paid too. */
export function awardFarm(
  p: PointsState,
  amount: number,
  today: string,
  now: Date,
  reason = "Giao đơn hàng ở nông trại",
  cap: number = POINTS.farmDailyCap,
): { points: PointsState; paid: number } {
  const n = p.farmToday.day === today ? p.farmToday.n : 0;
  const paid = Math.max(0, Math.min(Math.floor(amount), cap - n));
  if (paid === 0) return { points: p, paid };
  return { points: { ...p, earned: p.earned + paid, log: mergeLog(p, paid, reason, now), farmToday: { day: today, n: n + paid } }, paid };
}

/** Coins brought back from the Monster Wood as points, up to POINTS.woodDailyCap a day; returns those paid too. */
/** Coins from the monsters hunted in the lands beyond the farm, up to the hunt's daily cap; returns those paid too. */
export function awardHunt(p: PointsState, amount: number, today: string, now: Date, cap: number = POINTS.huntDailyCap): { points: PointsState; paid: number } {
  const n = p.huntToday?.day === today ? p.huntToday.n : 0;
  const paid = Math.max(0, Math.min(Math.floor(amount), cap - n));
  if (paid === 0) return { points: p, paid };
  return { points: { ...p, earned: p.earned + paid, log: mergeLog(p, paid, "Săn quái ngoài bản đồ", now), huntToday: { day: today, n: n + paid } }, paid };
}

export function awardWood(p: PointsState, amount: number, today: string, now: Date, cap: number = POINTS.woodDailyCap): { points: PointsState; paid: number } {
  const n = p.woodToday.day === today ? p.woodToday.n : 0;
  const paid = Math.max(0, Math.min(Math.floor(amount), cap - n));
  if (paid === 0) return { points: p, paid };
  return { points: { ...p, earned: p.earned + paid, log: mergeLog(p, paid, "Nhặt xu ở Rừng Quái Vật", now), woodToday: { day: today, n: n + paid } }, paid };
}

/** Work messages answered at the office, as points, up to POINTS.officeDailyCap a day; returns those paid too. */
export function awardOffice(p: PointsState, amount: number, today: string, now: Date): { points: PointsState; paid: number } {
  const n = p.officeToday.day === today ? p.officeToday.n : 0;
  const paid = Math.max(0, Math.min(Math.floor(amount), POINTS.officeDailyCap - n));
  if (paid === 0) return { points: p, paid };
  return { points: { ...p, earned: p.earned + paid, log: mergeLog(p, paid, "Trả lời việc ở văn phòng", now), officeToday: { day: today, n: n + paid } }, paid };
}

/** the race track's day so far: what was staked and paid back today */
export function raceDay(p: PointsState, today: string): { staked: number; paid: number } {
  return p.raceToday.day === today ? { staked: p.raceToday.staked, paid: p.raceToday.paid } : { staked: 0, paid: 0 };
}

/** A bet at the race track: the stake is spent (unchanged when the balance is too low). */
export function raceBet(p: PointsState, stake: number, today: string, now: Date): PointsState {
  const n = Math.floor(stake);
  if (n <= 0 || balance(p) < n) return p;
  const d = raceDay(p, today);
  return { ...p, spent: p.spent + n, log: mergeLog(p, -n, "Cược ở trường đua", now), raceToday: { day: today, staked: d.staked + n, paid: d.paid } };
}

/** A winning bet paid back at the race track (its limits were kept when it was placed). */
export function racePay(p: PointsState, amount: number, today: string, now: Date): PointsState {
  const n = Math.floor(amount);
  if (n <= 0) return p;
  const d = raceDay(p, today);
  return { ...p, earned: p.earned + n, log: mergeLog(p, n, "Thắng cược ở trường đua", now), raceToday: { day: today, staked: d.staked, paid: d.paid + n } };
}

/** the casino's day so far: what was staked and paid back today */
export function casinoDay(p: PointsState, today: string): { staked: number; paid: number } {
  const c = p.casinoToday;
  return c.day === today ? { staked: c.staked, paid: c.paid } : { staked: 0, paid: 0 };
}

/** A bet at the casino: the stake is spent (unchanged when the balance is too low). */
export function casinoBet(p: PointsState, stake: number, today: string, now: Date): PointsState {
  const n = Math.floor(stake);
  if (n <= 0 || balance(p) < n) return p;
  const d = casinoDay(p, today);
  return { ...p, spent: p.spent + n, log: mergeLog(p, -n, "Cược ở casino", now), casinoToday: { day: today, staked: d.staked + n, paid: d.paid } };
}

/** A win paid at the casino (its limit was kept when it was worked out). */
export function casinoPay(p: PointsState, amount: number, today: string, now: Date): PointsState {
  const n = Math.floor(amount);
  if (n <= 0) return p;
  const d = casinoDay(p, today);
  return { ...p, earned: p.earned + n, log: mergeLog(p, n, "Thắng ở casino", now), casinoToday: { day: today, staked: d.staked, paid: d.paid + n } };
}

/** A finished quick-practice session's XP as points, up to POINTS.sessionDailyCap a day; returns those paid too. */
export function awardSession(p: PointsState, xp: number, today: string, now: Date): { points: PointsState; paid: number } {
  const n = p.sessionToday?.day === today ? p.sessionToday.n : 0;
  const paid = Math.max(0, Math.min(Math.floor(xp), POINTS.sessionDailyCap - n));
  if (paid === 0) return { points: p, paid };
  return { points: { ...p, earned: p.earned + paid, log: mergeLog(p, paid, "Luyện nhanh", now), sessionToday: { day: today, n: n + paid } }, paid };
}

/** One point per remembered word, at most POINTS.vocabDailyCap a day. */
export function awardVocab(p: PointsState, today: string, now: Date): PointsState {
  const n = p.vocabToday.day === today ? p.vocabToday.n : 0;
  if (n >= POINTS.vocabDailyCap) return p;
  // a day's vocabulary points make one log line
  const log = mergeLog(p, POINTS.vocab, "Nhớ từ khi ôn từ vựng", now);
  return { ...p, earned: p.earned + POINTS.vocab, log, vocabToday: { day: today, n: n + 1 } };
}

export type RewardKind = "avatar" | "title" | "frame" | "freeze";
export interface Reward {
  id: string;
  kind: RewardKind;
  name: string;
  description: string;
  cost: number;
}

export type BuyResult = "ok" | "owned" | "too-poor" | "max-freezes";

export function canBuy(p: PointsState, r: RewardsState, reward: Reward): BuyResult {
  if (reward.kind === "freeze") {
    if (r.freezes >= MAX_FREEZES) return "max-freezes";
  } else if (r.owned.includes(reward.id)) {
    return "owned";
  }
  return balance(p) >= reward.cost ? "ok" : "too-poor";
}

/** Buys a reward (and equips it, for cosmetics). Returns the inputs unchanged when it can't be bought. */
export function buy(p: PointsState, r: RewardsState, reward: Reward, now: Date): { points: PointsState; rewards: RewardsState } {
  if (canBuy(p, r, reward) !== "ok") return { points: p, rewards: r };
  const points = { ...p, spent: p.spent + reward.cost, log: addLog(p, -reward.cost, `Đổi: ${reward.name}`, now) };
  if (reward.kind === "freeze") return { points, rewards: { ...r, freezes: r.freezes + 1 } };
  return { points, rewards: { ...r, owned: [...r.owned, reward.id], [reward.kind]: reward.id } };
}

/** Equips an owned cosmetic, or takes it off with null. */
export function equip(r: RewardsState, kind: Exclude<RewardKind, "freeze">, id: string | null): RewardsState {
  if (id !== null && !r.owned.includes(id)) return r;
  return { ...r, [kind]: id };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
const nonNeg = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const strOrNull = (v: unknown) => (typeof v === "string" ? v : null);

export function parsePoints(v: unknown): PointsState {
  if (!isRecord(v)) return emptyPoints();
  const vt = isRecord(v.vocabToday) ? v.vocabToday : {};
  const gt = isRecord(v.gameToday) ? v.gameToday : {};
  const ft = isRecord(v.farmToday) ? v.farmToday : {};
  const wt = isRecord(v.woodToday) ? v.woodToday : {};
  const ht = isRecord(v.huntToday) ? v.huntToday : {};
  const ot = isRecord(v.officeToday) ? v.officeToday : {};
  const rt = isRecord(v.raceToday) ? v.raceToday : {};
  const ct = isRecord(v.casinoToday) ? v.casinoToday : {};
  const st = isRecord(v.sessionToday) ? v.sessionToday : {};
  return {
    earned: nonNeg(v.earned),
    spent: Math.min(nonNeg(v.spent), nonNeg(v.earned)),
    awarded: Array.isArray(v.awarded) ? [...new Set(v.awarded.filter((k): k is string => typeof k === "string"))] : [],
    log: Array.isArray(v.log)
      ? v.log
          .filter((e): e is PointEntry => isRecord(e) && typeof e.at === "string" && typeof e.amount === "number" && typeof e.reason === "string")
          .slice(0, LOG_SIZE)
      : [],
    vocabToday: { day: typeof vt.day === "string" ? vt.day : "", n: nonNeg(vt.n) },
    gameToday: { day: typeof gt.day === "string" ? gt.day : "", n: nonNeg(gt.n) },
    farmToday: { day: typeof ft.day === "string" ? ft.day : "", n: nonNeg(ft.n) },
    woodToday: { day: typeof wt.day === "string" ? wt.day : "", n: nonNeg(wt.n) },
    // only once there has been a hunt, so an older record reads back as it was
    ...(isRecord(v.huntToday) ? { huntToday: { day: typeof ht.day === "string" ? ht.day : "", n: nonNeg(ht.n) } } : {}),
    officeToday: { day: typeof ot.day === "string" ? ot.day : "", n: nonNeg(ot.n) },
    raceToday: { day: typeof rt.day === "string" ? rt.day : "", staked: nonNeg(rt.staked), paid: nonNeg(rt.paid) },
    casinoToday: { day: typeof ct.day === "string" ? ct.day : "", staked: nonNeg(ct.staked), paid: nonNeg(ct.paid) },
    ...(isRecord(v.sessionToday) ? { sessionToday: { day: typeof st.day === "string" ? st.day : "", n: nonNeg(st.n) } } : {}),
  };
}

export function parseRewards(v: unknown): RewardsState {
  if (!isRecord(v)) return emptyRewards();
  const owned = Array.isArray(v.owned) ? [...new Set(v.owned.filter((k): k is string => typeof k === "string"))] : [];
  const pick = (x: unknown) => {
    const id = strOrNull(x);
    return id && owned.includes(id) ? id : null;
  };
  return { owned, avatar: pick(v.avatar), title: pick(v.title), frame: pick(v.frame), freezes: Math.min(nonNeg(v.freezes), MAX_FREEZES) };
}
