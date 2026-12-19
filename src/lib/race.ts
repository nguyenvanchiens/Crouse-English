/**
 * The race track's races, worked out in full from a seed before the gates open: the day's form and odds, who
 * wins (drawn by each runner's chance, so the odds are honest), the order behind, when each crosses the line,
 * how each runs on the way (so the lead can change), and what the commentator says when. Pure: the same seed
 * gives the same race.
 */
import { RACE, RACE_PHRASES, RUNNERS, type RacePhrase, type RaceStyle } from "@/content/race";

/** a small seeded random generator (mulberry32): numbers in [0, 1) */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Entry {
  /** index into RUNNERS (and the lane) */
  i: number;
  /** the chance it wins, all of them adding up to 1 */
  p: number;
  /** what one coin staked on it pays back when it wins */
  odds: number;
}

export interface Race {
  seed: number;
  /** how long the race lasts, in seconds */
  secs: number;
  entries: Entry[];
  /** the lanes, first past the line first */
  order: number[];
  /** when each lane crosses the line, in seconds */
  finish: number[];
  /** how far each lane runs in each eighth of its race (adding up to 1) */
  legs: number[][];
}

const LEGS = 8;
const SHAPE: Record<RaceStyle, number[]> = {
  sprinter: [1.45, 1.35, 1.2, 1.05, 0.9, 0.8, 0.75, 0.7],
  stayer: [0.72, 0.78, 0.85, 0.95, 1.05, 1.2, 1.3, 1.4],
  steady: [1, 1, 1, 1, 1, 1, 1, 1],
  wild: [1, 1, 1, 1, 1, 1, 1, 1],
};

/** the odds a chance is offered at: the track's share kept, cut down to a tenth, within the shortest and longest */
export const oddsOf = (p: number) => Math.min(RACE.maxOdds, Math.max(RACE.minOdds, Math.floor((RACE.pays / p) * 10) / 10));

/** the day's form: each runner's strength times a little luck, its chance the share of the strengths (sharpened) */
export function lineup(rand: () => number): Entry[] {
  const strength = RUNNERS.map((r) => (r.base * (0.8 + rand() * 0.4)) ** 3);
  const sum = strength.reduce((a, b) => a + b, 0);
  return strength.map((s, i) => ({ i, p: s / sum, odds: oddsOf(s / sum) }));
}

/** one of the indices, each by its weight */
function draw(rand: () => number, weights: number[]): number {
  const sum = weights.reduce((a, b) => a + b, 0);
  let roll = rand() * sum;
  for (let k = 0; k < weights.length; k++) {
    roll -= weights[k];
    if (roll < 0) return k;
  }
  return weights.length - 1;
}

/**
 * The whole race from a seed, lasting secs seconds (at least the shortest race), with the lineup given (as shown
 * before the bets, from a seed of its own) or drawn from this seed.
 */
export function makeRace(seed: number, secs: number, given?: Entry[]): Race {
  const rand = seeded(seed);
  const len = Math.max(RACE.durations[0], Math.round(secs));
  const entries = given ?? lineup(rand);
  // the order past the line: the winner by its chance, then each next place by the chances of those left
  const left = entries.map((e) => e.i);
  const order: number[] = [];
  while (left.length) {
    const k = draw(rand, left.map((i) => entries[i].p));
    order.push(left.splice(k, 1)[0]);
  }
  // the gaps between the places, a close second now and then, all of them in by half a second before the end
  const gaps = order.map((_, place) => (place === 0 ? 0 : place === 1 ? (rand() < 0.3 ? 0.04 + rand() * 0.1 : 0.25 + rand() * 0.9) : 0.15 + rand() * 0.7));
  const spread = gaps.reduce((a, b) => a + b, 0);
  const squeeze = Math.min(1, 3 / spread);
  const finish: number[] = new Array(RUNNERS.length).fill(0);
  let t = len - 0.5 - spread * squeeze;
  order.forEach((lane, place) => {
    t += gaps[place] * squeeze;
    finish[lane] = t;
  });
  const legs = RUNNERS.map((r) => {
    const noise = r.style === "wild" ? 0.9 : 0.45;
    const w = SHAPE[r.style].map((s) => Math.max(0.35, s * (1 + (rand() - 0.5) * noise)));
    const sum = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / sum);
  });
  return { seed, secs: len, entries, order, finish, legs };
}

/** how far a lane has run at time t (seconds since the start): 0 at the gate, 1 at the line and after */
export function positionAt(race: Race, lane: number, t: number): number {
  const end = race.finish[lane];
  if (t <= 0) return 0;
  if (t >= end) return 1;
  const leg = end / LEGS;
  const k = Math.floor(t / leg);
  let d = 0;
  for (let j = 0; j < k; j++) d += race.legs[lane][j];
  // away from the gate a little slowly, then at speed
  const into = (t - k * leg) / leg;
  const part = k === 0 ? into * into * 0.5 + into * 0.5 : into;
  return Math.min(1, d + race.legs[lane][k] * part);
}

/** the lanes in race order at time t: those past the line by when they crossed, the rest by how far they are */
export function standing(race: Race, t: number): number[] {
  return RUNNERS.map((_, i) => i).sort((a, b) => {
    const fa = race.finish[a] <= t;
    const fb = race.finish[b] <= t;
    if (fa && fb) return race.finish[a] - race.finish[b];
    if (fa !== fb) return fa ? -1 : 1;
    return positionAt(race, b, t) - positionAt(race, a, t);
  });
}

