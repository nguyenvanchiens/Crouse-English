/**
 * The race track by the farm road: six animals run a short race and the learner may bet coins on the winner.
 * The runners carry English names and a word for their temper, the commentator calls the race in English, and
 * a lucky question before each race asks one racing phrase that is also everyday work English ("neck and
 * neck", "a long shot"): get it right and the race pays a little more.
 *
 * The money is the learning points, so the house keeps a share (a fair bet loses a little in the long run), a
 * race pays at most what is left of the day's winnings, and a bad day stops at a loss limit: betting stays a
 * game round the farm, never a way to earn points instead of studying.
 */

export type RaceStyle = "sprinter" | "stayer" | "steady" | "wild";

export interface Runner {
  id: string;
  /** the runner's name, then what it is: "Dash the rabbit" */
  name: string;
  animal: string;
  animalVi: string;
  /** a word for its temper, in English and Vietnamese */
  trait: string;
  traitVi: string;
  /** how strong it is before the day's form (the odds come from this) */
  base: number;
  /** how it runs: quick away and fading, slow away and finishing strong, even, or all over the place */
  style: RaceStyle;
  emoji: string;
}

/** in lane order, from the top lane down */
export const RUNNERS: Runner[] = [
  { id: "rabbit", name: "Dash", animal: "rabbit", animalVi: "thỏ", trait: "quick", traitVi: "nhanh nhẹn", base: 1.25, style: "sprinter", emoji: "🐇" },
  { id: "dog", name: "Rocket", animal: "dog", animalVi: "chó", trait: "eager", traitVi: "hăng hái", base: 1.2, style: "steady", emoji: "🐕" },
  { id: "goat", name: "Billy", animal: "goat", animalVi: "dê", trait: "determined", traitVi: "quyết tâm", base: 1.06, style: "stayer", emoji: "🐐" },
  { id: "pig", name: "Truffle", animal: "pig", animalVi: "lợn", trait: "stubborn", traitVi: "bướng bỉnh", base: 0.96, style: "wild", emoji: "🐖" },
  { id: "duck", name: "Puddles", animal: "duck", animalVi: "vịt", trait: "clumsy", traitVi: "vụng về", base: 0.86, style: "wild", emoji: "🦆" },
  { id: "tortoise", name: "Shelly", animal: "tortoise", animalVi: "rùa", trait: "patient", traitVi: "kiên nhẫn", base: 0.62, style: "stayer", emoji: "🐢" },
];

export const runnerById = (id: string) => RUNNERS.find((r) => r.id === id);

export const RACE = {
  /** building the track: its price and the farm level it opens at */
  price: 200,
  unlock: 4,
  /** a bet, in coins */
  minStake: 5,
  maxStake: 50,
  /** what the learner may win a day, net of what was staked (doubled on a day of study, as the farm's pay) */
  winCap: 100,
  /** what the learner may lose a day, net: then the track closes for them until tomorrow */
  lossCap: 150,
  /** the share of a fair price the track pays: a bet returns 90% in the long run */
  pays: 0.9,
  /** the lucky question answered right: the race pays this much more */
  lucky: 1.1,
  /** the shortest and longest odds a runner is offered */
  minOdds: 1.2,
  maxOdds: 20,
  /** how long a race lasts, in seconds: at least 20 */
  durations: [20, 30, 45, 60] as const,
} as const;

export interface RacePhrase {
  en: string;
  vi: string;
  /** the phrase at work */
  example: { en: string; vi: string };
}

/** racing phrases that are also work English, asked one a race */
export const RACE_PHRASES: RacePhrase[] = [
  { en: "neck and neck", vi: "ngang ngửa nhau", example: { en: "The two teams are neck and neck for the award.", vi: "Hai đội đang ngang ngửa nhau để giành giải." } },
  { en: "photo finish", vi: "về đích sát nút", example: { en: "The vote was a photo finish.", vi: "Cuộc bỏ phiếu sát nút tới phút cuối." } },
  { en: "dark horse", vi: "ngựa ô, người thắng bất ngờ", example: { en: "The new intern is a dark horse in the hackathon.", vi: "Bạn thực tập mới là ngựa ô của cuộc thi hackathon." } },
  { en: "home stretch", vi: "chặng nước rút cuối cùng", example: { en: "We're in the home stretch of this release.", vi: "Chúng ta đang ở chặng nước rút của bản phát hành này." } },
  { en: "head start", vi: "lợi thế đi trước", example: { en: "Reading the docs first gives you a head start.", vi: "Đọc tài liệu trước giúp bạn có lợi thế đi trước." } },
  { en: "underdog", vi: "kẻ yếu thế, ít ai tin sẽ thắng", example: { en: "Our small startup was the underdog.", vi: "Công ty khởi nghiệp nhỏ của chúng tôi là kẻ yếu thế." } },
  { en: "front-runner", vi: "người dẫn đầu, ứng viên sáng giá", example: { en: "She is the front-runner for the team lead role.", vi: "Cô ấy là ứng viên sáng giá cho vị trí trưởng nhóm." } },
  { en: "pull ahead", vi: "vượt lên phía trước", example: { en: "Our app pulled ahead of its rivals this year.", vi: "Ứng dụng của chúng ta vượt lên trên đối thủ trong năm nay." } },
  { en: "fall behind", vi: "tụt lại phía sau", example: { en: "Don't fall behind on your code reviews.", vi: "Đừng để việc review code bị tụt lại phía sau." } },
  { en: "win by a nose", vi: "thắng sát nút, hơn rất ít", example: { en: "Plan B won by a nose in the vote.", vi: "Phương án B thắng sát nút trong cuộc bỏ phiếu." } },
  { en: "a long shot", vi: "cơ hội mong manh", example: { en: "Finishing by Friday is a long shot.", vi: "Xong trước thứ Sáu là cơ hội mong manh." } },
  { en: "off to a flying start", vi: "khởi đầu rất suôn sẻ", example: { en: "The project got off to a flying start.", vi: "Dự án đã khởi đầu rất suôn sẻ." } },
  { en: "slow and steady wins the race", vi: "chậm mà chắc thì thắng", example: { en: "Learn a little every day: slow and steady wins the race.", vi: "Học mỗi ngày một ít: chậm mà chắc thì thắng." } },
  { en: "the odds are against us", vi: "khả năng thành công không cao", example: { en: "The odds are against us, but let's try.", vi: "Khả năng thành công không cao, nhưng cứ thử nhé." } },
];
