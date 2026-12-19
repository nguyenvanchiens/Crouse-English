import { describe, expect, it } from "vitest";
import { RACE, RACE_PHRASES, RUNNERS } from "@/content/race";
import { closedWhy, commentary, lineup, luckyQuestion, makeRace, maxStake, oddsOf, payout, positionAt, seeded, standing } from "./race";

describe("race track", () => {
  it("gives the same numbers for the same seed", () => {
    const a = seeded(42);
    const b = seeded(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(makeRace(7, 20)).toEqual(makeRace(7, 20));
  });

  it("offers odds from honest chances, the track's share kept", () => {
    for (let s = 1; s < 50; s++) {
      const field = lineup(seeded(s));
      expect(field).toHaveLength(RUNNERS.length);
      expect(field.reduce((a, e) => a + e.p, 0)).toBeCloseTo(1, 9);
      for (const e of field) {
        expect(e.odds).toBeGreaterThanOrEqual(RACE.minOdds);
        expect(e.odds).toBeLessThanOrEqual(RACE.maxOdds);
        // a bet pays back no more than 90% in the long run (unless the shortest odds lift a sure thing)
        if (e.odds > RACE.minOdds) expect(e.odds * e.p).toBeLessThanOrEqual(RACE.pays + 1e-9);
      }
    }
    expect(oddsOf(0.5)).toBe(1.8);
    expect(oddsOf(0.001)).toBe(RACE.maxOdds);
  });

  it("runs every lane to the line, the winner first, all in before the end", () => {
    for (const secs of [20, 45]) {
      for (let s = 1; s < 16; s++) {
        const r = makeRace(s, secs);
        expect(r.secs).toBe(secs);
        expect([...r.order].sort()).toEqual(RUNNERS.map((_, i) => i));
        const times = r.order.map((lane) => r.finish[lane]);
        for (let k = 1; k < times.length; k++) expect(times[k]).toBeGreaterThan(times[k - 1]);
        expect(times.at(-1)!).toBeLessThanOrEqual(secs - 0.4);
        for (let lane = 0; lane < RUNNERS.length; lane++) {
          expect(positionAt(r, lane, 0)).toBe(0);
          expect(positionAt(r, lane, r.finish[lane])).toBe(1);
          let last = 0;
          for (let t = 0; t <= r.finish[lane]; t += 0.25) {
            const at = positionAt(r, lane, t);
            expect(at).toBeGreaterThanOrEqual(last - 1e-9);
            last = at;
          }
        }
        expect(standing(r, secs)).toEqual(r.order);
      }
    }
  });

  it("never goes under the shortest race", () => {
    expect(makeRace(3, 5).secs).toBe(RACE.durations[0]);
  });

  it("lets each runner win about as often as its chance says", () => {
    const field = lineup(seeded(99));
    const wins = new Array(RUNNERS.length).fill(0);
    const n = 4000;
    for (let s = 0; s < n; s++) wins[makeRace(1000 + s, 20, field).order[0]]++;
    field.forEach((e, i) => expect(Math.abs(wins[i] / n - e.p)).toBeLessThan(0.03));
  });

  it("calls the race from the start to the winner, in order", () => {
    for (let s = 1; s < 30; s++) {
      const r = makeRace(s, 30);
      const calls = commentary(r);
      expect(calls[0].en).toBe("And they're off!");
      for (let k = 1; k < calls.length; k++) expect(calls[k].at).toBeGreaterThanOrEqual(calls[k - 1].at);
      const name = RUNNERS[r.order[0]].name;
      expect(calls.some((c) => c.en.includes(name) && /wins/.test(c.en))).toBe(true);
      expect(calls.every((c) => c.at <= r.secs)).toBe(true);
    }
  });

  it("keeps a bet within the coins, the most a bet may be, and the day's limits", () => {
    const room = { balance: 500, net: 0, winCap: 100 };
    expect(maxStake(room, 2, false)).toBe(RACE.maxStake);
    expect(maxStake({ ...room, balance: 12 }, 2, false)).toBe(12);
    // a long shot may only win what is left of the day
    expect(maxStake(room, 11, false)).toBe(10);
    expect(maxStake({ ...room, net: 60 }, 3, false)).toBe(20);
    // losing: the loss limit
    expect(maxStake({ ...room, net: -130 }, 2, false)).toBe(20);
    // the lucky tenth counts towards what could be won
    expect(maxStake(room, 11, true)).toBe(9);
    expect(closedWhy(room)).toBeNull();
    expect(closedWhy({ ...room, net: 100 })).toBe("won");
    expect(closedWhy({ ...room, net: -RACE.lossCap })).toBe("lost");
    expect(closedWhy({ ...room, net: -RACE.lossCap + RACE.minStake })).toBeNull();
  });

  it("pays the stake times the odds, a tenth more when lucky", () => {
    expect(payout(20, 4.7, false)).toBe(94);
    expect(payout(20, 4.7, true)).toBe(103);
  });

  it("asks a racing phrase with its meaning among two others", () => {
    for (let s = 1; s < 40; s++) {
      const q = luckyQuestion(seeded(s));
      expect(new Set(q.choices).size).toBe(3);
      expect(q.choices[q.answer]).toBe(q.phrase.vi);
      expect(RACE_PHRASES).toContain(q.phrase);
    }
  });
});