export interface Call {
  /** seconds since the start */
  at: number;
  en: string;
  vi: string;
}

const nameOf = (lane: number) => RUNNERS[lane].name;

/** what the commentator says, and when: the start, changes of lead, halfway, the home stretch and the finish */
export function commentary(race: Race): Call[] {
  const first = race.finish[race.order[0]];
  const calls: Call[] = [{ at: 0, en: "And they're off!", vi: "Xuất phát rồi!" }];
  let leader = -1;
  let lastAt = 0;
  const halfway = first * 0.5;
  const stretch = first * 0.8;
  let saidHalf = false;
  let saidStretch = false;
  for (let t = 1; t < first - 0.8; t += 0.25) {
    const [a, b] = standing(race, t);
    if (!saidHalf && t >= halfway) {
      saidHalf = true;
      const gap = positionAt(race, a, t) - positionAt(race, b, t);
      calls.push(
        gap < 0.02
          ? { at: t, en: `Halfway, and ${nameOf(a)} and ${nameOf(b)} are neck and neck!`, vi: `Đã qua nửa đường, ${nameOf(a)} và ${nameOf(b)} đang ngang ngửa nhau!` }
          : { at: t, en: `Halfway, and ${nameOf(a)} is out in front.`, vi: `Đã qua nửa đường, ${nameOf(a)} đang dẫn đầu.` },
      );
      lastAt = t;
      leader = a;
      continue;
    }
    if (!saidStretch && t >= stretch) {
      saidStretch = true;
      calls.push({ at: t, en: "Into the home stretch!", vi: "Vào chặng nước rút!" });
      lastAt = t;
      continue;
    }
    if (leader < 0) {
      if (t >= 2) {
        calls.push({ at: t, en: `${nameOf(a)} is off to a flying start!`, vi: `${nameOf(a)} khởi đầu rất suôn sẻ!` });
        lastAt = t;
        leader = a;
      }
      continue;
    }
    if (a !== leader && t - lastAt >= 2.5) {
      calls.push({ at: t, en: `${nameOf(a)} pulls ahead!`, vi: `${nameOf(a)} vượt lên phía trước!` });
      lastAt = t;
    }
    if (a !== leader) leader = a;
  }
  const [w, second] = race.order;
  const close = race.finish[second] - first < 0.2;
  calls.push(
    close
      ? { at: first, en: `It's a photo finish! ${nameOf(w)} wins by a nose!`, vi: `Về đích sát nút! ${nameOf(w)} thắng, chỉ hơn một chút!` }
      : { at: first, en: `${nameOf(w)} wins the race!`, vi: `${nameOf(w)} thắng cuộc đua!` },
  );
  const odds = race.entries[w].odds;
  if (RUNNERS[w].id === "tortoise") calls.push({ at: first + 0.9, en: "Slow and steady wins the race!", vi: "Chậm mà chắc thì thắng!" });
  else if (odds >= 8) calls.push({ at: first + 0.9, en: `What a dark horse! ${nameOf(w)} was a long shot.`, vi: `Đúng là ngựa ô! Ít ai tin ${nameOf(w)} sẽ thắng.` });
  return calls;
}

/* ---- bets */

export interface BetRoom {
  /** coins the learner has */
  balance: number;
  /** what the day's betting has brought so far: paid out less staked (below 0 when losing) */
  net: number;
  /** what may be won a day, net */
  winCap: number;
}

/** what a bet pays back when its runner wins (the stake with it), the lucky question's extra included */
export const payout = (stake: number, odds: number, lucky: boolean) => Math.floor(stake * odds * (lucky ? RACE.lucky : 1));

/**
 * The most that may be staked on a runner at these odds: no more than the learner has, nor the most a bet may be,
 * nor what would take the day past the loss limit, nor what could win more than is left of the day's winnings.
 * Below RACE.minStake: no bet on it.
 */
export function maxStake(room: BetRoom, odds: number, lucky: boolean): number {
  const gain = odds * (lucky ? RACE.lucky : 1) - 1;
  const byWin = gain > 0 ? Math.floor((room.winCap - room.net) / gain) : RACE.maxStake;
  return Math.max(0, Math.min(RACE.maxStake, room.balance, RACE.lossCap + room.net, byWin));
}

/** why there is no betting today, if there is none: the day's winnings or losses are at their limit */
export function closedWhy(room: BetRoom): "won" | "lost" | null {
  if (room.net >= room.winCap) return "won";
  if (room.net <= -RACE.lossCap + RACE.minStake - 1) return "lost";
  return null;
}

/** the lucky question of a race: a racing phrase and three meanings to choose from, the right one among them */
export interface Lucky {
  phrase: RacePhrase;
  choices: string[];
  answer: number;
}

export function luckyQuestion(rand: () => number): Lucky {
  const pick = Math.floor(rand() * RACE_PHRASES.length);
  const phrase = RACE_PHRASES[pick];
  const others = RACE_PHRASES.filter((_, k) => k !== pick);
  const wrong: string[] = [];
  while (wrong.length < 2) {
    const o = others.splice(Math.floor(rand() * others.length), 1)[0];
    wrong.push(o.vi);
  }
  const answer = Math.floor(rand() * 3);
  const choices = [...wrong];
  choices.splice(answer, 0, phrase.vi);
  return { phrase, choices, answer };
}
