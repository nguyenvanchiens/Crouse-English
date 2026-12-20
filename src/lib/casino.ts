/**
 * The casino's tables, worked out: what a bet pays, the dealer's English call for each result, and the lucky
 * phrase before a round. Pure: the dice come in as `rand`, so the tables can be tested.
 */
import { BLACKJACK, CASINO_PHRASES, CUP_PLACES, FLIGHT, SICBO, DICE_NAMES, DICE_PAYS, HILO_MAX_STEPS, HILO_PAYS, RANKS, RANK_MARKS, RED_NUMBERS, SLOT_SYMBOLS, SLOT_TWO_CHERRIES, SUITS, type CasinoPhrase, type SlotSymbol } from "@/content/casino";

type Rand = () => number;
const pick = (rand: Rand, n: number) => Math.min(n - 1, Math.floor(rand() * n));
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/* ---- numbers said aloud */

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
/** 0 to 99 in words, hyphenated as written: "twenty-three" */
export function numberWord(n: number): string {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)];
  return n % 10 ? `${t}-${ONES[n % 10]}` : t;
}

/* ---- roulette */

export type RouletteBet = { kind: "red" | "black" | "odd" | "even" | "low" | "high" } | { kind: "number"; n: number };
export const isRed = (n: number) => (RED_NUMBERS as readonly number[]).includes(n);
export const colourOf = (n: number): "red" | "black" | "green" => (n === 0 ? "green" : isRed(n) ? "red" : "black");
export const spinWheel = (rand: Rand) => pick(rand, 37);
/** what a bet returns, stake included: 2 stakes on an even-money bet, 36 on its number, 0 when it lost */
export function rouletteReturn(bet: RouletteBet, n: number): number {
  if (bet.kind === "number") return bet.n === n ? 36 : 0;
  if (n === 0) return 0;
  const won =
    bet.kind === "red" ? isRed(n) : bet.kind === "black" ? !isRed(n) : bet.kind === "odd" ? n % 2 === 1 : bet.kind === "even" ? n % 2 === 0 : bet.kind === "low" ? n <= 18 : n >= 19;
  return won ? 2 : 0;
}
/** the dealer's call: "Twenty-three, red, odd." (zero is only zero) */
export function rouletteCall(n: number): string {
  const word = numberWord(n);
  const head = word[0].toUpperCase() + word.slice(1);
  if (n === 0) return "Zero, green. The house wins.";
  return `${head}, ${colourOf(n)}, ${n % 2 ? "odd" : "even"}.`;
}

/* ---- higher or lower */

export interface Card {
  rank: number;
  suit: number;
}
export const drawCard = (rand: Rand): Card => ({ rank: pick(rand, RANKS.length), suit: pick(rand, SUITS.length) });
/** "the queen of hearts" */
export const cardName = (c: Card) => `the ${RANKS[c.rank]} of ${SUITS[c.suit].en}`;
export const cardMark = (c: Card) => `${RANK_MARKS[c.rank]}${SUITS[c.suit].mark}`;
/** the chance the next card is strictly higher or lower (a tie loses), from a fresh deck each draw */
export const hiloChance = (rank: number, up: boolean) => (up ? RANKS.length - 1 - rank : rank) / RANKS.length;
/** what one right guess multiplies the pot by: the fair price less the house's share, to two decimals; 0 when it cannot win */
export function hiloStep(rank: number, up: boolean): number {
  const p = hiloChance(rank, up);
  return p <= 0 ? 0 : Math.floor((HILO_PAYS / p) * 100) / 100;
}
export const hiloWon = (from: Card, to: Card, up: boolean) => (up ? to.rank > from.rank : to.rank < from.rank);
export const hiloDone = (steps: number) => steps >= HILO_MAX_STEPS;

/* ---- slots */

