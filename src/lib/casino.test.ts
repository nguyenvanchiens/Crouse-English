import { describe, expect, it } from "vitest";
import { CASINO_PHRASES, CUPS, DICE_PAYS, FLIGHT, SLOT_SYMBOLS } from "@/content/casino";
import {
  cashOutCall,
  flewAwayCall,
  flightAt,
  flightCrash,
  flightMark,
  flightTime,
  multiplierWord,
  SICBO_SPOTS,
  sicboCall,
  sicboReturn,
  cardName,
  casinoLucky,
  colourOf,
  diceCall,
  diceReturn,
  hiloStep,
  hiloWon,
  numberWord,
  payOfBets,
  blackjackEnd,
  cupsCall,
  cupsShuffle,
  canStand,
  dealerDraws,
  drawCard,
  handTotal,
  isBust,
  isCharlie,
  natural,
  rouletteCall,
  rouletteReturn,
  slotsCall,
  slotsReturn,
  slotsRtp,
  spinWheel,
} from "./casino";
import { seeded } from "./race";

const sym = (id: string) => SLOT_SYMBOLS.find((s) => s.id === id)!;

describe("casino tables", () => {
  it("says numbers as written", () => {
    expect(numberWord(0)).toBe("zero");
    expect(numberWord(13)).toBe("thirteen");
    expect(numberWord(20)).toBe("twenty");
    expect(numberWord(36)).toBe("thirty-six");
  });

  it("pays roulette bets, the house keeping zero", () => {
    expect(rouletteReturn({ kind: "red" }, 1)).toBe(2);
    expect(rouletteReturn({ kind: "black" }, 1)).toBe(0);
    expect(rouletteReturn({ kind: "even" }, 0)).toBe(0);
    expect(rouletteReturn({ kind: "high" }, 19)).toBe(2);
    expect(rouletteReturn({ kind: "low" }, 18)).toBe(2);
    expect(rouletteReturn({ kind: "number", n: 0 }, 0)).toBe(36);
    expect(colourOf(0)).toBe("green");
    expect(rouletteCall(23)).toBe("Twenty-three, red, odd.");
    // every bet returns 36/37 in the long run
    for (const bet of [{ kind: "red" as const }, { kind: "odd" as const }, { kind: "number" as const, n: 7 }]) {
      let total = 0;
      for (let n = 0; n <= 36; n++) total += rouletteReturn(bet, n);
      expect(total).toBe(36);
    }
    const rand = seeded(5);
    for (let k = 0; k < 500; k++) {
      const n = spinWheel(rand);
      expect(n >= 0 && n <= 36).toBe(true);
    }
  });

  it("prices higher or lower below a fair bet, and a tie loses", () => {
    expect(cardName({ rank: 10, suit: 0 })).toBe("the queen of hearts");
    expect(hiloStep(12, true)).toBe(0);
    expect(hiloStep(0, true)).toBeCloseTo(1.02, 2);
    expect(hiloStep(6, true)).toBeCloseTo(2.05, 2);
    for (let r = 0; r < 13; r++)
      for (const up of [true, false]) {
        const s = hiloStep(r, up);
        const p = (up ? 12 - r : r) / 13;
        if (p) expect(s * p).toBeLessThan(1);
      }
    expect(hiloWon({ rank: 5, suit: 0 }, { rank: 5, suit: 1 }, true)).toBe(false);
    expect(hiloWon({ rank: 5, suit: 0 }, { rank: 5, suit: 1 }, false)).toBe(false);
  });

  it("pays slots and keeps a house share", () => {
    expect(slotsReturn([sym("bell"), sym("bell"), sym("bell")])).toBe(sym("bell").pays);
    expect(slotsReturn([sym("cherry"), sym("cherry"), sym("star")])).toBe(2);
    expect(slotsReturn([sym("star"), sym("cherry"), sym("cherry")])).toBe(0);
    expect(slotsCall([sym("seven"), sym("seven"), sym("seven")])).toBe("Three sevens! Jackpot!");
    expect(slotsCall([sym("lemon"), sym("star"), sym("grapes")])).toBe("A lemon, a star and a bunch of grapes.");
    const rtp = slotsRtp();
    expect(rtp).toBeGreaterThan(0.85);
    expect(rtp).toBeLessThan(0.97);
  });

  it("pays dice and keeps a house share", () => {
    expect(diceReturn("over", [6, 2])).toBe(DICE_PAYS.over);
    expect(diceReturn("over", [5, 2])).toBe(0);
    expect(diceReturn("seven", [5, 2])).toBe(DICE_PAYS.seven);
    expect(diceCall([1, 1])).toBe("One and one: snake eyes!");
    expect(diceCall([5, 2])).toBe("Five and two: seven!");
    let over = 0;
    let seven = 0;
    for (let a = 1; a <= 6; a++)
      for (let b = 1; b <= 6; b++) {
        over += diceReturn("over", [a, b]);
        seven += diceReturn("seven", [a, b]);
      }
    expect(over / 36).toBeLessThan(1);
    expect(seven / 36).toBeLessThan(1);
  });

  it("pays several stakes on one round together", () => {
    // red and 17: 17 is black, so only the number pays
    expect(payOfBets([{ stake: 10, returns: 0 }, { stake: 5, returns: 36 }], false)).toBe(180);
    // red and black on a red number: 20 staked, 20 back
    expect(payOfBets([{ stake: 10, returns: 2 }, { stake: 10, returns: 0 }], false)).toBe(20);
    // a right lucky phrase: a tenth more, rounded down
    expect(payOfBets([{ stake: 10, returns: 2 }, { stake: 10, returns: 2.3 }], true)).toBe(47);
    // no cap on a day's winnings: a big number pays in full
    expect(payOfBets([{ stake: 500, returns: 36 }], false)).toBe(18000);
    expect(payOfBets([{ stake: 10, returns: 0 }], true)).toBe(0);
    expect(payOfBets([], false)).toBe(0);
  });

  it("counts a blackjack hand, aces as eleven or one", () => {
    const c = (rank: number) => ({ rank, suit: 0 });
    const A = 12, K = 11, TEN = 8;
    expect(handTotal([c(A), c(K)])).toBe(21);
    expect(handTotal([c(A), c(A)])).toBe(12);
    expect(handTotal([c(A), c(4), c(K)])).toBe(17);
    expect(natural([c(A), c(A)])).toBe(2);
    expect(natural([c(A), c(TEN)])).toBe(1);
    expect(natural([c(A), c(5)])).toBe(0);
    expect(natural([c(A), c(K), c(0)])).toBe(0);
    // a card of rank index n is worth n + 2: c(3) a five, c(4) a six
    expect(canStand([c(K), c(3)])).toBe(false);
    expect(canStand([c(K), c(4)])).toBe(true);
    expect(dealerDraws([c(K), c(4)])).toBe(true);
    expect(dealerDraws([c(K), c(5)])).toBe(false);
    expect(isCharlie([c(0), c(0), c(0), c(1), c(2)])).toBe(true);
    expect(isBust([c(K), c(K), c(0)])).toBe(true);
  });

  it("ends a blackjack hand as xì dách does", () => {
    const c = (rank: number) => ({ rank, suit: 1 });
    expect(blackjackEnd([c(12), c(12)], [c(12), c(11)])).toMatchObject({ end: "aces", returns: 3 });
    expect(blackjackEnd([c(12), c(11)], [c(8), c(9)])).toMatchObject({ end: "blackjack", returns: 2.5 });
    expect(blackjackEnd([c(8), c(9)], [c(12), c(9)])).toMatchObject({ end: "dealer-blackjack", returns: 0 });
    expect(blackjackEnd([c(12), c(9)], [c(12), c(10)])).toMatchObject({ end: "both-natural", returns: 1 });
    expect(blackjackEnd([c(11), c(11), c(2)], [c(8), c(9)])).toMatchObject({ end: "bust", returns: 0, call: "Twenty-four. Bust!" });
    expect(blackjackEnd([c(0), c(0), c(0), c(1), c(2)], [c(11), c(9)])).toMatchObject({ end: "charlie", returns: 2.5 });
    expect(blackjackEnd([c(11), c(7)], [c(11), c(4), c(9)])).toMatchObject({ end: "dealer-bust", returns: 2 });
    expect(blackjackEnd([c(11), c(7)], [c(11), c(6)])).toMatchObject({ end: "higher", returns: 2, call: "Nineteen beats eighteen. You win!" });
    expect(blackjackEnd([c(11), c(6)], [c(11), c(8)])).toMatchObject({ end: "lower", returns: 0 });
    expect(blackjackEnd([c(11), c(7)], [c(9), c(7)])).toMatchObject({ end: "push", returns: 1, call: "Nineteen each. It's a push." });
  });

  it("keeps blackjack's return under the stake for a sensible player", () => {
    const rand = seeded(21);
    let back = 0;
    const N = 60000;
    for (let k = 0; k < N; k++) {
      const p = [drawCard(rand), drawCard(rand)];
      const d = [drawCard(rand), drawCard(rand)];
      if (!natural(p) && !natural(d)) {
        // draw to seventeen, or to five cards
        while (handTotal(p) < 17 && p.length < 5) p.push(drawCard(rand));
        if (!isBust(p) && !isCharlie(p)) while (dealerDraws(d)) d.push(drawCard(rand));
      }
      back += blackjackEnd(p, d).returns;
    }
    expect(back / N).toBeGreaterThan(0.85);
    expect(back / N).toBeLessThan(1);
  });

  it("swaps two of the three cups each time, and a blind guess loses in the long run", () => {
    const rand = seeded(5);
    const swaps = cupsShuffle(rand, 300);
    expect(swaps).toHaveLength(300);
    for (const [a, b] of swaps) {
      expect(a).not.toBe(b);
      expect([0, 1, 2]).toContain(a);
      expect([0, 1, 2]).toContain(b);
    }
    // all three kinds of swap come up
    expect(new Set(swaps.map((s) => s.join()))).toHaveProperty("size", 3);
    expect(CUPS.pays / 3).toBeLessThan(1);
    expect(cupsCall(true, 0)).toBe("It's under the left cup. You win!");
    expect(cupsCall(false, 2)).toBe("Not there! It was under the right cup.");
  });

  it("asks a lucky phrase with its meaning among three", () => {
    const rand = seeded(9);
    for (let k = 0; k < 30; k++) {
      const q = casinoLucky(rand);
      expect(q.choices).toHaveLength(3);
      expect(new Set(q.choices).size).toBe(3);
      expect(q.choices[q.answer]).toBe(q.phrase.vi);
      expect(CASINO_PHRASES).toContain(q.phrase);
    }
  });
});

