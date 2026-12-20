/**
 * The casino by the road, past the race track: one house, eight tables inside (roulette, higher or lower, slots,
 * dice, blackjack, the cups and ball, sic bo and the flight game), more to come as tables, not houses. The coins are the learning points, played freely: no
 * table limit and no cap on winning or losing, so a learner who loses them all has to study to earn more (and the
 * house keeps a small share of every game, so in the long run it does not pay more than it takes). Every table
 * speaks English (the dealer calls numbers, cards, dice) and a lucky phrase before a round (a gambling idiom that is also work English) pays a little more when right.
 */

export type GameId = "roulette" | "hilo" | "slots" | "dice" | "blackjack" | "cups" | "sicbo" | "flight";

export interface CasinoGame {
  id: GameId;
  emoji: string;
  en: string;
  vi: string;
  /** one line: how it is played */
  how: string;
}

/** in the order of the tables in the room (their index is the target's i) */
export const CASINO_GAMES: CasinoGame[] = [
  { id: "roulette", emoji: "🎡", en: "Roulette", vi: "Vòng quay", how: "Đặt cửa rồi quay: đỏ/đen, chẵn/lẻ, nhỏ/lớn ăn ×2, trúng một số ăn ×36." },
  { id: "hilo", emoji: "🃏", en: "Higher or Lower", vi: "Cao hay thấp", how: "Đoán lá sau cao hay thấp hơn. Đúng liền thì nhân tiếp, dừng lúc nào cũng được." },
  { id: "slots", emoji: "🎰", en: "Slots", vi: "Máy xèng", how: "Kéo cần: ba hình giống nhau là trúng, hai quả anh đào cũng ăn." },
  { id: "dice", emoji: "🎲", en: "Dice", vi: "Xúc xắc", how: "Hai viên xúc xắc: tổng trên 7 (Over) hay dưới 7 (Under) ăn ×2,3, đúng 7 ăn ×5,5." },
  { id: "blackjack", emoji: "♠️", en: "Blackjack", vi: "Xì dách", how: "Rút bài gần 21 hơn nhà cái, quá 21 là quắc. Đủ 16 mới được dằn." },
  { id: "cups", emoji: "🥤", en: "Cups and Ball", vi: "Đoán bi", how: "Nhìn theo viên bi khi nhà cái đảo ba cái cốc, rồi chọn cốc có bi. Đúng ăn ×2,5." },
  { id: "sicbo", emoji: "🏮", en: "Sic Bo", vi: "Tài xỉu", how: "Ba viên xúc xắc trong bát: đặt Tài/Xỉu, chẵn/lẻ, tổng điểm, đôi, bộ ba, cặp số hay từng mặt, đặt bao nhiêu cửa cũng được." },
  { id: "flight", emoji: "✈️", en: "Fly High", vi: "Máy bay", how: "Đặt cược, máy bay cất cánh, hệ số nhân tăng dần. Chốt trước khi máy bay bay mất, chậm là mất cược." },
];

export const CASINO = {
  /** building the casino: its price and the farm level it opens at */
  price: 300,
  unlock: 5,
  /** the least a round is played for, in coins: the most is all the learner has, and there is no cap on a day's winnings */
  minStake: 5,
  /** the lucky phrase answered right: the round pays this much more */
  lucky: 1.1,
} as const;

/* ---- roulette: a single zero, as in Europe; the dealer calls the number, its colour and whether it is odd */

export const RED_NUMBERS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36] as const;

/* ---- higher or lower: a deck's ranks and suits, named as said aloud */

export const RANKS = ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "jack", "queen", "king", "ace"] as const;
export const RANK_MARKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;
export const SUITS = [
  { en: "hearts", vi: "cơ", mark: "♥", red: true },
  { en: "diamonds", vi: "rô", mark: "♦", red: true },
  { en: "clubs", vi: "tép", mark: "♣", red: false },
  { en: "spades", vi: "bích", mark: "♠", red: false },
] as const;
/** the share of a fair price the higher-or-lower table pays on each right guess */
export const HILO_PAYS = 0.95;
/** a run of right guesses stops here (the table pays out) */
export const HILO_MAX_STEPS = 8;