const REEL: SlotSymbol[] = SLOT_SYMBOLS.flatMap((s) => Array.from({ length: s.weight }, () => s));
export const spinReel = (rand: Rand): SlotSymbol => REEL[pick(rand, REEL.length)];
export const spinSlots = (rand: Rand): [SlotSymbol, SlotSymbol, SlotSymbol] => [spinReel(rand), spinReel(rand), spinReel(rand)];
/** what a spin returns, in stakes: three alike pay the symbol's price, two cherries first give two stakes */
export function slotsReturn(r: readonly SlotSymbol[]): number {
  if (r[0].id === r[1].id && r[1].id === r[2].id) return r[0].pays;
  if (r[0].id === "cherry" && r[1].id === "cherry") return SLOT_TWO_CHERRIES;
  return 0;
}
/** "Three bells!" or "Two cherries!", else what came up: "A lemon, a star and a bell." */
export function slotsCall(r: readonly SlotSymbol[]): string {
  if (r[0].id === r[1].id && r[1].id === r[2].id) return `Three ${r[0].plural}!${r[0].id === "seven" ? " Jackpot!" : ""}`;
  if (r[0].id === "cherry" && r[1].id === "cherry") return "Two cherries!";
  const a = (s: SlotSymbol) => `${/^[aeiou]/.test(s.en) ? "an" : "a"} ${s.en}`;
  const first = a(r[0]);
  return `${first[0].toUpperCase()}${first.slice(1)}, ${a(r[1])} and ${a(r[2])}.`;
}
/** the slots' long-run return, as a share of the stake */
export function slotsRtp(): number {
  const total = REEL.length;
  const three = SLOT_SYMBOLS.reduce((s, k) => s + (k.weight / total) ** 3 * k.pays, 0);
  const cherry = SLOT_SYMBOLS.find((k) => k.id === "cherry")!.weight / total;
  return three + cherry * cherry * (1 - cherry) * SLOT_TWO_CHERRIES;
}

/* ---- dice */

export type DiceBet = keyof typeof DICE_PAYS;
export const rollDice = (rand: Rand): [number, number] => [1 + pick(rand, 6), 1 + pick(rand, 6)];
/** what a bet returns, in stakes (0 when it lost) */
export function diceReturn(bet: DiceBet, d: readonly [number, number]): number {
  const sum = d[0] + d[1];
  const won = bet === "over" ? sum > 7 : bet === "under" ? sum < 7 : sum === 7;
  return won ? DICE_PAYS[bet] : 0;
}
/** "Five and two: seven!" or "One and one: snake eyes!" */
export function diceCall(d: readonly [number, number]): string {
  const sum = d[0] + d[1];
  const head = numberWord(d[0]);
  return `${head[0].toUpperCase()}${head.slice(1)} and ${numberWord(d[1])}: ${DICE_NAMES[sum] ?? numberWord(sum)}!`;
}

/* ---- sic bo: three dice. A bet is a spot on the board, named by a key: big, small, odd, even, any (any triple),
   t4 (a triple of fours), d4 (a double), s12 (a total), c25 (a two and a five), n4 (one number) */

export type SicboDice = readonly [number, number, number];
export const rollSicbo = (rand: Rand): [number, number, number] => [1 + pick(rand, 6), 1 + pick(rand, 6), 1 + pick(rand, 6)];
/** every spot on the board */
export const SICBO_SPOTS: string[] = [
  "small", "big", "odd", "even", "any",
  ...[1, 2, 3, 4, 5, 6].flatMap((n) => [`t${n}`, `d${n}`, `n${n}`]),
  ...Array.from({ length: 14 }, (_, k) => `s${k + 4}`),
  ...[1, 2, 3, 4, 5].flatMap((a) => Array.from({ length: 6 - a }, (_, k) => `c${a}${a + k + 1}`)),
];
/** what a spot returns, in stakes (0 when it lost) */
export function sicboReturn(spot: string, d: SicboDice): number {
  const sum = d[0] + d[1] + d[2];
  const triple = d[0] === d[1] && d[1] === d[2];
  const count = (n: number) => d.filter((x) => x === n).length;
  if (spot === "big") return !triple && sum >= 11 ? SICBO.even : 0;
  if (spot === "small") return !triple && sum <= 10 ? SICBO.even : 0;
  if (spot === "odd") return !triple && sum % 2 === 1 ? SICBO.even : 0;
  if (spot === "even") return !triple && sum % 2 === 0 ? SICBO.even : 0;
  if (spot === "any") return triple ? SICBO.anyTriple : 0;
  const n = Number(spot.slice(1));
  if (spot[0] === "t") return triple && d[0] === n ? SICBO.triple : 0;
  if (spot[0] === "d") return count(n) >= 2 ? SICBO.double : 0;
  if (spot[0] === "s") return sum === n ? (SICBO.total[n] ?? 0) : 0;
  if (spot[0] === "c") return count(Math.floor(n / 10)) > 0 && count(n % 10) > 0 ? SICBO.combo : 0;
  if (spot[0] === "n") return count(n) ? SICBO.single[count(n) - 1] : 0;
  return 0;
}
const PLURAL: Record<number, string> = { 1: "ones", 2: "twos", 3: "threes", 4: "fours", 5: "fives", 6: "sixes" };
/** the dealer's call, the dice from low to high: "Two, five and six: thirteen. Big!" or "Triple fours! Twelve." */
export function sicboCall(d: SicboDice): { en: string; vi: string } {
  const [a, b, c] = [...d].sort((x, y) => x - y);
  const sum = a + b + c;
  if (a === c) return { en: `Triple ${PLURAL[a]}! ${cap(numberWord(sum))}. The house takes big and small.`, vi: `Bộ ba ${a}, ${sum} điểm: Tài Xỉu đều thua` };
  const side = sum >= 11 ? "Big" : "Small";
  return { en: `${cap(numberWord(a))}, ${numberWord(b)} and ${numberWord(c)}: ${numberWord(sum)}. ${side}!`, vi: `${sum} điểm · ${sum >= 11 ? "Tài" : "Xỉu"}, ${sum % 2 ? "lẻ" : "chẵn"}` };
}