describe("sic bo", () => {
  const all: [number, number, number][] = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (let c = 1; c <= 6; c++) all.push([a, b, c]);

  it("pays every spot a little under a fair price, over all 216 throws", () => {
    expect(SICBO_SPOTS).toHaveLength(5 + 18 + 14 + 15);
    expect(new Set(SICBO_SPOTS).size).toBe(SICBO_SPOTS.length);
    for (const spot of SICBO_SPOTS) {
      const back = all.reduce((s, d) => s + sicboReturn(spot, d), 0) / all.length;
      expect(back, spot).toBeGreaterThan(0.8);
      expect(back, spot).toBeLessThan(1);
    }
  });

  it("reads a throw as a real table does", () => {
    // big and small, odd and even, lose on a triple
    expect(sicboReturn("big", [2, 5, 6])).toBe(2);
    expect(sicboReturn("small", [2, 5, 6])).toBe(0);
    expect(sicboReturn("odd", [2, 5, 6])).toBe(2);
    expect(sicboReturn("big", [4, 4, 4])).toBe(0);
    expect(sicboReturn("small", [1, 1, 1])).toBe(0);
    expect(sicboReturn("any", [4, 4, 4])).toBe(31);
    expect(sicboReturn("t4", [4, 4, 4])).toBe(181);
    expect(sicboReturn("t4", [4, 4, 5])).toBe(0);
    // a double counts in a triple too
    expect(sicboReturn("d4", [4, 4, 5])).toBe(11);
    expect(sicboReturn("d4", [4, 4, 4])).toBe(11);
    expect(sicboReturn("d4", [4, 5, 6])).toBe(0);
    expect(sicboReturn("s13", [2, 5, 6])).toBe(9);
    expect(sicboReturn("s4", [1, 1, 2])).toBe(61);
    expect(sicboReturn("c25", [2, 5, 6])).toBe(6);
    expect(sicboReturn("c25", [2, 2, 6])).toBe(0);
    // one number pays by how many dice show it
    expect(sicboReturn("n4", [4, 1, 2])).toBe(2);
    expect(sicboReturn("n4", [4, 4, 2])).toBe(3);
    expect(sicboReturn("n4", [4, 4, 4])).toBe(4);
    expect(sicboReturn("n4", [1, 2, 3])).toBe(0);
  });

  it("calls the throw in English, low to high", () => {
    expect(sicboCall([6, 2, 5]).en).toBe("Two, five and six: thirteen. Big!");
    expect(sicboCall([1, 1, 3]).en).toBe("One, one and three: five. Small!");
    expect(sicboCall([4, 4, 4]).en).toBe("Triple fours! Twelve. The house takes big and small.");
    expect(sicboCall([6, 2, 5]).vi).toBe("13 điểm · Tài, lẻ");
  });
});