/* ---- cups and ball: the ball under one of three cups, the cups swapped faster and faster */

export const CUPS = {
  /** what a right guess returns, in stakes: a blind guess is one in three, so the house keeps its share */
  pays: 2.5,
  /** swaps in a round, the first this slow and the last this fast (ms) */
  swaps: 14,
  slow: 420,
  fast: 130,
} as const;
/** the three places on the felt, as said aloud */
export const CUP_PLACES = [
  { en: "left", vi: "bên trái" },
  { en: "middle", vi: "ở giữa" },
  { en: "right", vi: "bên phải" },
] as const;

/* ---- sic bo: three dice shaken under a lid; what each bet returns, in stakes (the stake back included). Each pays a
   little under a fair price, so the house keeps its share: big and small, odd and even lose on a triple */

export const SICBO = {
  /** big (11 to 17), small (4 to 10), odd, even: not on a triple */
  even: 2,
  /** a triple of any number */
  anyTriple: 31,
  /** a triple of one number */
  triple: 181,
  /** two dice (or three) of one number */
  double: 11,
  /** two given numbers both showing */
  combo: 6,
  /** one number: on one, two or three of the dice */
  single: [2, 3, 4],
  /** the total of the three, 4 to 17 */
  total: { 4: 61, 5: 31, 6: 18, 7: 13, 8: 9, 9: 7, 10: 7, 11: 7, 12: 7, 13: 9, 14: 13, 15: 18, 16: 31, 17: 61 } as Record<number, number>,
  /** how long the dealer shakes, and how long the lid takes to come off (ms) */
  shake: 1300,
  lift: 500,
} as const;

/* ---- the flight game: a plane climbs and the stake grows with it, until it flies away at a point drawn before
   take-off. A round cashed out at 2× pays twice the stake; one still flying when the plane goes pays nothing */

export const FLIGHT = {
  /** what the house keeps of every stake in the long run, whatever the cash-out: here 3% */
  edge: 0.03,
  /** how fast the multiplier grows: e to the growth times the seconds flown (2× at 5.8 s, 10× at 19 s) */
  growth: 0.12,
  /** the cash-outs the learner can set before take-off, to be paid there without a tap (0: none) */
  autos: [0, 1.5, 2, 3, 5, 10],
  /** the flights shown in the strip above the sky */
  history: 8,
  /** no flight goes higher than this */
  top: 10000,
} as const;

/* ---- blackjack, played as xì dách: two cards each, closest to 21 without going over */

export const BLACKJACK = {
  /** the learner may stand from here ("đủ tuổi"); under it they must draw */
  stand: 16,
  /** the dealer draws until this */
  dealer: 17,
  /** five cards without going over win at once ("ngũ linh") */
  charlie: 5,
  /** what each end returns, in stakes */
  pays: { aces: 3, blackjack: 2.5, charlie: 2.5, win: 2, push: 1 },
} as const;

/* ---- slots: farm things on the reels, each an English word; more of the cheap ones on a reel */

export interface SlotSymbol {
  id: string;
  emoji: string;
  en: string;
  plural: string;
  vi: string;
  /** how many of it on each reel */
  weight: number;
  /** three in a row pay this many stakes */
  pays: number;
}
export const SLOT_SYMBOLS: SlotSymbol[] = [
  { id: "cherry", emoji: "🍒", en: "cherry", plural: "cherries", vi: "anh đào", weight: 6, pays: 10 },
  { id: "lemon", emoji: "🍋", en: "lemon", plural: "lemons", vi: "chanh", weight: 5, pays: 15 },
  { id: "grapes", emoji: "🍇", en: "bunch of grapes", plural: "bunches of grapes", vi: "chùm nho", weight: 4, pays: 25 },
  { id: "bell", emoji: "🔔", en: "bell", plural: "bells", vi: "chuông", weight: 3, pays: 40 },
  { id: "star", emoji: "⭐", en: "star", plural: "stars", vi: "ngôi sao", weight: 2, pays: 80 },
  { id: "seven", emoji: "7️⃣", en: "seven", plural: "sevens", vi: "số bảy", weight: 1, pays: 200 },
];
/** two cherries (on the first two reels) give the stake back with a little more */
export const SLOT_TWO_CHERRIES = 2;