/* ---- the flight game */

/**
 * Where the plane flies away, drawn before take-off: it reaches x or more with a chance of (1 − edge) / x, so a
 * cash-out at any x returns about 97% of the stake in the long run; 4 flights in a hundred go at 1.00×, before any cash-out.
 */
export function flightCrash(rand: Rand): number {
  const r = rand();
  return Math.min(FLIGHT.top, Math.max(1, Math.floor((100 * (1 - FLIGHT.edge)) / (1 - r) + 1e-9) / 100));
}
/** the multiplier after so many milliseconds in the air, down to the hundredth */
export const flightAt = (ms: number) => Math.floor(100 * Math.exp((FLIGHT.growth * ms) / 1000) + 1e-9) / 100;
/** how long the plane takes to reach a multiplier (ms) */
export const flightTime = (m: number) => (Math.log(m) / FLIGHT.growth) * 1000;
/** a multiplier written as on the screen: 2.35×, 10.00× */
export const flightMark = (m: number) => `${m.toFixed(2)}×`;
/** 0 to 9,999 in words: "one thousand two hundred and five" */
function wholeWord(n: number): string {
  if (n < 100) return numberWord(n);
  const parts: string[] = [];
  if (n >= 1000) parts.push(`${numberWord(Math.floor(n / 1000))} thousand`);
  const h = Math.floor((n % 1000) / 100);
  if (h) parts.push(`${numberWord(h)} hundred`);
  const rest = n % 100;
  return rest ? `${parts.join(" ")} and ${numberWord(rest)}` : parts.join(" ");
}
/** a multiplier said aloud: "two point three five", "two point five", "ten" */
export function multiplierWord(m: number): string {
  const [whole, frac] = m.toFixed(2).split(".");
  const digits = frac.replace(/0+$/, "");
  return digits ? `${wholeWord(Number(whole))} point ${[...digits].map((d) => ONES[Number(d)]).join(" ")}` : wholeWord(Number(whole));
}
const viMark = (m: number) => `${m.toFixed(2).replace(".", ",")}×`;
/** the dealer's call as the learner cashes out */
export const cashOutCall = (m: number) => ({ en: `Cashed out at ${multiplierWord(m)} times!`, vi: `Chốt ở ${viMark(m)}` });
/** the dealer's call as the plane flies away, with the learner's cash-out if there was one */
export function flewAwayCall(crash: number, cashed: number | null): { en: string; vi: string } {
  const en = crash <= 1 ? "It flew away at once!" : `It flew away at ${multiplierWord(crash)}!`;
  return { en, vi: cashed ? `Bay mất ở ${viMark(crash)} · bạn đã chốt ở ${viMark(cashed)}` : `Máy bay bay mất ở ${viMark(crash)}` };
}

/* ---- cups and ball */

/** the swaps of a round: two of the three places each time */
export function cupsShuffle(rand: Rand, n: number): [number, number][] {
  const pairs: [number, number][] = [
    [0, 1],
    [1, 2],
    [0, 2],
  ];
  return Array.from({ length: n }, () => pairs[pick(rand, 3)]);
}
/** where a place is, and the dealer's call when the cup there is lifted */
export const cupPlace = (place: number) => CUP_PLACES[place] ?? CUP_PLACES[1];
export const cupsCall = (won: boolean, place: number) =>
  won ? `It's under the ${cupPlace(place).en} cup. You win!` : `Not there! It was under the ${cupPlace(place).en} cup.`;