describe("the flight game", () => {
  // evenly spread draws stand in for the dice: exact shares, no luck in the test
  const N = 100000;
  const crashes = Array.from({ length: N }, (_, k) => flightCrash(() => (k + 0.5) / N));

  it("returns a little under 97% at any cash-out, and flies away at once 4 times in 100", () => {
    for (const x of [1.01, 1.5, 2, 3, 5, 10, 50]) {
      const back = (crashes.filter((c) => c > x).length * x) / N;
      expect(back, String(x)).toBeGreaterThan(0.94);
      expect(back, String(x)).toBeLessThanOrEqual(0.97);
    }
    const once = crashes.filter((c) => c === 1).length / N;
    expect(once).toBeGreaterThan(0.035);
    expect(once).toBeLessThan(0.045);
    expect(Math.max(...crashes)).toBeLessThanOrEqual(FLIGHT.top);
  });

  it("climbs from 1.00× along its curve", () => {
    expect(flightAt(0)).toBe(1);
    expect(flightAt(flightTime(2) + 1)).toBe(2);
    expect(flightAt(flightTime(10) + 1)).toBe(10);
    expect(flightMark(2.5)).toBe("2.50×");
  });

  it("says a multiplier as it is said in English", () => {
    expect(multiplierWord(2.35)).toBe("two point three five");
    expect(multiplierWord(2.5)).toBe("two point five");
    expect(multiplierWord(1.05)).toBe("one point zero five");
    expect(multiplierWord(10)).toBe("ten");
    expect(multiplierWord(105.2)).toBe("one hundred and five point two");
    expect(multiplierWord(1200)).toBe("one thousand two hundred");
    expect(cashOutCall(2.1).en).toBe("Cashed out at two point one times!");
    expect(flewAwayCall(1, null).en).toBe("It flew away at once!");
    expect(flewAwayCall(5.3, 2.1)).toEqual({ en: "It flew away at five point three!", vi: "Bay mất ở 5,30× · bạn đã chốt ở 2,10×" });
  });
});
