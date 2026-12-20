import { describe, expect, it } from "vitest";
import { CASINO_PHRASES, DICE_PAYS, SLOT_SYMBOLS } from "@/content/casino";
import {
  cardName,
  casinoLucky,
  colourOf,
  diceCall,
  diceReturn,
  hiloStep,
  hiloWon,
  numberWord,
  payOf,
  payOfBets,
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

  it("pays a win up to what is left of the day", () => {
    expect(payOf(10, 0, true, 100)).toBe(0);
    expect(payOf(10, 2, false, 100)).toBe(20);
    expect(payOf(10, 2, true, 100)).toBe(22);
    // only 5 left to win today: the stake back and 5
    expect(payOf(10, 36, false, 5)).toBe(15);
    expect(payOf(10, 36, false, -20)).toBe(10);
  });

  it("pays several stakes on one round together", () => {
    // red and 17: 17 is black, so only the number pays
    expect(payOfBets([{ stake: 10, returns: 0 }, { stake: 5, returns: 36 }], false, 1000)).toBe(180);
    // red and black on a red number: 20 staked, 20 back
    expect(payOfBets([{ stake: 10, returns: 2 }, { stake: 10, returns: 0 }], false, 0)).toBe(20);
    expect(payOfBets([{ stake: 10, returns: 2 }, { stake: 10, returns: 2.3 }], true, 1000)).toBe(47);
    // the day's cap counts all that was staked
    expect(payOfBets([{ stake: 10, returns: 36 }, { stake: 10, returns: 0 }], false, 5)).toBe(25);
    expect(payOfBets([{ stake: 10, returns: 0 }], true, 100)).toBe(0);
    expect(payOfBets([], false, 100)).toBe(0);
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