/* ---- dice: two dice, over or under seven, or seven itself; the dealer calls the faces */

export const DICE_PAYS = { over: 2.3, under: 2.3, seven: 5.5 } as const;
export const DICE_NAMES: Record<number, string> = { 2: "snake eyes", 12: "boxcars" };

/* ---- the lucky phrase: gambling English that is also work English */

export interface CasinoPhrase {
  en: string;
  vi: string;
  example: { en: string; vi: string };
}
export const CASINO_PHRASES: CasinoPhrase[] = [
  { en: "a safe bet", vi: "lựa chọn chắc ăn", example: { en: "Postgres is a safe bet for this project.", vi: "Postgres là lựa chọn chắc ăn cho dự án này." } },
  { en: "hit the jackpot", vi: "trúng lớn, thành công rực rỡ", example: { en: "We hit the jackpot with that new feature.", vi: "Tính năng mới đó giúp chúng ta thành công rực rỡ." } },
  { en: "on a roll", vi: "đang lúc suôn sẻ, thắng liên tục", example: { en: "The team is on a roll this sprint.", vi: "Sprint này cả nhóm đang làm rất suôn sẻ." } },
  { en: "play it safe", vi: "làm chắc, tránh rủi ro", example: { en: "Let's play it safe and deploy on Monday.", vi: "Làm chắc đi, thứ Hai hãy deploy." } },
  { en: "go all in", vi: "dồn hết sức, đặt cược tất cả", example: { en: "They went all in on mobile.", vi: "Họ dồn hết sức vào mảng di động." } },
  { en: "hedge your bets", vi: "chừa đường lui, không dồn hết một chỗ", example: { en: "Hedge your bets and keep the old API for now.", vi: "Chừa đường lui, tạm giữ API cũ đã." } },
  { en: "up the ante", vi: "nâng mức cược, đòi hỏi cao hơn", example: { en: "The client upped the ante with a new deadline.", vi: "Khách hàng đòi hỏi cao hơn với hạn chót mới." } },
  { en: "the luck of the draw", vi: "hên xui, tùy may rủi", example: { en: "Who gets the on-call shift is the luck of the draw.", vi: "Ai trực ca là chuyện hên xui." } },
  { en: "a wild card", vi: "yếu tố khó đoán", example: { en: "The new vendor is a wild card.", vi: "Nhà cung cấp mới là yếu tố khó đoán." } },
  { en: "lay your cards on the table", vi: "nói thẳng, công khai hết", example: { en: "Let me lay my cards on the table: we're behind.", vi: "Nói thẳng nhé: chúng ta đang bị chậm." } },
  { en: "hold all the cards", vi: "nắm hết lợi thế", example: { en: "In this deal, the client holds all the cards.", vi: "Trong vụ này, khách hàng nắm hết lợi thế." } },
  { en: "call someone's bluff", vi: "bắt bài, thách ai làm thật", example: { en: "I called his bluff and asked for the data.", vi: "Tôi bắt bài anh ấy và hỏi số liệu." } },
  { en: "the chips are down", vi: "lúc gay go, nước sôi lửa bỏng", example: { en: "When the chips are down, she stays calm.", vi: "Lúc gay go, cô ấy vẫn bình tĩnh." } },
  { en: "beat the odds", vi: "vượt qua nghịch cảnh, làm được điều khó", example: { en: "We beat the odds and shipped on time.", vi: "Chúng ta vượt khó và phát hành đúng hạn." } },
  { en: "cash in on", vi: "tận dụng để kiếm lời", example: { en: "Let's cash in on the holiday traffic.", vi: "Hãy tận dụng lượng truy cập dịp lễ." } },
  { en: "roll the dice", vi: "liều thử, chấp nhận rủi ro", example: { en: "We rolled the dice on a new framework.", vi: "Chúng ta liều thử một framework mới." } },
];