/* ---- blackjack, played as xì dách */

/** a card's points: two to ten as they are, a face card ten, an ace eleven (one when eleven would bust) */
export const cardPoints = (c: Card) => (c.rank === 12 ? 11 : Math.min(10, c.rank + 2));
export function handTotal(cards: Card[]): number {
  let total = cards.reduce((s, c) => s + cardPoints(c), 0);
  let aces = cards.filter((c) => c.rank === 12).length;
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}
/** a hand of two dealt cards that wins at once: 2 for two aces ("xì bàn"), 1 for an ace and a ten ("xì dách") */
export function natural(cards: Card[]): 0 | 1 | 2 {
  if (cards.length !== 2) return 0;
  const aces = cards.filter((c) => c.rank === 12).length;
  if (aces === 2) return 2;
  return aces === 1 && cards.some((c) => c.rank >= 8 && c.rank <= 11) ? 1 : 0;
}
export const canStand = (cards: Card[]) => handTotal(cards) >= BLACKJACK.stand;
export const dealerDraws = (cards: Card[]) => handTotal(cards) < BLACKJACK.dealer;
export const isBust = (cards: Card[]) => handTotal(cards) > 21;
export const isCharlie = (cards: Card[]) => cards.length >= BLACKJACK.charlie && !isBust(cards);

export type BlackjackEnd = "aces" | "blackjack" | "dealer-aces" | "dealer-blackjack" | "both-natural" | "bust" | "charlie" | "dealer-bust" | "higher" | "lower" | "push";
/** how a hand ends, what it returns in stakes and the dealer's call */
export function blackjackEnd(player: Card[], dealer: Card[]): { end: BlackjackEnd; returns: number; call: string } {
  const P = BLACKJACK.pays;
  const p = handTotal(player);
  const d = handTotal(dealer);
  const np = natural(player);
  const nd = natural(dealer);
  if (np || nd) {
    if (np === nd) return { end: "both-natural", returns: P.push, call: np === 2 ? "Two aces each. It's a push." : "Blackjack each. It's a push." };
    if (np > nd) return np === 2 ? { end: "aces", returns: P.aces, call: "Two aces! You win triple." } : { end: "blackjack", returns: P.blackjack, call: "Blackjack! You win." };
    return nd === 2 ? { end: "dealer-aces", returns: 0, call: "Dealer has two aces." } : { end: "dealer-blackjack", returns: 0, call: "Dealer has blackjack." };
  }
  if (p > 21) return { end: "bust", returns: 0, call: `${cap(numberWord(p))}. Bust!` };
  if (isCharlie(player)) return { end: "charlie", returns: P.charlie, call: "Five cards under twenty-one: five-card Charlie!" };
  if (d > 21) return { end: "dealer-bust", returns: P.win, call: `Dealer busts with ${numberWord(d)}. You win!` };
  if (p > d) return { end: "higher", returns: P.win, call: `${cap(numberWord(p))} beats ${numberWord(d)}. You win!` };
  if (p < d) return { end: "lower", returns: 0, call: `Dealer's ${numberWord(d)} beats your ${numberWord(p)}.` };
  return { end: "push", returns: P.push, call: `${cap(numberWord(p))} each. It's a push.` };
}

/* ---- paying out */

/** a stake on one spot of the table and what that spot returns, in stakes */
export interface StakeOn {
  stake: number;
  returns: number;
}
/** What several stakes on one round pay back, in coins: each spot's return added up, a tenth more when lucky. */
export function payOfBets(parts: StakeOn[], lucky: boolean): number {
  const back = parts.reduce((s, p) => s + p.stake * Math.max(0, p.returns), 0);
  return back <= 0 ? 0 : Math.floor(back * (lucky ? 1.1 : 1) + 1e-9);
}

/* ---- the lucky phrase */

export interface CasinoLucky {
  phrase: CasinoPhrase;
  choices: string[];
  answer: number;
}
export function casinoLucky(rand: Rand): CasinoLucky {
  const k = pick(rand, CASINO_PHRASES.length);
  const phrase = CASINO_PHRASES[k];
  const others = CASINO_PHRASES.filter((_, j) => j !== k);
  const wrong: string[] = [];
  while (wrong.length < 2) wrong.push(others.splice(pick(rand, others.length), 1)[0].vi);
  const answer = pick(rand, 3);
  const choices = [...wrong];
  choices.splice(answer, 0, phrase.vi);
  return { phrase, choices, answer };
}
